// A small reader for the Markdown in a skill. Everything is escaped first, so no text of a
// file can become markup.
import { escapeHtml } from "../text.js";

/** Code, bold and links to other files. A link becomes a button with the path in data-file. */
const inline = (text) =>
  escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(
      /\[([^\]]+)\]\(([\w./-]+)\)/g,
      (_, label, path) =>
        `<button type="button" class="plain" data-file="${path.replace(/^(\.\.?\/)+/, "")}">${label}</button>`,
    );

const cells = (line) =>
  line
    .replace(/^\||\|\s*$/g, "")
    .split("|")
    .map((cell) => cell.trim());

const tableRow = (tag, row) =>
  `<tr>${row.map((cell) => `<${tag}>${inline(cell)}</${tag}>`).join("")}</tr>`;

/** @param {string} text @returns {string} HTML */
export function markdownToHtml(text) {
  const html = [];
  let list = "";
  let code = null;
  let table = null;

  const endBlock = () => {
    if (list) html.push(`</${list}>`);
    list = "";
    if (!table) return;
    // The second row only holds the dashes under the head.
    const [head, , ...rows] = table;
    const body = rows.map((row) => tableRow("td", row)).join("");
    html.push(
      `<div class="table"><table>${tableRow("th", head)}${body}</table></div>`,
    );
    table = null;
  };

  for (const line of text.split("\n")) {
    if (code) {
      if (line.startsWith("```")) {
        html.push(`<pre>${escapeHtml(code.join("\n"))}</pre>`);
        code = null;
      } else code.push(line);
      continue;
    }
    if (line.startsWith("```")) {
      endBlock();
      code = [];
      continue;
    }
    if (line.startsWith("|")) {
      if (!table) {
        endBlock();
        table = [];
      }
      table.push(cells(line));
      continue;
    }

    const heading = line.match(/^(#{1,4}) (.*)/);
    if (heading) {
      endBlock();
      const level = heading[1].length;
      // The page has headings of its own above these.
      const tag = `h${Math.min(6, level + 3)}`;
      html.push(`<${tag} class="h${level}">${inline(heading[2])}</${tag}>`);
      continue;
    }
    const item = line.match(/^\s*(?:([-*])|\d+\.) (.*)/);
    if (item) {
      const kind = item[1] ? "ul" : "ol";
      if (list !== kind) {
        endBlock();
        list = kind;
        html.push(`<${kind}>`);
      }
      html.push(`<li>${inline(item[2])}</li>`);
      continue;
    }
    if (list && /^\s+\S/.test(line)) {
      html.push(`<li style="list-style:none">${inline(line.trim())}</li>`);
      continue;
    }
    endBlock();
    if (line.trim()) html.push(`<p>${inline(line.replace(/^> /, ""))}</p>`);
  }
  endBlock();
  return html.join("");
}
