# Build a page people pass around

Work around one idea and one picture. Leave things out.

## Choose the picture first

One of four, whichever carries the idea best:
- the real product at work, huge and finished to the last pixel, with true content;
- masterful type, where the words are the picture;
- a diagram that explains the one thing worth understanding;
- one engineered object with real material, light and shadow, made in three.js.

A good photograph of theirs beats all four. Do not draw people, animals, food or places in code: they look amateur.

Spend most of your effort here: material, highlights, a shadow where it touches the ground, small true details. If it looks like clip art or a template, it is not finished.

## The first screen, at 1280 by 800

[job.md](job.md) says what the first screen must do. Pick the layout that does it. Whatever the layout, it stays quiet so that one thing in it can be special.

### The calm hero: for one product, a service, a sign-up

- **Header**, about 72px high: logo left, three or four links in the middle at 15px, one dark button right.
- **Left, about 40% of the width**, starting 76px from the edge and centred in height: if there is a true proof, one small line of it; a headline of 2 to 5 words on two lines, 84 to 96px, line-height 1, letter-spacing -0.04em; one or two short sentences at 19px saying what it does; one button about 58px high with a few words beside it; one small line of reassurance if it is true.
- **Right, about 45% of the width and 60% of the height**: the subject, whole and not cropped, large, with a soft shadow. Air all around it.
- **One small real piece of the product** in front of the lower edge of the subject, about a quarter of the screen wide: a card with two lines of true content that proves what the headline says.
- **One ground behind everything**: a single colour or scene with a slow change of light, running through the header and to all four edges. No box around the picture, no second panel.
- One saturated colour belongs to the subject. The button is dark or light, not a third colour. Nothing else asks for attention.

The subject carries the charm: a thing everyone knows, with one surprising change that tells the promise. It is round, soft-lit and finished like a good toy or a product photograph: highlights, shaded sides, a glow of reflected colour, small true details. Build it in three.js or with careful layered shading. A flat outline drawing is not enough here.

### The shelf: for a marketplace, shop, catalogue or gallery

There is no hero. The cards are the page, and the card is what you design.

- **Header**, 64px.
- **One slim strip**, 120px at most: a headline of 2 to 6 words at 36 to 48px and one short sentence beside or under it. With more than about 12 items, a search field or groups go here too. No picture and no big button in this strip.
- **Then the cards**, in an even grid, all the same size. Twelve items are twelve cards: four across at 1280, three on a tablet, one or two on a phone. At 1280 by 800 at least eight whole cards show, and the third row has begun.
- **Every card is a clear object with an edge**: its own surface, one picture that fills the top half or more, the name, the question it answers or what it gives, one true result, and the price or "Free" when that differs between cards. The whole card can be pressed and shows it on hover.
- **Same skeleton, different picture.** The name, text and result sit in the same place on every card, so that the eye can compare. The pictures share one light, angle and family of colours, and no two could be swapped.
- No item gets a bigger card, a slider or a demonstration on this page unless the owner asks for a featured one. Trying it out belongs on the item's own page.
- After the cards: how it works in one short row, how to add your own if that exists, the footer. Nothing else.

Design one card until it is so good that somebody would want to collect the set. Then make the other eleven to the same standard.

### Others
- **The scene**, for a place, an event or a story: a complete place or poster fills the screen, the name sits in its quiet part, one line and one button.
- **The product stage**, for one physical or very visual product: the object almost as wide as the screen with one very large word behind it.

Type that fills the whole screen is a poster, not a landing page. Offer it as one of three ideas at most, and only when the words themselves are the idea.

## The rest

Three to five sections, in the order of the visitor's questions. Each has one thought, at most 35 words, and one large picture of the same subject doing something new: closer, turned, at work. Headings 48 to 64px, text 18 to 20px. Neighbouring sections differ in colour field and composition. The last section is as finished as the first. End with the button and a thin footer.

Use the colours in their proportions, the typefaces, the logo and the true sentences, from their brand or from the new look they picked.

A deck is 16:9: one idea a slide, a title that states the point in a full sentence, text no smaller than 28px at 1920 wide, the same subject running through it. A one-pager is a single A4 page, 794 by 1123px, made to print: one picture that takes a third to a half of the page, a headline readable at arm's length, text no smaller than 10pt, every fact needed to act, and a safe margin of 12mm. Nothing on it can be pressed, so write out the phone number and address.

## Technical

One complete HTML page with the CSS inside. Good at 390px wide with no sideways scroll. Respect reduced motion. A 3D picture is drawn once and does not keep the computer busy. No picture may load from another website: put pictures inside the page.
