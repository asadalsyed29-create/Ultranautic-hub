// Everything the balloon merchant and the Storm Band say on Lorinix. [number of the recording in voice/<who>/, words]
// The recordings are made from these words (tools/voices.py), so change both together.
const LOR_LINES = {
  tobin: {
    name: 'Tobin', title: 'Balloon merchant',
    meet: [[1, "Ahoy down there! Well. Up there. Mind the gap, it's a long way to the bottom."], [2, "Name's Tobin. I sell things out of my balloon. Rope, maps, and the odd bit of sky."], [3, "Most folks never look up long enough to find me. You must be the curious sort."]],
    hello: [[[4, "Back again! The wind told me you'd come."]], [[5, "Welcome aboard. Well, nearly aboard. Don't lean on the basket."]], [[6, "What can I get you? Everything's cheaper than it looks. Nothing's cheaper than it is."]]],
    about: [[7, "Lorinix? It's a whole planet with no ground. None at all. Just islands, floating over a sea of cloud."], [8, "In the middle there's the Floating Plaza. On one side, the Home Islands, with windmills and little houses. On the other, the Floating Rocks. Cold up there. Bring a scarf."], [9, "And the Storm Band hang about on the plaza. Loud lot. Nice, though."]],
    price: [[10, "A pass to Lorinix is four hundred coins. It's yours for good, and you can go whenever you like."]],
    bought: [[11, "Pleasure doing business! Open your map, go to the planets and pick Lorinix. Or I can take you there right now."]],
    poor: [[12, "Ah. Your bag's a bit light. Finish a few quests and come back. I'm not going anywhere. Well. Up and down a bit."]],
    has: [[13, "You've already got a pass. Fancy a lift to Lorinix?"]],
    lift: [[14, "Hold on to something. Not me."]],
    bye: [[[15, "Fair winds!"]], [[16, "Mind the edge on your way out."]]],
    balloon: [[17, "This old thing? I stitched it myself. Every patch is from a different storm. The red one's from a supercell. Don't tell it I said that."], [18, "Why a balloon? Shops on the ground get rained on. Up here, I'm above most of it."]],
    home: [[19, "Welcome to Lorinix! Told you it was worth it. Everything floats here. Except your worries, I hope."]],
  },
  congestus: {
    name: 'Congestus', title: 'Storm Band', quest: 'lor_congestus',
    meet: [[1, "Oh, hello. Do I look taller to you? I feel taller today."], [2, "I'm Congestus. Cumulus is my little brother. I'm the one who actually grows."], [3, "There's a rock out west. The highest of the Floating Rocks. If I could see the view from up there, I'd know how tall I have to get."], [4, "Would you climb it for me? Touch the little cloud at the very top."]],
    yes: [[5, "Brilliant. Go up and up. Then a bit more up."]],
    going: [[6, "Not at the top yet? It's the highest rock. You'll know it. Your ears will pop."]],
    done: [[7, "You did it? How was the view? No, don't tell me. I'll see it myself one day."]],
    chat: [[[8, "Every big storm starts out like me. Remember that."]], [[9, "Cumulus says I show off. I say I'm just tall."]]],
  },
  hailstorm: {
    name: 'Hailstorm', title: 'Storm Band', quest: 'lor_hail',
    meet: [[1, "Careful. I drop things."], [2, "Hailstorm. I lost six hailstones on the Floating Rocks. They roll off when I sneeze."], [3, "Find them. They're round, white and cold. Like me, but small."]],
    yes: [[4, "Good. Don't eat them."]],
    going: [[5, "More hailstones are up on the snowy rocks. Look in the corners."]],
    done: [[6, "All six. Fine. Thank you. That was nice of you. Don't make it weird."]],
    chat: [[[7, "I'm not angry. It's just cold up here."]], [[8, "Ever been hit by a hailstone the size of a golf ball? I have. I threw it back."]]],
  },
  balllightning: {
    name: 'Ball Lightning', title: 'Storm Band', quest: 'lor_sparks',
    meet: [[1, "Ooh. You're round. I'm round too. Hello, round friend."], [2, "I'm Ball Lightning. Nobody knows how I work. Not even me."], [3, "Five of my sparks ran off to the Home Islands. They love the windmills. Can you catch them?"]],
    yes: [[4, "They glow. They buzz. They might tickle. Go, go, go!"]],
    going: [[5, "My sparks hide near the windmills and the rooftops. Follow the buzzing."]],
    done: [[6, "You found them all! Zap. That's a thank you zap."]],
    chat: [[[7, "Some people say I'm not real. Rude."]], [[8, "I float, I glow, I go pop. That's my whole thing."]]],
  },
  pistorm: {
    name: 'Pi Storm', title: 'Storm Band', quest: 'lor_digits',
    meet: [[1, "Three point one four one five nine. Sorry. Hello. I'm Pi Storm."], [2, "I've lost five digits. Three, one, four, one, five. They were carved on stones, and the wind blew them to the Home Islands."], [3, "Without them I start at nine. It's very confusing."]],
    yes: [[4, "Wonderful. Bring them back in any order. I'll sort them out."]],
    going: [[5, "Still missing some. Check the rooftops and the gardens."]],
    done: [[6, "Three, one, four, one, five! I'm whole again. Well. Irrational again."]],
    chat: [[[7, "My song never repeats. Never. Ever."]], [[8, "Circles are my favourite shape. Obviously."]]],
  },
  supercell: {
    name: 'Supercell', title: 'Storm Band', quest: 'lor_mills',
    meet: [[1, "Stand back. No. Closer. I want you to hear this."], [2, "I'm Supercell. I spin. The windmills on the Home Islands spin too, but not like me."], [3, "Go and visit all four windmills. Touch each door. Tell them Supercell says hello."]],
    yes: [[4, "Off you go. Quickly. Like the wind. Like me."]],
    going: [[5, "Some of the windmills haven't heard from me yet. There are four."]],
    done: [[6, "All four? They know who's boss now. Here, some coins. Don't spend them all on umbrellas."]],
    chat: [[[7, "I can last for hours. Most storms are gone in twenty minutes."]], [[8, "Hail, wind, lightning. I'm the whole package."]]],
  },
};
// what each Storm Band member's quest asks for, and how it shows in the quest list
const LOR_QUESTS = [
  { id: 'lor_congestus', who: 'congestus', name: "Congestus's view", desc: 'Reach the cloud on top of the highest Floating Rock', stat: 'lorTop', goal: 1, coins: 120 },
  { id: 'lor_hail', who: 'hailstorm', name: "Hailstorm's hailstones", desc: 'Find 6 hailstones on the Floating Rocks', stat: 'lorHail', goal: 6, coins: 150 },
  { id: 'lor_sparks', who: 'balllightning', name: 'Runaway sparks', desc: 'Catch 5 of Ball Lightning\'s sparks on the Home Islands', stat: 'lorSpark', goal: 5, coins: 150 },
  { id: 'lor_digits', who: 'pistorm', name: 'The lost digits', desc: 'Find the digit stones 3, 1, 4, 1, 5 on the Home Islands', stat: 'lorDigit', goal: 5, coins: 150 },
  { id: 'lor_mills', who: 'supercell', name: 'Supercell says hello', desc: 'Touch the doors of all 4 windmills on the Home Islands', stat: 'lorMill', goal: 4, coins: 150 },
];
