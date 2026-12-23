// Finished themes. Claude chooses the ones that suit a business and never invents colours.
import { THEME_FIELDS } from "./theme.js";

// One theme per line, so that they can be compared. After id and name come the values of
// THEME_FIELDS in their order, and last the kinds of business it suits.
// prettier-ignore
const ROWS = [
  ['white-cobalt', 'White and cobalt', '#FFFFFF', '#F5F7FA', '#0F172A', '#56627A', '#E1E6EE', '#1D4ED8', '#FFFFFF', '#0F1E45', '#8FB4FF', 'Inter', 'Inter', 700, -0.03, 10, 'line', 'software, services; clear and trusted'],
  ['white-ink', 'White and black', '#FFFFFF', '#F6F6F7', '#111113', '#63646B', '#E4E4E7', '#111113', '#FFFFFF', '#17171A', '#FFFFFF', 'Geist', 'Geist', 600, -0.04, 8, 'line', 'shops, catalogues, studios; the content carries the colour'],
  ['white-green', 'White and green', '#FFFFFF', '#F4F8F6', '#10231B', '#53675E', '#DFE8E3', '#0B7A4B', '#FFFFFF', '#0E3B2A', '#A9F0B8', 'Figtree', 'Figtree', 700, -0.03, 12, 'line', 'money, health, food; calm progress'],
  ['white-red', 'White and red', '#FFFFFF', '#F7F7F8', '#17171A', '#62626A', '#E5E5E8', '#D3222F', '#FFFFFF', '#17171A', '#FF5A5F', 'Schibsted Grotesk', 'Instrument Sans', 700, -0.03, 4, 'line', 'shops, media, sport; direct'],
  ['white-orange', 'White and orange', '#FFFFFF', '#F8F7F5', '#1B1917', '#67625C', '#E8E4DF', '#C93F08', '#FFFFFF', '#1F1D1B', '#FF8A4C', 'Bricolage Grotesque', 'Instrument Sans', 700, -0.03, 12, 'line', 'trades, tools, food; practical energy'],
  ['white-violet', 'White and violet', '#FFFFFF', '#F7F6FB', '#1B1630', '#615C78', '#E6E3F0', '#5B3FD6', '#FFFFFF', '#211A47', '#B9A8FF', 'Onest', 'Onest', 700, -0.03, 14, 'line', 'creative tools, learning, AI'],
  ['white-berry', 'White and berry', '#FFFFFF', '#FAF6F8', '#26121C', '#6E5963', '#ECE1E6', '#B4235E', '#FFFFFF', '#3A1026', '#FF9CC0', 'Outfit', 'DM Sans', 600, -0.02, 16, 'line', 'beauty, gifts, events'],
  ['white-green-lime', 'White, deep green and lime', '#FFFFFF', '#F3F6F1', '#0D2B27', '#526660', '#DCE4DD', '#0F4A3C', '#FFFFFF', '#0D2B27', '#B8F27C', 'Instrument Sans', 'Instrument Sans', 700, -0.03, 10, 'line', 'finance, energy, marketplaces; fresh and grown-up'],
  ['white-navy-coral', 'White, navy and coral', '#FFFFFF', '#F6F7FA', '#131C35', '#5A637A', '#E2E6EE', '#E0442E', '#FFFFFF', '#131C35', '#FF7A63', 'Manrope', 'Manrope', 800, -0.03, 12, 'line', 'travel, services, communities; friendly'],
  ['mist-blue', 'Pale blue and navy', '#F3F6FB', '#FFFFFF', '#10203A', '#53637D', '#DCE4EF', '#1F5FE0', '#FFFFFF', '#12264D', '#9CC2FF', 'Figtree', 'Figtree', 700, -0.03, 16, 'shadow', 'service, apps, clinics; friendly'],
  ['mist-sage', 'Pale sage and green', '#F1F5F1', '#FFFFFF', '#15261D', '#55675C', '#DAE3DB', '#1F6B45', '#FFFFFF', '#17402C', '#C5EBB6', 'Instrument Sans', 'Instrument Sans', 600, -0.02, 12, 'line', 'home, nature, health'],
  ['mist-aqua', 'Pale aqua and teal', '#F0F7F7', '#FFFFFF', '#0E2A2E', '#50696C', '#D6E5E6', '#0B7480', '#FFFFFF', '#0D3A40', '#8DE3DF', 'Manrope', 'Manrope', 700, -0.03, 14, 'shadow', 'clinics, care, science only'],
  ['grey-blue', 'Light grey and blue', '#F1F3F5', '#FFFFFF', '#15191E', '#59626D', '#DBDFE4', '#0F62D6', '#FFFFFF', '#15191E', '#7FB6FF', 'Geist', 'Geist', 600, -0.03, 6, 'line', 'large catalogues, technical products'],
  ['grey-ink-lime', 'Light grey, black and lime', '#F2F3EF', '#FFFFFF', '#151713', '#5D6158', '#DDDFD7', '#1A1D17', '#FFFFFF', '#1A1D17', '#CDF564', 'Space Grotesk', 'Geist', 600, -0.03, 10, 'line', 'new products, marketplaces, AI; sharp'],
  ['mist-rose', 'Pale rose and red', '#FCF5F5', '#FFFFFF', '#2A1519', '#74595E', '#F0E0E1', '#BE2F45', '#FFFFFF', '#4A1524', '#FFB3BE', 'DM Sans', 'DM Sans', 700, -0.03, 18, 'shadow', 'family, food, care'],
  ['serif-navy', 'White and navy', '#FFFFFF', '#F5F6F9', '#121C33', '#58627A', '#DFE3EB', '#1E3A74', '#FFFFFF', '#121C33', '#C9D8FF', 'Source Serif 4', 'Instrument Sans', 600, -0.02, 2, 'line', 'law, finance, advice'],
  ['serif-burgundy', 'White and burgundy', '#FFFFFF', '#F7F5F5', '#211417', '#6A5A5D', '#E7E0E1', '#7A1F33', '#FFFFFF', '#4B1220', '#F6D9D3', 'Newsreader', 'Instrument Sans', 500, -0.02, 0, 'line', 'law, heritage, publishing, wine'],
  ['serif-forest', 'Soft white and forest green', '#F7F8F6', '#FFFFFF', '#14241C', '#57665D', '#DFE4DF', '#1D4D3A', '#FFFFFF', '#15362A', '#DCE8C8', 'Newsreader', 'Figtree', 500, -0.02, 4, 'line', 'private advice, estates, hotels'],
  ['serif-ink', 'White and ink', '#FFFFFF', '#F6F6F5', '#171717', '#636361', '#E3E3E0', '#171717', '#FFFFFF', '#1C1C1C', '#FFFFFF', 'Instrument Serif', 'Instrument Sans', 400, -0.02, 0, 'line', 'studios, architects, advice; very quiet'],
  ['serif-blue', 'Pale blue and classic blue', '#F6F8FB', '#FFFFFF', '#14213A', '#596580', '#DCE2EC', '#27509B', '#FFFFFF', '#16294F', '#BBD2FF', 'Playfair Display', 'Inter', 600, -0.01, 6, 'line', 'advice, schools, institutions'],
  ['dark-serif-navy-sand', 'Dark navy and sand', '#101A2E', '#18243C', '#F5F3EE', '#AEB6C6', '#2D3A54', '#E5C08A', '#1A1509', '#FBFAF7', '#101A2E', 'Newsreader', 'Instrument Sans', 500, -0.02, 2, 'line', 'law, private finance, hotels; discreet'],
  ['deep-green-lime', 'Deep green and lime', '#0D2B27', '#153833', '#F1F7F3', '#A3BDB4', '#2A4E47', '#B8F27C', '#10261A', '#FFFFFF', '#0D2B27', 'Figtree', 'Figtree', 700, -0.03, 10, 'line', 'finance, software; confident'],
  ['deep-navy-sky', 'Dark navy and sky blue', '#0E1B33', '#172845', '#F1F5FC', '#A4B3CE', '#2B3E60', '#7CB8FF', '#0B1A33', '#FFFFFF', '#1D4ED8', 'Inter', 'Inter', 700, -0.03, 10, 'line', 'security, data, banking'],
  ['graphite-green', 'Dark grey and green', '#121417', '#1B1E22', '#F2F3F5', '#A1A7B0', '#30343A', '#76D65B', '#0F1A0C', '#23272C', '#76D65B', 'Geist', 'Geist', 600, -0.03, 6, 'line', 'developers, technical catalogues, AI'],
  ['graphite-white', 'Black and white', '#131316', '#1D1D21', '#F5F5F6', '#A5A5AD', '#33333A', '#F5F5F6', '#131316', '#F5F5F6', '#131316', 'Instrument Sans', 'Instrument Sans', 600, -0.03, 10, 'line', 'galleries, catalogues, film; the content carries the colour'],
  ['deep-plum-pink', 'Dark plum and pink', '#28132C', '#371D3C', '#FBF2F9', '#C7AAC8', '#51315A', '#FF9EB8', '#2B1020', '#FFE3EA', '#7A1F4B', 'Bricolage Grotesque', 'DM Sans', 700, -0.03, 16, 'flat', 'music, dining, evening events'],
  ['night-aqua', 'Dark blue and aqua', '#0A1F2E', '#122C3F', '#EFF8FA', '#9DB7C4', '#254559', '#4FE0D0', '#06231F', '#FFFFFF', '#0A1F2E', 'Sora', 'Figtree', 700, -0.03, 12, 'line', 'music, sport, energy'],
  ['play-white-blue-yellow', 'White, blue and yellow', '#FFFFFF', '#FFF4C7', '#14204A', '#55608A', '#E6E3CF', '#2148D8', '#FFFFFF', '#2148D8', '#FFD84A', 'Bricolage Grotesque', 'Figtree', 800, -0.03, 20, 'flat', 'FUN: toys, schools, families'],
  ['play-white-red-sky', 'White, red and sky blue', '#FFFFFF', '#E4F3FF', '#1A2340', '#56617F', '#D5E5F2', '#DB2B2B', '#FFFFFF', '#CFE9FF', '#DB2B2B', 'Outfit', 'DM Sans', 800, -0.03, 22, 'flat', 'FUN: toys, families, sweets'],
  ['play-white-green-pink', 'White, green and pink', '#FFFFFF', '#FFE6EE', '#12322A', '#536B63', '#EFDDE3', '#0F7A52', '#FFFFFF', '#FFC9DA', '#0F5C40', 'Bricolage Grotesque', 'Onest', 800, -0.03, 18, 'flat', 'FUN: crafts, ice cream, gifts'],
  ['play-sky-red', 'Sky blue and red', '#CDE8FA', '#FFFFFF', '#13294A', '#41587A', '#A9CFE8', '#D12A2A', '#FFFFFF', '#FFFFFF', '#D12A2A', 'Outfit', 'Figtree', 800, -0.03, 20, 'flat', 'FUN: toys, children, swimming'],
  ['loud-blue-yellow', 'Bright blue and yellow', '#2443E8', '#3553F2', '#FFFFFF', '#D9E0FF', '#5B74F7', '#FFE14D', '#141B4D', '#FFE14D', '#141B4D', 'Archivo', 'Archivo', 800, -0.04, 8, 'flat', 'FUN: festivals, sport'],
  ['loud-green-pink', 'Green and pink', '#0C5A43', '#146B51', '#FFFFFF', '#BFE0D2', '#2E8067', '#FFB3D1', '#3A0A24', '#FFB3D1', '#0C5A43', 'Bricolage Grotesque', 'Instrument Sans', 800, -0.03, 14, 'flat', 'FUN: festivals, food markets, plants'],
  ['loud-black-white-orange', 'Black and orange', '#111111', '#1E1E1E', '#FFFFFF', '#B5B5B5', '#363636', '#FF5A1F', '#1A0800', '#FF5A1F', '#1A0800', 'Barlow Condensed', 'Archivo', 800, -0.01, 0, 'flat', 'FUN: clubs, concerts, sport'],
  ['butter-cobalt', 'Butter and cobalt', '#FFF6D8', '#FFFFFF', '#1B2145', '#575A76', '#EFDFAE', '#2746D8', '#FFFFFF', '#2746D8', '#FFD84A', 'Bricolage Grotesque', 'Figtree', 800, -0.03, 24, 'flat', 'FUN: toy shop, kids classes, ice cream, play cafe'],
  ['candy-pink', 'Pale pink and raspberry', '#FFEFF4', '#FFFFFF', '#3A1026', '#7A4A60', '#F6D0DC', '#D01B57', '#FFFFFF', '#D01B57', '#FFE1EA', 'Outfit', 'Outfit', 700, -0.02, 28, 'flat', 'FUN: ice cream, party, sweets, kids fashion'],
  ['garden-green', 'Garden green', '#F3F7EC', '#FFFFFF', '#1D2B1A', '#54624F', '#D7E1CB', '#2F6B2F', '#FFFFFF', '#1F4420', '#F2C14E', 'Young Serif', 'Figtree', 400, -0.015, 14, 'flat', 'florist, grocer, garden, farm shop'],
  ['cherry-milk', 'Soft white and cherry', '#FFFCFA', '#FBECE8', '#33141A', '#76525A', '#EED7D3', '#AE1B38', '#FFFFFF', '#5A1226', '#FFC9CF', 'Fraunces', 'DM Sans', 600, -0.025, 16, 'flat', 'bakery, cafe, cake maker, wedding'],
  ['stone-orange', 'Stone and orange', '#F1F1EF', '#FFFFFF', '#1C1C1A', '#5C5C58', '#D3D3CE', '#FF6B1A', '#1C1C1A', '#1C1C1A', '#FF6B1A', 'Barlow Condensed', 'Archivo', 700, 0, 2, 'line', 'builder, bike shop, gym, workshop'],
  ['olive-linen', 'Olive and linen', '#F2F0E8', '#FBFAF6', '#23261E', '#5C5F52', '#D8D4C6', '#4A5233', '#FFFFFF', '#33391F', '#E6E0C4', 'Instrument Serif', 'Instrument Sans', 400, -0.02, 0, 'line', 'hotel, skincare, spa, interior design'],
  ['deep-green-gold', 'Deep green and gold', '#14241E', '#1E332B', '#F2F0E7', '#B0BCB1', '#334B40', '#DCC48F', '#14241E', '#F2F0E7', '#14241E', 'Playfair Display', 'Figtree', 500, -0.015, 2, 'line', 'restaurant, hotel, jeweller, members club'],
  ['burgundy-rose', 'Dark burgundy and rose', '#2B0F18', '#3D1A25', '#FCEEEA', '#D6AFB1', '#5A2B38', '#F6AFA3', '#2B0F18', '#FCEEEA', '#7A1F35', 'Fraunces', 'Onest', 500, -0.025, 18, 'flat', 'wine bar, theatre, restaurant, record shop'],
  ['white-sunflower', 'White, black and yellow', '#FFFFFF', '#F4F6F7', '#1A1C1E', '#595F64', '#DDE1E4', '#FFC629', '#1A1C1E', '#1A1C1E', '#FFC629', 'Schibsted Grotesk', 'Schibsted Grotesk', 800, -0.02, 4, 'flat', 'charity, taxi, energy, school'],
  ['lilac-leaf', 'Pale lilac and green', '#EFEAF9', '#FFFFFF', '#1C2A25', '#56605F', '#D8CFEA', '#1F5B45', '#FFFFFF', '#1F5B45', '#FFC2AB', 'DM Sans', 'DM Sans', 700, -0.03, 20, 'flat', 'therapy, beauty, education, music school'],
  ['blush-plum', 'Blush and plum', '#FAF1EF', '#FFFFFF', '#35152A', '#74566A', '#EAD6D3', '#6B2145', '#FFFFFF', '#4A1530', '#F3BDB0', 'Playfair Display', 'DM Sans', 600, -0.02, 28, 'flat', 'beauty, wedding, fashion, florist'],
  ['poster-red-sky', 'Pale blue and poster red', '#DDEBF8', '#FFFFFF', '#1A1730', '#524F68', '#1A1730', '#CF2A1A', '#FFFFFF', '#1A1730', '#FF6A55', 'Archivo', 'Archivo', 800, -0.025, 0, 'line', 'FUN: festival, gallery, magazine, cinema'],
  ['white-lime', 'White, black and lime', '#FFFFFF', '#F4F3EF', '#171717', '#5C5B57', '#DFDDD6', '#D9F03F', '#171717', '#171717', '#D9F03F', 'Inter', 'Inter', 600, -0.035, 8, 'flat', 'finance, software, electric bikes, gym'],
  ['mono-magenta', 'Light grey and magenta', '#F7F7F8', '#FFFFFF', '#1B1A1E', '#5D5A63', '#DAD9DF', '#B0206A', '#FFFFFF', '#1B1A1E', '#FF7DBB', 'JetBrains Mono', 'Geist', 600, -0.04, 4, 'line', 'developer tool, data, hardware, research'],
  ['peach-teal', 'Pale peach and teal', '#FFEFE4', '#FFFFFF', '#17302F', '#526462', '#F3D6C4', '#0E5C5C', '#FFFFFF', '#0E4B4B', '#FFA37C', 'Outfit', 'Figtree', 600, -0.025, 18, 'flat', 'family cafe, kids classes, food, community'],
  ['midnight-mint', 'Dark teal and mint', '#0D1F24', '#162D34', '#E9F4F2', '#9FB7B8', '#274249', '#8FE0C4', '#0D1F24', '#E9F4F2', '#0F5146', 'Manrope', 'Manrope', 600, -0.03, 20, 'flat', 'sleep, wellbeing app, audio, energy'],
  ['white-forest', 'White and dark green', '#FFFFFF', '#EEF3EC', '#14241A', '#536158', '#D5DED3', '#17502F', '#FFFFFF', '#17402A', '#F6A45F', 'Archivo', 'Instrument Sans', 700, -0.02, 6, 'flat', 'outdoor gear, garden, charity, energy'],
  ['mist-violet-blue', 'Soft white and violet-blue', '#F6F6FB', '#FFFFFF', '#16163A', '#5A5A78', '#DCDCEC', '#3D3AE0', '#FFFFFF', '#16163A', '#A9A7FF', 'Space Grotesk', 'DM Sans', 700, -0.035, 14, 'shadow', 'marketplace, software, education, jobs'],
  ['soft-sky', 'Pale sky and blue', '#EAF3FC', '#FFFFFF', '#14283F', '#4C6078', '#CADCEE', '#1662B8', '#FFFFFF', '#12356B', '#FFD15C', 'Figtree', 'Figtree', 700, -0.025, 22, 'flat', 'childcare, clinic, school, travel'],
];

/** @type {import('./theme.js').Theme[]} */
export const LIBRARY = ROWS.map(([id, name, ...values]) => ({
  id,
  name,
  ...Object.fromEntries(
    [...THEME_FIELDS, "suits"].map((field, i) => [field, values[i]]),
  ),
}));

const POSITIONS = new Map(LIBRARY.map((theme, i) => [theme.id, i]));

export const isInLibrary = (id) => POSITIONS.has(id);

/** The place of a theme in the library, or undefined. */
export const positionOf = (id) => POSITIONS.get(id);

/** A theme by its id, or the first one if there is none with that id. */
export const libraryTheme = (id) => LIBRARY[POSITIONS.get(id) ?? 0];
