// A theme is shown as a kit of parts, never as a page: a page would already be a layout.
import { escapeHtml } from "../text.js";
import { withTheme } from "./css.js";

const TICK =
  '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const STAR =
  '<svg viewBox="0 0 24 24"><path d="M12 4l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6-5-2.9-5 2.9 1.2-5.6L4 9.8l5.6-.6z"/></svg>';

// The styles below are part of the kit.html users keep in their skill.
const PARTS = `*{box-sizing:border-box;margin:0}body{background:var(--ground);color:var(--ink);font:16px/1.45 var(--text);overflow:hidden}
.d{font-family:var(--display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);line-height:1.05}
.f{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.b{display:inline-flex;align-items:center;height:46px;padding:0 20px;border-radius:var(--radius-small);font-weight:600;white-space:nowrap;border:1.5px solid transparent}
.p{background:var(--accent);color:var(--on-accent)}.o{border-color:var(--ink)}.q{background:color-mix(in srgb,var(--accent) 24%,var(--ground));color:var(--ink)}.g{color:var(--accent-text);padding:0 6px}
.chip{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:var(--radius-small);border:1px solid var(--line);background:var(--surface);font-size:15px;white-space:nowrap}.chip.s{background:var(--ink);color:var(--ground);border-color:var(--ink)}
.sw{width:54px;height:32px;border-radius:min(99px,calc(var(--radius)*1.4));background:var(--accent);padding:4px;display:flex;justify-content:flex-end;flex:none}.sw i{width:24px;height:24px;border-radius:min(99px,var(--radius));background:var(--on-accent)}.sw.n{background:var(--line);justify-content:flex-start}.sw.n i{background:var(--surface)}
.ck{width:26px;height:26px;border-radius:min(8px,var(--radius-small));background:var(--accent);display:grid;place-items:center;flex:none}.ck svg,.i svg{width:18px;height:18px;fill:none;stroke:var(--on-accent);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.ck.n{background:none;border:2px solid var(--muted)}
.rd{width:26px;height:26px;border-radius:50%;border:2px solid var(--accent-text);display:grid;place-items:center;flex:none}.rd i{width:12px;height:12px;border-radius:50%;background:var(--accent-text)}
.sl{position:relative;height:6px;border-radius:9px;background:linear-gradient(90deg,var(--accent) 62%,var(--line) 62%);flex:1;min-width:110px}.sl i{position:absolute;left:62%;top:-8px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:var(--accent);border:3px solid var(--ground)}
.in{display:flex;align-items:center;height:50px;padding:0 16px;border-radius:var(--radius-small);background:var(--surface);border:1.5px solid var(--line);color:var(--muted);white-space:nowrap;overflow:hidden}.in.on{border-color:var(--accent-text);color:var(--ink)}
.c{background:var(--surface);border:var(--edge);box-shadow:var(--shadow);border-radius:var(--radius)}.i{width:46px;height:46px;border-radius:var(--radius-small);background:var(--accent);display:grid;place-items:center;flex:none}.i svg{width:24px;height:24px;stroke-width:2}
.m{color:var(--muted)}`;

const TILE_STYLES = `body{width:640px;height:456px;padding:26px;display:grid;gap:18px;align-content:start}
.a{display:grid;grid-template-columns:230px 1fr;gap:12px;height:180px}.aa{background:var(--panel);color:var(--panel-ink);border-radius:var(--radius);padding:12px 20px 16px;display:flex;flex-direction:column;justify-content:space-between}.aa b{font-size:100px;line-height:1.05}.aa span{font-size:15px;white-space:nowrap;color:var(--panel-muted)}
.pal{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1.5fr 1fr;gap:12px}.pal i{border-radius:var(--radius);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 12%,transparent)}.pal i:nth-child(1),.pal i:nth-child(4){grid-column:span 2}
.i{background:var(--panel)}.i svg{stroke:var(--panel-accent)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:18px}.it{display:flex;gap:14px;align-items:center;padding:14px 16px;height:84px}.it b{display:block;font-size:19px;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.it div:last-child{min-width:0}`;

const SHEET_STYLES = `body{width:900px;height:930px;padding:36px 40px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px 44px;align-content:start}h2{font:600 15px/1 var(--text);color:var(--muted);margin-bottom:16px}
.pal{display:grid;grid-template-columns:repeat(8,1fr);gap:12px}.pal div{font-size:14px;line-height:1.35}.pal i{display:block;height:76px;border-radius:var(--radius);margin-bottom:9px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 16%,transparent)}.pal span{color:var(--muted)}
.r{display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:20px;padding:11px 0;border-top:1px solid var(--line)}.r span:last-child{font-size:14px;color:var(--muted)}.s{display:grid;gap:14px}`;

/** Words from the user's own business for the buttons and fields, or plain ones. */
function sampleWords(card) {
  const given = card || {};
  const chips =
    Array.isArray(given.chips) && given.chips.length
      ? given.chips
      : String(given.menu || "One · Two · Three").split("·");
  return {
    brand: escapeHtml(given.brand || "Your name"),
    button: escapeHtml(given.button || "Start"),
    second: escapeHtml(given.second || "Read more"),
    chips: chips.slice(0, 3).map((chip) => escapeHtml(String(chip).trim())),
    title: escapeHtml(given.title || "A card"),
    line: escapeHtml(given.line || "A short line of text."),
    field: escapeHtml(given.field || "Type here"),
  };
}

