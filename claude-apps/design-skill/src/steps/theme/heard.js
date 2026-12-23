// What Claude took from the user's words, shown while it works and to look up afterwards.
import { session, state } from "../../state.js";
import { byId, create, progressBar } from "../../ui/dom.js";
import { fileUrl } from "../../ui/file-url.js";
import { isReading } from "./screen.js";

/** What the list was drawn for, so it is only drawn again when there is more. */
let drawn = { words: null, count: 0, live: false };

export function drawHeard() {
  const box = byId("heard");
  const isLive = state.view === "theme" && isReading();
  const { heard } = state;
  drawWebsitePicture(isLive);
  box.hidden = state.view !== "theme" || (!heard.length && !isLive);
  if (box.hidden) return;

  const isSame = drawn.words === heard && drawn.live === isLive;
  if (isSame && drawn.count === heard.length) return;
  if (isLive) {
    if (!isSame) {
      box.replaceChildren(create("ul", { className: "live" }), progressBar());
      byId("choices").after(box);
    }
    // Only the new lines are added, so each one slides in once.
    const list = box.querySelector("ul");
    list.append(...heard.slice(list.children.length).map(heardLine));
  } else {
    box.replaceChildren(
      create(
        "details",
        {},
        create("summary", { textContent: "What Claude took from your words" }),
        create("ul", {}, ...heard.map(heardLine)),
      ),
    );
    byId("next").after(box);
  }
  drawn = { words: heard, count: heard.length, live: isLive };
}

const heardLine = ({ said, means }) =>
  create(
    "li",
    { className: said ? "" : "gap" },
    create("q", { textContent: said || "You did not say" }),
    create("span", { textContent: means }),
  );

function drawWebsitePicture(isLive) {
  const picture = byId("website-peek");
  const file = session.websiteScreenshot;
  picture.hidden = !(isLive && state.web?.state === "read" && file);
  if (!picture.hidden && picture.src !== fileUrl(file))
    picture.src = fileUrl(file);
}
