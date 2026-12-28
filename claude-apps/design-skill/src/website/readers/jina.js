import { blobFromDataUrl, textOf } from "../../claude/tool-answers.js";
import { connectUrl } from "../../claude/connect-url.js";

const readPage = async (url, call, callOptions) =>
  textOf(await call("read_url", { url }, callOptions));

/** @type {import('../chosen-reader.js').Reader} */
export const jina = {
  name: "Jina",
  gives: ["Words", "Picture", "Colours", "Logo"],
  description:
    "No account needed. If there is no logo file, Claude cuts it out of the picture.",
  connectUrl: connectUrl("Jina", "https://mcp.jina.ai/v1"),

  async open(url, call, onProgress) {
    const words = call("read_url", { url, withAllImages: true }).then(
      textOf,
      (error) => ({
        error,
      }),
    );
    const screenshot = call("capture_screenshot_url", {
      url,
      firstScreenOnly: true,
    }).then(pictureOf, () => null);
    const page = await words;
    const picture = await screenshot;
    if (page?.error && !picture) throw page.error;
    const text = typeof page === "string" ? page : "";
    onProgress("Looking for the logo…");

    return {
      name: /^title:\s*(.+)/m.exec(text)?.[1]?.replace(/^['"]|['"]$/g, ""),
      about: /^description:\s*(.+)/m.exec(text)?.[1],
      text: (/^content:\s*(?:[>|][+-]?\n)?([\s\S]*)/m.exec(text)?.[1] || "")
        .replace(/\*\*Notice:\*\*[\s\S]*?stylesheets\.\s*/, "")
        .replace(/^ {2}/gm, ""),
      picture,
      logoUrls: logosIn(text),
    };
  },

  readWords: (url, call) => readPage(url, call, { retry: false }),
  readSource: (url, call) => readPage(url, call, { retry: false }),
  readPictureText: (url, call) => readPage(url, call),
};

function pictureOf(answer) {
  const image = (answer.content || []).find((block) => block.type === "image");
  return image
    ? blobFromDataUrl(`data:${image.mimeType};base64,${image.data}`)
    : null;
}

/** The answer has a list of pictures, one per line: "name": address. */
function logosIn(text) {
  const list = /^images:\n((?:[ \t]+.*\n)*)/m.exec(text)?.[1] || "";
  return [...list.matchAll(/^\s+"?(.*?)"?:\s+(https?:\/\/\S+)/gm)]
    .filter(([, name, url]) =>
      /logo|brand|wordmark/i.test(name + url.split("/").pop()),
    )
    .map(([, , url]) => url)
    .slice(0, 2);
}
