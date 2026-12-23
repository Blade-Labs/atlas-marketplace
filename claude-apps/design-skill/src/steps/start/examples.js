// Designs that Claude made in this app. The start page shows those of the chosen piece.
import { state } from "../../state.js";
import { byId, create } from "../../ui/dom.js";

const NOTE = "Example for an invented company";

/** For each piece the shape of the pictures, and per picture its file and what is on it. */
const EXAMPLES = {
  landing: {
    ratio: "16/10",
    pictures: {
      "web-payroll":
        "Payroll software website, dark green, with the payroll screen beside the headline",
      "web-dentist":
        "Dentist website: new patients welcome, with a panel to book a free time today",
      "web-marketplace":
        "Marketplace for ready-made spreadsheets with search, filters and a card for each one",
      "web-marketplace-dark":
        "The same marketplace in dark: a list on the left, a large preview on the right",
      "web-payroll-light":
        "Payroll software website in white and blue, with the payroll screen beside the headline",
    },
  },
  deck: {
    ratio: "16/9",
    pictures: {
      "deck-chart":
        "Growth slide: monthly revenue has more than tripled in one year",
      "deck-product":
        "Product slide: connect the bank, check one screen, press Pay",
      "deck-problem":
        "Problem slide: most small companies still do payroll by hand in a spreadsheet",
      "deck-cover":
        "Cover slide: payroll software for small companies, with its main screen",
      "deck-ask":
        "Closing slide: raising 3 million euros, and the two founders",
    },
  },
  pdf: {
    ratio: "794/1123",
    pictures: {
      "pdf-dark": "Product sheet in dark blue: 10 minutes instead of two days",
      "pdf-light": "Product sheet in white and green with the payroll screen",
      "pdf-editorial":
        "Product sheet with fine type: payroll in ten minutes, not two days",
    },
  },
};

let shownFor = "";

export function drawExamples() {
  if (shownFor === state.format) return;
  shownFor = state.format;
  const { ratio, pictures } = EXAMPLES[shownFor];
  const examples = byId("examples");
  examples.className = shownFor;
  examples.style.setProperty("--ratio", ratio);
  examples.replaceChildren(
    ...Object.entries(pictures).map(([file, about]) =>
      create("img", {
        src: `examples/${file}.jpg`,
        alt: `${NOTE}. ${about}`,
        title: NOTE,
      }),
    ),
  );
}
