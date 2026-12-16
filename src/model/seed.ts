import type { Condition, Data, Group, Item, Question } from './types';

/**
 * Starter questions, groups and items, built from the original list.txt. Ids are fixed so that
 * two phones that both start from this data can exchange lists and still match records up.
 */

const SEED_TIME = 0;

type QuestionSeed = { key: string; label: string; kind: Question['kind']; options?: [string, string][] };

const QUESTIONS: QuestionSeed[] = [
  { key: 'season', label: 'Season', kind: 'single', options: [['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']] },
  { key: 'nights', label: 'Nights away', kind: 'number' },
  { key: 'sleeping', label: 'Sleeping in', kind: 'single', options: [['tent', 'Tent'], ['hut', 'Hut / bothy'], ['none', 'Not staying over']] },
  { key: 'cooking', label: 'Cooking', kind: 'multi', options: [['stove', 'Stove'], ['campfire', 'Campfire / BBQ']] },
  {
    key: 'activities',
    label: 'Activities',
    kind: 'multi',
    options: [
      ['hiking', 'Hiking'],
      ['trad', 'Trad climbing'],
      ['sport', 'Sport climbing'],
      ['swimming', 'Swimming & sauna'],
      ['mushrooms', 'Mushroom picking'],
      ['wildlife', 'Wildlife spotting'],
    ],
  },
  { key: 'expecting', label: 'Expecting', kind: 'multi', options: [['midges', 'Midges'], ['ticks', 'Ticks'], ['sun', 'Strong sun']] },
  { key: 'extras', label: 'Extras', kind: 'multi', options: [['car', 'Going by car'], ['drinks', 'Drinks']] },
];

export const qid = (key: string) => `seed-q-${key}`;
export const oid = (question: string, option: string) => `seed-o-${question}-${option}`;
export const iid = (key: string) => `seed-i-${key}`;
export const gid = (key: string) => `seed-g-${key}`;

const is = (question: string, ...options: string[]): Condition => ({
  type: 'options',
  questionId: qid(question),
  optionIds: options.map((o) => oid(question, o)),
});
const atLeast = (question: string, min: number): Condition => ({ type: 'range', questionId: qid(question), min });

type ItemSeed = Partial<Omit<Item, 'id' | 'updatedAt'>> & { name: string };
const charge = { prep: 'charge' };
const fill = { prep: 'fill' };

