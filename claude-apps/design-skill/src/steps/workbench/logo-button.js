// The user's logo at the top of a step: add it, change it or take it away.
import { runJob, runningJob } from "../../claude/jobs.js";
import { inPlainWords, wasStopped } from "../../claude/errors.js";
import { redraw } from "../../events.js";
import { readLogo } from "../../logo/clean.js";
import { groundFor } from "../../logo/placing.js";
import { saveState, state } from "../../state.js";
import { button, byId, create } from "../../ui/dom.js";
import { currentMessage } from "../../ui/messages.js";
import { changeDesign } from "../design/work.js";
import { isBlank } from "../flow.js";

const IS_A_PHOTO =
  "This looks like a photo or a screenshot. Add it as a screenshot instead, or use a logo on a plain or empty ground.";
const UNREADABLE =
  "This picture could not be read. Use a PNG, SVG, JPG or WebP.";
const PUT_LOGO_IN =
  "Use our logo, which I have just added, in place of our written name in the header or on the cover, and at the foot.";

const chooseFile = () => byId("logo-input").click();

export function setUpLogoButton() {
  const input = byId("logo-input");
  input.onchange = () => {
    const [file] = input.files;
    input.value = "";
    if (file) takeLogo(file);
  };
}

async function takeLogo(file) {
  const message = currentMessage();
  message.textContent = "";
  const logo = await readLogo(file).catch(() => null);
  if (!logo || logo.photo) {
    message.textContent = logo ? IS_A_PHOTO : UNREADABLE;
    return;
  }
  state.logo = logo;
  state.noLogo = false;
  saveState();
  redraw();

  // A design made without a logo has the name in letters. Claude puts the logo in its place.
  const { format } = state;
  const html = state.view === "design" && state.html[format];
  if (!html || /\sdata-logo\b/.test(html)) return;
  const error = await runJob(() => changeDesign(format, PUT_LOGO_IN, null));
  if (error && !wasStopped(error)) message.textContent = inPlainWords(error);
}

export function drawLogoButton() {
  const box = byId("work-logo");
  box.hidden = !!runningJob() || state.pairing || isBlank();
  if (box.hidden) return;
  const { logo } = state;
  if (!logo) {
    box.replaceChildren(button("Add my logo", chooseFile, "plain"));
    return;
  }
  const image = create("img", {
    src: logo.src,
    alt: "Your logo. Press to change it.",
  });
  image.style.background = groundFor(logo);
  const change = create(
    "button",
    {
      type: "button",
      className: "current-logo",
      title: "Change logo",
      onclick: chooseFile,
    },
    image,
  );
  const remove = button(
    "×",
    () => {
      state.logo = null;
      state.noLogo = true;
      saveState();
      redraw();
    },
    "remove",
  );
  remove.ariaLabel = "Remove the logo";
  box.replaceChildren(change, remove);
}