const kitPage = (styles, body, theme) =>
  withTheme(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${PARTS}${styles}</style></head><body>${body}</body></html>`,
    theme,
  );

const chipRow = (chips) =>
  chips
    .map((chip, i) => `<span class="chip${i ? "" : " s"}">${chip}</span>`)
    .join("");

/** The colours of the small tile. One that is already there under another name is left out. */
function tilePalette(theme) {
  const panelAccent = theme.panelAccent.toLowerCase();
  const repeated = [theme.accent, theme.ground, theme.surface].some(
    (colour) => colour.toLowerCase() === panelAccent,
  );
  const names = [
    "accent",
    "ink",
    "surface",
    ...(repeated ? [] : ["panel-accent"]),
    "muted",
    "line",
  ];
  return names
    .map((name, i) => {
      const place = repeated
        ? i
          ? "grid-column:auto"
          : "grid-row:span 2"
        : "";
      return `<i style="background:var(--${name});${place}"></i>`;
    })
    .join("");
}

/** One theme as a small tile, to compare with others. @param {import('./theme.js').Theme} theme */
export function themeTile(theme, card) {
  const words = sampleWords(card);
  return kitPage(
    TILE_STYLES,
    `<div class="a"><div class="aa"><b class="d">Aa</b><span>${escapeHtml(theme.display)}</span></div><div class="pal">${tilePalette(theme)}</div></div>
<div class="f" style="flex-wrap:nowrap"><span class="b p">${words.button}</span><span class="b o">${words.second}</span><span class="sw" style="margin-left:auto"><i></i></span><span class="sw n"><i></i></span><span class="ck">${TICK}</span></div>
<div class="f" style="flex-wrap:nowrap;overflow:hidden">${chipRow(words.chips)}<span class="sl" style="margin:0 12px"><i></i></span></div>
<div class="two"><div class="c it"><div class="i">${STAR}</div><div><b class="d">${words.title}</b><span class="m">${escapeHtml(theme.text)}</span></div></div><div style="align-self:center"><div class="in on">${words.field}</div></div></div>`,
    theme,
  );
}

const section = (title, body, style = "") =>
  `<section style="${style}"><h2>${title}</h2>${body}</section>`;

/** The whole kit of one theme on a sheet. @param {import('./theme.js').Theme} theme */
export function themeSheet(theme, card) {
  const words = sampleWords(card);
  const swatches = [
    ["Ground", theme.ground],
    ["Surface", theme.surface],
    ["Text", theme.ink],
    ["Quiet text", theme.muted],
    ["Lines", theme.line],
    ["Accent", theme.accent],
    ["Panel", theme.panel],
    ["On panel", theme.panelAccent],
  ].map(
    ([name, colour]) =>
      `<div><i style="background:${colour}"></i>${name}<br><span>${colour.toUpperCase()}</span></div>`,
  );
  const brandSize = words.brand.length > 12 ? 34 : 48;
  return kitPage(
    SHEET_STYLES,
    [
      section(
        "Colours",
        `<div class="pal">${swatches.join("")}</div>`,
        "grid-column:1/-1",
      ),
      section(
        "Lettering",
        `<div class="r"><span class="d" style="font-size:${brandSize}px">${words.brand}</span><span>${escapeHtml(theme.display)}</span></div><div class="r"><span class="d" style="font-size:30px">${words.title}</span><span>Heading</span></div><div class="r"><span style="font-size:18px">${words.line}</span><span>${escapeHtml(theme.text)}</span></div><div class="r"><span style="font-size:15px" class="m">0123456789 € £ $ %</span><span>Small</span></div>`,
      ),
      section(
        "Buttons",
        `<div class="s"><div class="f"><span class="b p">${words.button}</span><span class="b o">${words.second}</span></div><div class="f"><span class="b q">${words.second}</span><span class="b g">${words.second}</span><span class="i">${STAR}</span></div></div>`,
      ),
      section(
        "Choices",
        `<div class="s"><div class="f">${chipRow(words.chips)}</div><div class="f" style="gap:16px"><span class="sw"><i></i></span><span class="sw n"><i></i></span><span class="ck">${TICK}</span><span class="ck n"></span><span class="rd"><i></i></span></div><div style="padding:12px 0"><div class="sl"><i></i></div></div></div>`,
      ),
      section(
        "Fields",
        `<div class="s"><div class="in on">${words.field}</div><div class="in">${words.field}</div></div>`,
      ),
      section(
        "Cards",
        `<div class="c" style="padding:20px 22px;display:flex;gap:16px;align-items:center"><div class="i">${STAR}</div><div><b class="d" style="font-size:21px;display:block;margin-bottom:4px">${words.title}</b><span class="m">${words.line}</span></div></div>`,
      ),
      section(
        "Strong panel",
        `<div style="padding:18px 22px;border-radius:var(--radius);background:var(--panel);color:var(--panel-ink);display:flex;gap:16px;align-items:center;justify-content:space-between"><b class="d" style="font-size:21px;letter-spacing:0">${words.title}</b><span class="b" style="background:var(--panel-accent);color:var(--on-panel-accent)">${words.button}</span></div>`,
      ),
    ].join(""),
    theme,
  );
}