const ITEMS: Record<string, ItemSeed> = {
  'summer-tent': { name: 'Summer tent', when: [is('season', 'spring', 'summer')] },
  'winter-tent': { name: 'Winter tent', when: [is('season', 'autumn', 'winter')] },
  'red-pegs': { name: 'Red pegs', notes: 'For the winter tent', when: [is('season', 'autumn', 'winter')] },
  'silver-pegs': { name: 'Silver pegs', notes: 'Fit both tents' },
  'sand-pegs': { name: 'Sand pegs', toBuy: true },
  tarp: { name: 'Tarp' },
  'down-bag': { name: 'Down sleeping bag', when: [is('season', 'spring', 'autumn', 'winter')] },
  'light-bag': { name: 'Light sleeping bag', when: [is('season', 'summer')] },
  'double-bag': { name: 'Double sleeping bag' },
  'summer-mat': { name: 'Summer sleeping mat (green)', when: [is('season', 'spring', 'summer')] },
  'foam-mat': { name: 'Foam roll mat (blue)' },
  'autumn-mat': { name: 'Autumn sleeping mat (yellow)', when: [is('season', 'autumn', 'winter')] },
  'dofe-mat': { name: 'DofE sleeping mat (green)' },
  'camping-lamp': { name: 'Hanging camping lamp', ...charge },

  'filter-bottle': { name: 'Water-to-Go filter bottle' },
  lifestraw: { name: 'LifeStraw filter + bag' },
  'filter-plastic-bottle': { name: 'Plastic bottle for the filter', notes: 'Check it fits the filter' },
  'filter-cleaner': { name: 'Filter cleaner' },
  'water-5l': { name: '5 litre water bottle', notes: 'Stays in the car', ...fill, when: [is('extras', 'car')] },
  'water-2l': { name: '2 litre water bottle', notes: 'Stays in the car', ...fill, when: [is('extras', 'car')] },
  'chlorine-tablets': { name: 'Emergency chlorine tablets' },
  'boil-water': { name: 'Stove and pots to boil water' },
  cups: { name: 'Cups' },
  'insulated-bottle': { name: 'Insulated metal bottle 500 ml', notes: 'Carries water, stops it freezing or heating up' },

  'gas-large': { name: 'Gas canister (large)', when: [is('cooking', 'stove')] },
  'gas-small': { name: 'Gas canister (small)', toBuy: true, notes: 'Do we have one?', when: [is('cooking', 'stove')] },
  'stacking-pots': { name: 'Stacking pots', quantity: 2 },
  'forks-spoon': { name: 'Forks + spoon', notes: '2 forks, 1 spoon' },
  'folding-knife': { name: 'Wooden folding knife' },
  burner: { name: 'Burner', when: [is('cooking', 'stove')] },
  matches: { name: 'Matches or lighter', notes: 'In case the clicker breaks' },
  'matches-bag': { name: 'Small dry bag for matches' },
  'cutlery-set': { name: 'Cutlery set', toBuy: true, notes: 'Do we have it?' },
  bowl: { name: 'Bowl (orange)' },
  'carabiner-mug': { name: 'Carabiner mug' },
  'collapsible-cup': { name: 'Collapsible cup (light blue)' },
  'chopping-board': { name: 'Chopping board' },
  salt: { name: 'Salt', toBuy: true, notes: 'Buy a waterproof pill pot to keep it in' },
  oil: { name: 'Oil', notes: 'Small plastic olive oil bottle' },
  'waste-bags': { name: 'Plastic bags for waste', quantity: 2 },
  'bag-clips': { name: 'Food bag sealing clips', toBuy: true },
  tupperware: { name: 'Tupperware boxes', notes: 'For pre-made food and leftovers' },

  'big-wood': { name: 'Big wood' },
  'small-wood': { name: 'Small wood' },
  'fire-starter': { name: 'Fire starter' },
  barbecue: { name: 'Barbecue' },
  'hut-wood': { name: 'Arrange wood with the hut', notes: 'Sort out before going', when: [is('sleeping', 'hut')] },

  'head-torch': { name: 'Head torch', ...charge },
  'big-torch': { name: '2000 lumen torch', ...charge },

  earphones: { name: 'Pixel earphones', ...charge },
  'power-bank': { name: 'Portable charger', ...charge },

  'mini-whiskey': { name: 'Mini whiskey', notes: 'For hiking', when: [is('activities', 'hiking')] },
  'big-whiskey': { name: 'Bigger whiskey', notes: 'For camping', when: [is('sleeping', 'tent', 'hut')] },
  'sharing-mug': { name: 'Mug / cup for sharing drinks' },
  'wine-bottles': { name: 'Wine in 250 ml metal bottles', notes: 'So you can sip and close the lid', prep: 'decant the wine' },
  'wine-opener': { name: 'Wine bottle opener' },
  'beer-opener': { name: 'Beer bottle opener' },
  'drip-bag': { name: 'Waste bag for drips' },

  basket: { name: 'Basket', quantity: 2 },
  'mushroom-knife': { name: 'Mushroom knife' },

  sunglasses: { name: 'Sunglasses' },
  cap: { name: 'Baseball cap' },
  'wide-hat': { name: 'Wide-brim hat with drawstring' },
  'uv-lip': { name: 'UV lip balm' },

  headnet: { name: 'Head net' },
  coils: { name: 'Coils to burn' },
  smidge: { name: 'Smidge' },
  'skin-so-soft': { name: 'Avon Skin So Soft' },
  'thin-gloves': { name: 'Thin gloves' },
  'thin-buff': { name: 'Thin buff' },
  'thin-long-clothes': { name: 'Thin long clothes' },

  'long-socks': { name: 'Long socks' },
  'long-trousers': { name: 'Long trousers' },
  'tuck-top': { name: 'Long-sleeve top that tucks in' },
  'tick-card': { name: 'Tick remover card' },
  'tick-tweezers': { name: 'Tick remover tweezers' },
  'bite-cleaner': { name: 'Something to clean the bite', toBuy: true, notes: 'Research if needed' },

  binoculars: { name: 'Binoculars' },
  'bird-apps': { name: 'eBird / Merlin app', notes: 'On the phone' },
  'bird-book': { name: 'Mini bird ID book' },
  glasses: { name: 'Glasses' },

  swimsuit: { name: 'Swimsuit' },
  'microfibre-towel': { name: 'Microfibre towel', notes: 'To sit on' },
  poncho: { name: 'Poncho' },
  'standing-mat': { name: 'Standing mat' },
  'neoprene-socks': { name: 'Neoprene socks' },
  'neoprene-shoes': { name: 'Neoprene shoes' },
  wetsuit: { name: 'Wetsuit' },
  'flip-flops': { name: 'Flip flops' },
  'sauna-water': { name: 'Lots of water for the sauna' },
  'wet-bag': { name: 'Bag for wet stuff' },

  hairbands: { name: 'Hairbands' },
  hairbrush: { name: 'Hair brush' },
  toothpaste: { name: 'Mini toothpaste', when: [atLeast('nights', 1)] },
  toothbrush: { name: 'Toothbrush', when: [atLeast('nights', 1)] },

  harness: { name: 'Harness' },
  helmet: { name: 'Helmet' },
  'climbing-shoes': { name: 'Climbing shoes' },
  'chalk-bag': { name: 'Chalk bag + chalk' },
  'belay-device': { name: 'Belay device + screwgate' },
  rope: { name: 'Rope' },
  'rope-bag': { name: 'Rope bag' },
  cams: { name: 'Set of cams' },
  nuts: { name: 'Set of nuts' },
  'nut-key': { name: 'Nut key' },
  slings: { name: 'Slings' },
  extenders: { name: 'Extenders' },
  screwgates: { name: 'Spare screwgates' },
  cordelette: { name: 'Cordelette' },
  quickdraws: { name: 'Quickdraws' },
  'lower-off': { name: 'Sling + screwgate for lowering off' },
};

