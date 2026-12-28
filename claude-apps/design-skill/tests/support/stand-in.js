// Runs in the page before the app, in place of Claude and the user's connectors.
// It answers at once with the same canned text every time, and writes down what the app asked.
// Nothing here calls a model or an outside service.
(() => {
  const standIn = (window.standIn = {
    /** Every question sent to Claude: {kind, prompt, options}. */
    asked: [],
    /** Every file the page offered for download: {name, blob}. */
    downloads: [],
    /** Every connector call: {server, tool, input}. */
    connectorCalls: [],
    /** Kinds of question that wait near the end of their answer until release() is called. */
    held: new Set(),
    /** The next question of this kind fails once, with this error code. */
    failNext: {},
    /** Replaces the canned answer for a kind of question. */
    answers: {},
    /** Error codes by connector name. */
    connectorErrors: {},
    /** What the drives already contain. */
    googleDrive: [],
    /** How many files Google Drive names in one answer. */
    googlePageSize: 10,
    /** Google Drive does not say what is in this folder. */
    silentAbout: null,
    oneDrive: [{ id: "A1", parent: "", name: "Meetings", folder: true }],
    /** Which connectors the user has. Null: the list does not say. */
    connectors: null,
    /** Atlas reports its account again when the user confirms the save. */
    atlas: { accountId: "library-a" },
    /** The page belongs to somebody else: it can ask Claude and nothing more. */
    isVisitor: false,
    release(kind) {
      this.held.delete(kind);
    },
  });

  const KINDS = [
    ["trial", /You have only the skill above/],
    ["themes", /^You are the brand designer of a first-class studio/],
    ["reading", /^You are a designer listening to a client/],
    ["aboutWebsite", /^Search the web for this exact/],
    ["findAddress", /^Search the web for the official website/],
    ["layouts", /Plan FOUR layouts/],
    [
      "preview",
      /^You are the lead designer\. Make a quick but beautiful preview/,
    ],
    ["design", /^You are the lead designer of a first-class product studio/],
    ["check", /^You are the art director/],
    ["change", /The client looks at the/],
    ["skill", /^You write the two personal files of a design skill/],
    ["logo", /logo/],
  ];

  const page = (
    title,
    body,
  ) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>
body{margin:0;background:var(--ground);color:var(--ink);font:17px/1.5 var(--text)}
h1{font:var(--display-weight) 56px/1.05 var(--display);letter-spacing:var(--display-tracking);margin:0 0 20px}
header,main{padding:40px 64px}.button{display:inline-block;padding:14px 24px;border-radius:var(--radius);background:var(--accent);color:var(--on-accent);text-decoration:none}
</style></head><body><header><img data-logo alt="Hill Bakery" style="height:34px"></header><main><h1>${title}</h1>${body}</main></body></html>`;

  const jsonLines = (...items) =>
    items.map((item) => JSON.stringify(item)).join("\n");
  let previews = 0;
  const ANSWERS = {
    themes(prompt) {
      const offered = [...prompt.matchAll(/^([a-z-]+) \| #/gm)].map(
        (match) => match[1],
      );
      const wanted = /choose EIGHT themes/.test(prompt) ? 8 : 16;
      const step = Math.floor(offered.length / wanted) || 1;
      return jsonLines(
        {
          about:
            "A small bakery in Leeds that sells sourdough to its neighbours.",
          job: "Neighbours want bread today. The first screen shows what is baked and until when.",
          refs: "A plain website with a green logo.",
        },
        {
          taste: [
            "Warm and calm",
            "No loud colours",
            "Prices are easy to find",
          ],
        },
        {
          brand: "Hill Bakery",
          button: "Order",
          second: "See more",
          chips: ["Bread", "Cakes", "Buns"],
          title: "Sourdough",
          line: "Baked this morning in Leeds.",
          field: "Your name",
        },
        ...(wanted === 16 ? [{ own: "#0F5C40", base: "white-green" }] : []),
        ...Array.from({ length: wanted }, (_, i) => ({
          id: offered[i * step],
          idea: `Warm and clear for a bakery, number ${i + 1}`,
        })),
      );
    },
    reading: () =>
      jsonLines(
        { said: "small bakery", means: "Keep it warm and close" },
        { said: "sourdough bread", means: "Show the loaves by name first" },
        { said: "neighbours", means: "Say the street and the opening hours" },
        { said: "", means: "You did not name prices, so they stay blank" },
      ),
    aboutWebsite: () =>
      "Hill Bakery sells sourdough bread in Leeds. It is open every morning.",
    findAddress: () => "https://hillbakery.example/\nhttps://other.example/",
    layouts: (prompt) => {
      const set = /They have seen these/.test(prompt) ? "Second" : "First";
      const names = ["The shelf", "The day", "The loaf", "The note"];
      return jsonLines(
        ...(/first this one/.test(prompt)
          ? [
              {
                views: [
                  "The shelf at eight in the morning",
                  "A loaf cut open",
                  "The week by day",
                ],
              },
            ]
          : []),
        ...names.map((name, i) => ({
          name: set === "First" ? name : `${name} again`,
          idea: `Best when visitors know what they want, ${i + 1}`,
          best: i === 1,
          spec: `${set} plan ${i + 1}. A wide list on the left, the opening hours on the right.`,
        })),
      );
    },
    preview: () => {
      const number = ++previews;
      return page(`Preview ${number}`, "<p>Sourdough, rye and buns.</p>");
    },
    design: () =>
      page(
        "Fresh bread, baked this morning",
        '<p>Order before nine and pick it up on Hill Street.</p><a class="button" href="#">Order</a><section><h2>Today</h2><p>Sourdough, rye and buns.</p></section>',
      ),
    check: () =>
      jsonLines({
        see: "The list of breads was hard to read",
        find: "<h2>Today</h2>",
        replace: "<h2>On the shelf today</h2>",
      }),
    change: () =>
      jsonLines({
        see: "Made the headline shorter",
        find: "Fresh bread, baked this morning",
        replace: "Fresh bread today",
      }),
    skill: () => `${JSON.stringify({
      name: "hill-bakery-design",
      description:
        "Designs anything people will look at for Hill Bakery, in its owner's taste.",
      idea: "Every piece feels warm and calm. It speaks to neighbours who want bread today.",
    })}
=== taste.md
# Taste
This is the taste of the owner of Hill Bakery. It wins over general advice.
## What they choose
- Warm, calm pages, because neighbours should feel at home.
## What they turn down
- Loud colours.
## Log
- Chose a theme and a layout for the website.
=== brand.md
# Brand
## Who it is for
Neighbours in Leeds who want bread today.
## Colours at work
| Colour | Job |
|---|---|
| Accent | What to press |
## Words
1. Short.
2. Friendly.`,
    trial: () =>
      page("Price list", "<p>Sourdough [price]</p><p>Rye [price]</p>"),
    logo: () => '{"x":60,"y":40,"w":200,"h":60}',
  };

  const released = async (kind) => {
    while (standIn.held.has(kind)) await pause(20);
  };
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function sample(prompt, options = {}) {
    const kind =
      KINDS.find(([, pattern]) => pattern.test(prompt))?.[0] ?? "unknown";
    const { signal, onText, images, ...rest } = options;
    standIn.asked.push({
      kind,
      prompt,
      options: { ...rest, images: images?.length ?? 0 },
    });
    const stopIfAborted = () => {
      if (signal?.aborted) throw { code: "cancelled" };
    };
    if (standIn.failNext[kind]) {
      const code = standIn.failNext[kind];
      delete standIn.failNext[kind];
      await pause(20);
      throw { code };
    }
    const given = standIn.answers[kind] ?? ANSWERS[kind] ?? (() => "NOTHING");
    const answer = typeof given === "function" ? given(prompt) : given;
    const pieces = 6;
    for (let i = 1; i <= pieces; i++) {
      await pause(15);
      stopIfAborted();
      while (i === pieces - 1 && standIn.held.has(kind)) {
        await pause(20);
        stopIfAborted();
      }
      const text = answer.slice(0, Math.ceil((answer.length * i) / pieces));
      if (text.trim()) onText?.({ text });
    }
    return { text: answer, truncated: false };
  }
  sample.limits = async () => ({
    images: { mediaTypes: ["image/png", "image/jpeg", "image/webp"] },
    webSearch: true,
  });

  // ---------- Connectors ----------

  const textAnswer = (...texts) => ({
    content: texts.map((text) => ({ type: "text", text })),
  });
  const jsonAnswer = (value) => textAnswer(JSON.stringify(value));

  const PAGES = {
    "/": {
      title: "Hill Bakery",
      about: "Sourdough bread in Leeds",
      text: "# Hill Bakery\n\nWe bake **sourdough** every morning.\n\nSee [our bread](https://hillbakery.example/products) and [about us](https://hillbakery.example/about).",
    },
    "/products": {
      title: "Bread",
      about: "",
      text: "Sourdough, rye and seeded loaves.",
    },
    "/about": {
      title: "About",
      about: "",
      text: "Two bakers and one oven since 2019.",
    },
  };
  const pageAt = (url) =>
    PAGES[new URL(url).pathname] ?? {
      title: "404",
      about: "",
      text: "Page not found",
    };

  standIn.pages = PAGES;

  let picture;
  const websitePicture = () =>
    (picture ??= (async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 450;
      const draw = canvas.getContext("2d");
      draw.fillStyle = "#ffffff";
      draw.fillRect(0, 0, 640, 450);
      draw.fillStyle = "#0f5c40";
      draw.fillRect(30, 20, 100, 30);
      draw.fillStyle = "#f2c14e";
      draw.fillRect(30, 300, 200, 60);
      return canvas.toDataURL("image/png");
    })());

  const TOP_ID = "0AtopOfTheDrive";
  const CONNECTORS = {
    "Atlas Cloud": {
      atlas_save_skill({ name, files }) {
        const path = `sources/saved-skills/${name}/SKILL.md`;
        if (standIn.atlasSaved === path)
          return { ...textAnswer("atlas-skill-exists"), isError: true };
        standIn.atlasSaved = path;
        return {
          structuredContent: { path, files: Object.keys(files).length },
        };
      },
    },
    Firecrawl: {
      firecrawl_search: () =>
        jsonAnswer({
          data: {
            web: [
              { url: "https://hillbakery.example/", title: "Hill Bakery" },
              { url: "https://hill.example/", title: "Hill walking" },
            ],
          },
        }),
      async firecrawl_scrape({ url, formats }) {
        if (/images\.weserv\.nl/.test(url)) {
          return jsonAnswer({
            rawHtml: `<img src="${await websitePicture()}">`,
          });
        }
        const found = pageAt(url);
        if (formats.includes("branding")) {
          return jsonAnswer({
            branding: {
              images: { logo: "https://hillbakery.example/logo.png" },
              fonts: ["Lora", { family: "Karla" }],
            },
            screenshot: "https://shots.example/1.png",
            metadata: { title: found.title, description: found.about },
          });
        }
        return jsonAnswer({
          markdown: found.text,
          metadata: { title: found.title },
        });
      },
    },
    Jina: {
      async read_url({ url }) {
        if (/images\.weserv\.nl/.test(url))
          return textAnswer(await websitePicture());
        const found = pageAt(url);
        return textAnswer(
          `title: ${found.title}\ndescription: ${found.about}\nimages:\n  "Logo": https://hillbakery.example/logo.png\ncontent: |\n  ${found.text.replace(/\n/g, "\n  ")}`,
        );
      },
      async capture_screenshot_url() {
        const data = (await websitePicture()).split(",")[1];
        return { content: [{ type: "image", mimeType: "image/png", data }] };
      },
    },
    Exa: {
      web_search_exa: () =>
        textAnswer("URL: https://hillbakery.example/\nTitle: Hill Bakery"),
      web_fetch_exa({ urls }) {
        const found = pageAt(urls[0]);
        return textAnswer(`# ${found.title}\nURL: ${urls[0]}\n${found.text}`);
      },
    },
    "Google Drive": {
      search_files({ query, pageToken = "0" }) {
        const clauses = query.split(" and ").map((clause) => {
          const [, field, text] = /^(\w+) = '(.*)'$/.exec(clause) ?? [];
          const value = text?.replace(/\\(.)/g, "$1");
          if (!field) throw { code: "tool_error", message: "Invalid query" };
          return [field, value];
        });
        const isFound = (file) =>
          clauses.every(([field, value]) => {
            if (field === "owner") return file.owner === "user@example.com";
            if (value === TOP_ID) return file[field] === "root";
            return file[field] === value;
          });
        if (query === `parentId = '${standIn.silentAbout}'`)
          return jsonAnswer({});
        const found = standIn.googleDrive.filter(isFound);
        const start = Number(pageToken);
        const end = start + standIn.googlePageSize;
        return jsonAnswer({
          // The top of the drive answers with its real id.
          files: found.slice(start, end).map((file) => ({
            ...file,
            content: undefined,
            parentId: file.parentId === "root" ? TOP_ID : file.parentId,
          })),
          ...(end < found.length ? { nextPageToken: String(end) } : {}),
        });
      },
      create_file(input) {
        const file = {
          id: `new${standIn.googleDrive.length}`,
          title: input.title,
          mimeType: input.contentMimeType,
          parentId: input.parentId ?? "root",
          viewUrl: `https://drive.google.com/drive/folders/new${standIn.googleDrive.length}`,
          owner: "user@example.com",
          content: input.base64Content,
        };
        standIn.googleDrive.push(file);
        return jsonAnswer({ ...file, content: undefined });
      },
    },
    "Microsoft 365": {
      read_resource({ uri }) {
        if (uri === "drive:///users/me") {
          return textAnswer(
            "OneDrive (drive) file:///drive1/\nOther (drive) file:///drive2/",
          );
        }
        const parent = uri.split("/").pop();
        return textAnswer(
          ...standIn.oneDrive
            .filter((file) => file.parent === parent)
            .map(
              (file) =>
                `${file.name} (${file.folder ? "folder" : "file"}, 12 bytes) file:///${file.drive ?? "drive1"}/${file.id}`,
            ),
        );
      },
      sharepoint_create_folder({ name, parentItemId }) {
        const id = `N${standIn.oneDrive.length}`;
        standIn.oneDrive.push({
          id,
          parent: parentItemId ?? "",
          name,
          folder: true,
        });
        const webUrl = `https://example-my.sharepoint.com/personal/${id}`;
        return { content: [], payload: { id, webUrl } };
      },
      sharepoint_upload_file({
        filename,
        parentItemId,
        content,
        contentBase64,
      }) {
        const id = `N${standIn.oneDrive.length}`;
        standIn.oneDrive.push({
          id,
          parent: parentItemId,
          name: filename,
          content: content ?? contentBase64,
        });
        return { content: [], payload: { id } };
      },
    },
  };

  const connectors = {
    async listTools() {
      const names = standIn.connectors;
      return {
        servers: (names ?? ["Firecrawl", "Exa", "Jina"]).map((server) => ({
          server,
          authStatus: names ? "connected" : "unknown",
          tools: [{}],
          ...(server === "Atlas Cloud" && {
            tools: ["atlas_search", "atlas_fetch", "atlas_save_skill"].map(
              (name) => ({ name }),
            ),
            ...standIn.atlas,
          }),
        })),
      };
    },
    async describeTool(server, tool) {
      if (server === "Atlas Cloud" && tool === "atlas_save_skill") {
        if (standIn.held.has("checkAtlas")) await released("checkAtlas");
        return {
          name: tool,
          inputSchema: {
            type: "object",
            properties: {
              name: { type: "string" },
              files: {
                type: "object",
                additionalProperties: { type: "string" },
              },
            },
            required: ["name", "files"],
          },
        };
      }
      const fields =
        tool === "search_files"
          ? ["query", "pageSize", "pageToken", "excludeContentSnippets"]
          : [
              "title",
              "contentMimeType",
              "base64Content",
              "parentId",
              "disableConversionToGoogleType",
            ];
      return {
        inputSchema: {
          properties: Object.fromEntries(fields.map((f) => [f, {}])),
        },
      };
    },
    async callTool(server, tool, input) {
      standIn.connectorCalls.push({ server, tool, input });
      await pause(5);
      const code = standIn.connectorErrors[server];
      if (code) throw { code, message: "" };
      if (standIn.held.has(server)) await released(server);
      return CONNECTORS[server][tool](input);
    },
  };

  const downloads = {
    async save({ filename, data }) {
      standIn.downloads.push({ name: filename, blob: data });
    },
  };

  const offered = { sample, mcp: connectors, downloads };
  window.claude = {
    use: async (name) =>
      !standIn.isVisitor || name === "sample" ? offered[name] : null,
  };
})();
