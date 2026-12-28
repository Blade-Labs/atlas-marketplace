// SKILL.md: the first file Claude reads. It says which other files to open for which job.
import { FILE_NAMES } from "../formats.js";
import { brandName } from "../state.js";

function finishedWork(pieces) {
  if (!pieces.length) return "`examples/`";
  const links = pieces.map((piece) => {
    const file = `${FILE_NAMES[piece]}.html`;
    return `[${file}](examples/${file})`;
  });
  return `the finished work in \`examples/\` (${links.join(", ")})`;
}

/** @param {import('../logo/clean.js').Logo | null} logo */
function logoStep(logo) {
  if (!logo) {
    return `   **The logo** is not here yet. If you can open their website, take the file from there, SVG first, save it as \`theme/logo.png\` or \`.svg\` and show it to the person to confirm. If not, ask for it. Never draw one.`;
  }
  let versions = "";
  if (logo.light) {
    versions =
      " On dark grounds use [theme/logo-on-dark.png](theme/logo-on-dark.png), on light ones where the first is hard to read [theme/logo-on-light.png](theme/logo-on-light.png).";
  } else if (logo.ground) {
    versions = ` Where it is hard to read, set it on a plain ${logo.ground} plate.`;
  }
  return `   **The logo** is [theme/logo.png](theme/logo.png). Always use the file and put it inside the piece as data; never redraw it or type the name in its place.${versions} Leave space around it of at least half its height.`;
}

function artworkSteps({ pieces, logo }) {
  return `2. **Look at what exists.** Open ${finishedWork(pieces)} and match its quality.
3. **Use the theme.** Paste [theme/theme.css](theme/theme.css) first and use its variables for every colour, typeface and corner. [theme/kit.html](theme/kit.html) shows every part. Add no other colours or fonts.
${logoStep(logo)}`;
}

/**
 * @param {string} name  The name of the skill, which is also the name of its folder.
 * @param {import('./skill-text.js').SkillText} skill
 * @param {{pieces: import('../formats.js').Piece[], logo: import('../logo/clean.js').Logo | null}} [artwork]  Omit for a read-only Markdown copy.
 */
export const skillRouter = (name, skill, artwork) => `---
name: ${name}
description: ${JSON.stringify(skill.description)}
---

# ${brandName()} design

${skill.idea}

This file is the router. Read it first, then open only the files it names for the job in hand.

## Always read

1. [taste.md](taste.md): what this person chooses and refuses. **It wins over everything else here.**
2. [brand.md](brand.md): who it is for, and how colour, type, pictures, layout and words are used.

## Making X, open Y

| Making | Open |
|---|---|
| A website, a landing page, a shop or a catalogue | [formats/website.md](formats/website.md) |
| A slide deck | [formats/deck.md](formats/deck.md) |
| One sheet: a product sheet, an offer, a menu, a flyer | [formats/one-pager.md](formats/one-pager.md) |
| A proposal, a report or a guide of several pages | [formats/document.md](formats/document.md) |
| A post, a story or a link preview | [formats/social-post.md](formats/social-post.md) |
| A newsletter, an announcement or an invitation | [formats/email.md](formats/email.md) |
| A screen of an app, a form or a dashboard | [formats/app-screen.md](formats/app-screen.md) |

For anything else, open the nearest one and ask where the piece will be seen, for how long and from how far away.

## The steps

1. **Who is it for.** Answer the five questions in [method/reader.md](method/reader.md). Ask about what is missing. Never invent facts.
${
  artwork
    ? artworkSteps(artwork)
    : `2. **Look at what exists.** Ask the person for a sample or logo if needed.
3. **Use the brand.** Follow the colours and type in brand.md.`
}
4. **Choose the layout** with [method/layout.md](method/layout.md) and the format's guide.
5. **Make it,** complete.
6. **Look at it and repair it** with [method/check.md](method/check.md) before you show it.
7. ${artwork ? "**Learn.** After the person picks or changes something, add one line to the log in taste.md: the date, what, and why. A choice that comes back three times becomes a rule." : "**Keep these files read-only.** Suggest new preferences in the conversation."}

## Always

- The person's own words win over this skill.
- Say what you checked and what you could not check.
- Mark blanks clearly. A made-up price, customer or number is worse than a gap.
`;
