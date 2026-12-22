// What an app's page says to a visitor. The ten first-party apps have hand-written words.
// Every other app is presented from its manifest alone.
//   headline  the visitor's problem, in the visitor's words
//   line      what changes
//   result    a heading for the finished example
//   ask       something to ask a new chat once the file is attached
//   close     the last invitation
//   side      where the object stands in the opening picture: right, left,
//             centre, or wide for a scene across the whole page
//   related   the two apps to show next
//   search    everyday words that should find the app, beside those in its manifest
const written = {
  company: {
    headline: 'Every new chat starts with you explaining your business.',
    line: 'Write the introduction once. From then on, just attach it.',
    result: 'An introduction your AI can keep',
    ask: 'Suggest a plan for next week.',
    close: 'Explain it one last time.',
    side: 'left',
    related: ['customer', 'voice'],
    search:
      'introduce introduction about business background startup agency shop team mission story explain explaining repeat repeating again everything sell do',
  },
  customer: {
    headline: 'Your AI doesn’t know who you sell to.',
    line: 'Tell it once: who buys, what made them look, and what settled it.',
    result: 'A buyer you can picture',
    ask: 'Write a first email to this customer.',
    close: 'Introduce your AI to your customer.',
    side: 'wide',
    related: ['interview', 'offer'],
    search:
      'buys buyer bought client clients audience target market sell selling people user users persona who want',
  },
  decision: {
    headline: 'What did we actually agree?',
    line: 'Paste the messy thread. See which way you went, and why, on one page.',
    result: 'The road you took, and the ones you didn’t',
    ask: 'Why did we raise the price?',
    close: 'Settle it before the next call.',
    side: 'wide',
    related: ['company', 'interview'],
    search:
      'choose chose chosen choice decide decided deciding agreed why reason reasons meeting thread email slack forgot forget remember change changed price',
  },
  design: {
    headline: 'Everything your AI designs looks like everyone else’s.',
    line: 'Choose your colours, type and layout once. Attach the file, and your AI has them to work from.',
    result: 'A page that looks like you',
    ask: 'Design a price card in our style.',
    close: 'Give your AI your taste.',
    side: 'centre',
    related: ['voice', 'company'],
    search:
      'colour colours color colors logo font typography look website slides deck visual generic ugly template pretty',
  },
  interview: {
    headline: 'You kept the summary and lost the quote.',
    line: 'Keep their exact words next to what you think they mean, and never mix the two.',
    result: 'Their words, then your reading',
    ask: 'What did this customer say, word for word?',
    close: 'Keep their words.',
    side: 'right',
    related: ['customer', 'problem'],
    search:
      'call calls talk talked said say says quotes conversation recording note notes meeting meetings summary listen',
  },
  jobs: {
    headline: 'What are your customers trying to get done?',
    line: 'Write down what draws them to you and what holds them back.',
    result: 'What they are really trying to do',
    ask: 'What might stop this customer from switching?',
    close: 'See it from their side.',
    side: 'centre',
    related: ['problem', 'customer'],
    search:
      'goal goals hire need needs why want wants buy switch progress reason reasons',
  },
  offer: {
    headline: 'You know it’s good. Your offer doesn’t say so.',
    line: 'Turn what you sell into a promise, a price and a reason to believe it.',
    result: 'An offer someone can say yes to',
    ask: 'Turn this offer into a short web page.',
    close: 'Write the offer you would accept.',
    side: 'right',
    related: ['product', 'customer'],
    search:
      'sell selling sells cost costs charge package deal pitch proposal landing guarantee discount quote',
  },
  problem: {
    headline: 'Would anyone pay to fix this today?',
    line: 'Write down what hurts, what they do about it now and what waiting costs.',
    result: 'The problem worth solving first',
    ask: 'Argue against this. What is the strongest case?',
    close: 'Find out what hurts.',
    side: 'left',
    related: ['jobs', 'offer'],
    search:
      'pains hurt hurts painful struggle complaint complaints annoying frustration urgent pay',
  },
  product: {
    headline: 'Your AI keeps promising things you haven’t built.',
    line: 'Separate what works today from what is only planned.',
    result: 'Real today, and not yet',
    ask: 'Which features can the website mention?',
    close: 'Promise only what is real.',
    side: 'right',
    related: ['offer', 'decision'],
    search:
      'sell sells app software tool service feature works does build built promise promises launch made',
  },
  voice: {
    headline: 'It reads like AI wrote it.',
    line: 'Give it a sentence you would publish and one you never would.',
    result: 'The same trip, in your voice',
    ask: 'Write a booking email that sounds like us.',
    close: 'Sound like yourself again.',
    side: 'centre',
    related: ['design', 'company'],
    search:
      'tones sound sounds write writes wrote robotic email emails posts newsletter linkedin social words phrases generic',
  },
}

// Many summaries open with the question the app answers. That question is the headline.
function fromManifest(app) {
  const [, question, rest] = app.summary.match(/^([^.?!]+\?)\s+(.+)$/) ?? []
  return {
    headline: question ?? app.title,
    line: rest ?? app.summary,
    result: 'What you leave with',
    ask: app.guidance.proof,
    close: 'Make your own.',
    side: 'right',
    related: [],
    search: '',
  }
}
export const pitch = (app) =>
  Object.hasOwn(written, app.id) ? written[app.id] : fromManifest(app)

// What the front page and My files need to know about an app, beside its manifest.
export const pointers = (apps) =>
  Object.fromEntries(
    apps.map((app) => {
      const { headline, search, related } = pitch(app)
      return [app.id, { headline, search, related }]
    }),
  )

export function relatedApps(app, apps) {
  const others = apps.filter((other) => other.id !== app.id)
  const chosen = pitch(app)
    .related.map((id) => others.find((other) => other.id === id))
    .filter(Boolean)
  const alike = others.filter((other) => other.category === app.category)
  return [...new Set([...chosen, ...alike, ...others])].slice(0, 2)
}
