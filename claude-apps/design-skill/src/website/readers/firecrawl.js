import { dataOf } from "../../claude/tool-answers.js";
import { fetchPicture } from "../pictures.js";
import { connectUrl } from "../../claude/connect-url.js";

const scrape = async (url, objective, options, call, callOptions) =>
  dataOf(
    await call("firecrawl_scrape", { url, objective, ...options }, callOptions),
  );

const sourceOf = (page) => page.rawHtml || page.html || page.markdown || "";

/** @type {import('../chosen-reader.js').Reader} */
export const firecrawl = {
  name: "Firecrawl",
  gives: ["Words", "Picture", "Colours", "Fonts", "Logo"],
  description: "Sees the most. No account needed, up to a daily limit.",
  connectUrl: connectUrl("Firecrawl", "https://mcp.firecrawl.dev/v2/mcp"),

  async open(url, call, onProgress) {
    // Words and look are asked for at the same time. One of them is enough to go on with.
    const words = scrape(
      url,
      "Read the words on this page",
      { formats: ["markdown"], onlyMainContent: false },
      call,
    ).catch((error) => ({ error }));
    const look = await scrape(
      url,
      "See the design of this page",
      {
        formats: ["branding", "screenshot"],
        screenshotOptions: { viewport: { width: 1280, height: 900 } },
      },
      call,
    ).catch(async (error) => {
      if ((await words).error) throw error;
      return {};
    });
    onProgress("Taking its picture and logo…");

    const [page, picture] = await Promise.all([
      words,
      look.screenshot
        ? fetchPicture(
            look.screenshot,
            "w=1200&output=jpg&q=72",
            firecrawl,
            call,
          ).catch(() => null)
        : null,
    ]);
    const details = page.metadata || look.metadata || {};
    const branding = look.branding || {};
    const addressOf = (logo) => (typeof logo === "string" ? logo : logo?.url);
    const likelyLogos = (Array.isArray(branding.logos) ? branding.logos : [])
      .map(addressOf)
      .filter((address) => /^data:image\/svg|logo|brand/i.test(address || ""));
    return {
      name: details["og:site_name"] || details.ogSiteName || details.title,
      about: details.description || details.ogDescription,
      text: page.markdown,
      picture,
      logoUrls: [branding.images?.logo, ...likelyLogos.slice(0, 2)],
      fonts: (branding.fonts || []).map((font) =>
        typeof font === "string" ? font : font?.family,
      ),
    };
  },

  async search(query, call) {
    const found = dataOf(
      await call("firecrawl_search", {
        query: `${query} official website`,
        limit: 6,
        objective: "Find the official website of this business",
      }),
    );
    if (Array.isArray(found.web)) return found.web;
    return Array.isArray(found) ? found : [];
  },

  async readWords(url, call) {
    const options = { formats: ["markdown"], onlyMainContent: true };
    const page = await scrape(
      url,
      "Read the words on this page",
      options,
      call,
    );
    return page.markdown || "";
  },

  readSource: async (url, call) =>
    sourceOf(
      await scrape(
        url,
        "Read the list of pages",
        { formats: ["rawHtml"] },
        call,
      ),
    ),

  async readPictureText(url, call) {
    const options = { formats: ["rawHtml"], removeBase64Images: false };
    return sourceOf(await scrape(url, "Get this picture", options, call));
  },
};
