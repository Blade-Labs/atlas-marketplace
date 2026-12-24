import { textOf } from "../../claude/tool-answers.js";

const fetchText = async (url, maxCharacters, call, callOptions) =>
  textOf(
    await call("web_fetch_exa", { urls: [url], maxCharacters }, callOptions),
  );

const readWords = (url, call) => fetchText(url, 6000, call, { retry: false });

/** @type {import('../chosen-reader.js').Reader} */
export const exa = {
  name: "Exa",
  gives: ["Words"],
  description: "Fast. Add a screenshot yourself for the look.",
  connectUrl:
    "https://claude.ai/directory/91408932-1110-4350-97c7-2d6b3a6d9694",

  async open(url, call) {
    const text = await fetchText(url, 9000, call);
    if (!/^URL:/m.test(text)) throw { code: "tool_error" };
    return {
      name: /^#\s*(.+)/m.exec(text)?.[1],
      // Its own lines about the page are left out, the title is kept as text.
      text: text.replace(
        /^#.*\n|^(URL|Author|Published[^:]*):.*\n/gm,
        (line) => (line.startsWith("#") ? line.slice(1) : ""),
      ),
    };
  },

  async search(query, call) {
    const text = textOf(
      await call("web_search_exa", {
        query: `official website of ${query}`,
        numResults: 6,
        objective: "Rank the official website of this business first",
      }),
    );
    return [...text.matchAll(/^URL:\s*(\S+)/gm)].map(([, url]) => ({
      url,
      title: "",
    }));
  },

  readWords,
  readSource: readWords,
};