type GroupSeed = { name: string; notes?: string; when?: Condition[]; items: string[]; groups?: string[] };

/** Listed in top-level display order; sub-groups are referenced from their parent. */
const GROUPS: Record<string, GroupSeed> = {
  shelter: {
    name: 'Shelter & sleeping',
    when: [is('sleeping', 'tent', 'hut')],
    items: ['down-bag', 'light-bag', 'double-bag', 'summer-mat', 'foam-mat', 'autumn-mat', 'dofe-mat', 'camping-lamp'],
    groups: ['tent'],
  },
  tent: {
    name: 'Tent',
    when: [is('sleeping', 'tent')],
    items: ['summer-tent', 'winter-tent', 'red-pegs', 'silver-pegs', 'sand-pegs', 'tarp'],
  },
  water: {
    name: 'Water',
    items: ['filter-bottle', 'lifestraw', 'filter-plastic-bottle', 'filter-cleaner', 'water-5l', 'water-2l', 'chlorine-tablets', 'boil-water', 'cups', 'insulated-bottle'],
  },
  cooking: {
    name: 'Cooking',
    when: [is('cooking', 'stove', 'campfire')],
    items: [
      'gas-large', 'gas-small', 'burner', 'stacking-pots', 'forks-spoon', 'folding-knife', 'matches', 'matches-bag', 'cutlery-set',
      'bowl', 'carabiner-mug', 'collapsible-cup', 'chopping-board', 'salt', 'oil', 'waste-bags', 'bag-clips', 'tupperware',
    ],
  },
  fire: {
    name: 'Fire / BBQ',
    when: [is('cooking', 'campfire')],
    items: ['big-wood', 'small-wood', 'fire-starter', 'matches', 'barbecue', 'hut-wood'],
  },
  lighting: {
    name: 'Lighting',
    when: [atLeast('nights', 1)],
    items: ['head-torch', 'big-torch', 'camping-lamp'],
  },
  electronics: { name: 'Electronics', items: ['earphones', 'power-bank'] },
  clothing: { name: 'Clothing', items: [] },
  toiletries: { name: 'Hair & toiletries', items: ['hairbands', 'hairbrush', 'toothpaste', 'toothbrush'] },
  climbing: {
    name: 'Climbing',
    when: [is('activities', 'trad', 'sport')],
    items: ['harness', 'helmet', 'climbing-shoes', 'chalk-bag', 'belay-device', 'rope', 'rope-bag'],
    groups: ['trad', 'sport'],
  },
  trad: {
    name: 'Trad rack',
    when: [is('activities', 'trad')],
    items: ['cams', 'nuts', 'nut-key', 'slings', 'extenders', 'screwgates', 'cordelette'],
  },
  sport: { name: 'Sport climbing', when: [is('activities', 'sport')], items: ['quickdraws', 'lower-off'] },
  swimming: {
    name: 'Swimming & sauna',
    when: [is('activities', 'swimming')],
    items: ['swimsuit', 'microfibre-towel', 'poncho', 'standing-mat', 'neoprene-socks', 'neoprene-shoes', 'wetsuit', 'flip-flops', 'sauna-water', 'wet-bag'],
  },
  mushrooms: { name: 'Mushrooms', when: [is('activities', 'mushrooms')], items: ['basket', 'mushroom-knife'] },
  wildlife: { name: 'Wildlife spotting', when: [is('activities', 'wildlife')], items: ['binoculars', 'bird-apps', 'bird-book', 'glasses'] },
  sun: { name: 'Sun protection', notes: 'Summer and winter', when: [is('expecting', 'sun')], items: ['sunglasses', 'cap', 'wide-hat', 'uv-lip'] },
  midges: {
    name: 'Midges',
    when: [is('expecting', 'midges')],
    items: ['headnet', 'coils', 'smidge', 'skin-so-soft', 'thin-gloves', 'thin-buff', 'thin-long-clothes'],
  },
  ticks: {
    name: 'Ticks',
    when: [is('expecting', 'ticks')],
    items: ['long-socks', 'long-trousers', 'tuck-top', 'tick-card', 'tick-tweezers', 'bite-cleaner'],
  },
  drinks: {
    name: 'Drinks',
    when: [is('extras', 'drinks')],
    items: ['mini-whiskey', 'big-whiskey', 'sharing-mug', 'wine-bottles', 'wine-opener', 'beer-opener', 'drip-bag'],
  },
};

export function seedData(): Data {
  const questions: Record<string, Question> = {};
  QUESTIONS.forEach((q, order) => {
    questions[qid(q.key)] = {
      id: qid(q.key),
      label: q.label,
      kind: q.kind,
      options: (q.options ?? []).map(([key, label]) => ({ id: oid(q.key, key), label })),
      order,
      updatedAt: SEED_TIME,
    };
  });

  const items: Record<string, Item> = {};
  for (const [key, s] of Object.entries(ITEMS)) {
    items[iid(key)] = {
      id: iid(key),
      name: s.name,
      notes: s.notes ?? '',
      quantity: s.quantity ?? 1,
      prep: s.prep ?? '',
      toBuy: s.toBuy ?? false,
      when: s.when ?? [],
      updatedAt: SEED_TIME,
    };
  }

  const groups: Record<string, Group> = {};
  Object.entries(GROUPS).forEach(([key, s], order) => {
    groups[gid(key)] = {
      id: gid(key),
      name: s.name,
      notes: s.notes ?? '',
      when: s.when ?? [],
      itemIds: s.items.map(iid),
      groupIds: (s.groups ?? []).map(gid),
      order,
      updatedAt: SEED_TIME,
    };
  });

  return { questions, groups, items, trips: {} };
}
