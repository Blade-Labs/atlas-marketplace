// While Claude writes, a design is written into its own page piece by piece, so shapes appear
// as they are drawn.
//
// That page has its own empty origin and cannot reach this one. Only the few lines in
// RECEIVER may run in it: the content security policy blocks every script in a design.
import { FORMATS } from "../formats.js";
import { create, prefersReducedMotion } from "./dom.js";
import { fitFrames } from "./preview-frame.js";

/** Runs inside the frame: adds what it is sent and scrolls along. */
const RECEIVER = (follow) =>
  `onmessage=e=>{const p=e.ports[0];if(!p)return;let f=${follow};document.open();p.onmessage=m=>{if(m.data.html)document.write(m.data.html);const d=document.documentElement;if(d&&f)scrollTo({top:d.scrollHeight,behavior:'smooth'})};p.postMessage('ready')}`;

const FADE_IN =
  "<style>@keyframes drawn{from{opacity:0}}body *{animation:drawn .7s}</style>";
const HAS_SOMETHING_TO_SEE = /<body[^>]*>[\s\S]*<(svg|h1|img|p)\b/i;

/**
 * @param {HTMLElement} box     Made by createPreview().
 * @param {boolean} follow      Scroll along with what is being drawn.
 * @returns {{isReady: () => boolean, write: (html: string) => void}} write() takes the whole
 *   design so far, as often as there is more of it.
 */
export function createLiveFrame(box, follow) {
  const { width, height } = FORMATS[box.dataset.format];
  const calm = prefersReducedMotion();
  const nonce = crypto.randomUUID();
  const frame = create("iframe", { title: "Design being drawn", tabIndex: -1 });
  frame.setAttribute("sandbox", "allow-scripts");
  frame.style.width = `${width}px`;
  frame.style.height = `${height}px`;
  frame.style.visibility = "hidden";
  // Any finished design is newer than this frame and takes its place.
  frame.dataset.drawnAt = "0";
  frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'"><script nonce="${nonce}">${RECEIVER(follow && !calm)}</script>`;

  const { port1: port, port2: frameEnd } = new MessageChannel();
  let ready = false;
  let waiting = [];
  port.onmessage = () => {
    ready = true;
    for (const message of waiting) port.postMessage(message);
    waiting = [];
  };
  frame.onload = () => {
    frame.onload = null;
    frame.contentWindow.postMessage(0, "*", [frameEnd]);
  };
  box.prepend(frame);
  fitFrames(box);

  let sent = 0;
  let visible = false;
  return {
    isReady: () => ready,
    write(html) {
      // Send whole tags only, so a half-written tag never shows.
      const end = html.lastIndexOf(">") + 1;
      if (end <= sent) return;
      let piece = html.slice(sent, end);
      sent = end;
      if (!calm)
        piece = piece.replace(/<head[^>]*>/i, (head) => head + FADE_IN);
      const message = { html: piece };
      if (ready) port.postMessage(message);
      else waiting.push(message);

      if (!visible && HAS_SOMETHING_TO_SEE.test(html)) {
        visible = true;
        frame.style.visibility = "";
        box.querySelector(".waiting")?.remove();
        box.classList.add("drawing");
      }
    },
  };
}
