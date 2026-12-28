// Claude owns the connector and its approval. Only the final call receives any files.
import { connectConnectors } from "../claude/connection.js";
import { connectUrl } from "../claude/connect-url.js";
import { dataOf, textOf } from "../claude/tool-answers.js";
import { knownReason } from "./save-errors.js";

const SERVER = "Atlas Cloud";
const SAVE = "atlas_save_skill";
export const ADDRESS = "https://console.bladelabs.io/mcp/atlas-cloud";
export const atlasPath = ({ name }) => `sources/saved-skills/${name}/SKILL.md`;

async function within(ms, task) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(reject, ms);
  });
  try {
    return await Promise.race([task(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function acceptsSkill(schema) {
  const { name, files } = schema?.properties ?? {};
  return (
    schema?.type === "object" &&
    Object.keys(schema.properties ?? {}).length === 2 &&
    name?.type === "string" &&
    files?.type === "object" &&
    files.additionalProperties?.type === "string" &&
    Array.isArray(schema.required) &&
    schema.required.length === 2 &&
    schema.required.includes("name") &&
    schema.required.includes("files")
  );
}

const addresses = ({ url, uri, serverUrl, serverUri, endpoint }) => [
  url,
  uri,
  serverUrl,
  serverUri,
  endpoint,
];

/** A matching label alone cannot verify the account or server. The user checks both in Claude. */
async function discover() {
  const connector = await connectConnectors();
  const list = await connector?.listTools();
  if (!Array.isArray(list?.servers) || list.nextCursor)
    return {
      issue:
        "Claude could not list your connectors. Try again or download the ZIP.",
    };
  const matches = list.servers.filter(({ server }) => server === SERVER);
  if (!matches.length) {
    if (
      list.servers.some(
        (s) =>
          s.server.trim().toLowerCase() === SERVER.toLowerCase() ||
          addresses(s).includes(ADDRESS) ||
          s.tools?.some((tool) => tool.name === SAVE),
      )
    )
      return {
        issue:
          "Check your existing connector in Claude. Its name must be Atlas Cloud.",
      };
    return {
      install: connectUrl(SERVER, ADDRESS),
      issue:
        "Review and confirm in the new tab, then return and choose Check again.",
    };
  }
  if (matches.length !== 1)
    return {
      issue:
        "Several connectors are named Atlas Cloud. Keep that name on only one.",
    };
  const { tools, ...identity } = matches[0];
  if (
    addresses(identity).some(
      (value) => value !== undefined && value !== ADDRESS,
    )
  )
    return {
      issue:
        "The Atlas Cloud address does not match. Check your connector in Claude.",
    };
  if (identity.authStatus !== "connected")
    return { issue: "Connect Atlas Cloud again in Claude." };
  if (
    ![SAVE, "atlas_search", "atlas_fetch"].every(
      (name) => tools?.filter((tool) => tool.name === name).length === 1,
    )
  )
    return {
      issue:
        "Reconnect Atlas Cloud with permission to read your Library and save new skills.",
    };
  const tool = await connector.describeTool(SERVER, SAVE);
  if ((tool?.name && tool.name !== SAVE) || !acceptsSkill(tool?.inputSchema))
    return {
      issue:
        "This connector does not accept a Design skill. Check the address in Claude.",
    };
  return { connector, target: JSON.stringify(identity) };
}

function reason(error) {
  const code = error?.code;
  if (typeof code !== "string" || code in Object.prototype) return;
  return knownReason({ code }, { name: SERVER, connector: SERVER });
}

export async function checkAtlas() {
  try {
    return await within(8000, discover);
  } catch (error) {
    return {
      issue:
        reason(error) ||
        "Claude could not check Atlas Cloud. Try again or download the ZIP.",
    };
  }
}

const refusals = {
  __proto__: null,
  "atlas-skill-exists":
    "This skill already exists. Open your Library to review it. Nothing was replaced.",
  "atlas-skill-invalid":
    "Check the files for secrets or invalid text before trying again.",
  "atlas-quota":
    "Your Library is full. Check usage and history in Atlas Cloud.",
  "atlas-library-changed":
    "Your Library changed. Review it before trying again.",
  cancelled: "Saving was cancelled in Claude.",
};

/** Returns a safe explanation on refusal or uncertainty. Never retry a write automatically. */
export async function saveAtlas(connector, bundle) {
  const unknown = "Save unconfirmed. Check your Library before trying again.";
  const path = atlasPath(bundle);
  const count = Object.keys(bundle.files).length;
  try {
    const reply = await within(60000, () =>
      connector.callTool(SERVER, SAVE, bundle, { cache: false }),
    );
    if (reply?.isError)
      return refusals[textOf(reply).split("\n")[0]] || unknown;
    const receipt = reply?.structuredContent ?? dataOf(reply);
    if (
      reply?.error ||
      receipt.path !== path ||
      receipt.files !== count ||
      Object.keys(receipt).length !== 2
    )
      return unknown;
    return null;
  } catch (error) {
    if (error?.code === "server_unavailable") return unknown;
    return refusals[error?.code] || reason(error) || unknown;
  }
}
