// Hand-curated sample comparisons for the Phase 1 mockup.
// Figures are illustrative placeholders, not verified specs.
//
// status: 'identical' | 'tuned' | 'unique'
// weight: share of the product's mechanical makeup (weights sum to 100)
// spendMore.amount: share of the price delta (amounts sum to the delta)

export const comparisons = {
  cars: {
    id: 'cars',
    label: 'Cars',
    noun: 'SUV',
    pricierIf: 'the cabin, screen and warranty are worth {delta} to you.',
    platform: 'Toyota TNGA-K',
    products: [
      {
        brand: 'Toyota',
        name: 'RAV4 Hybrid XLE',
        price: 35000,
        year: 2025,
        tagline: 'Compact hybrid crossover',
        specs: [
          ['Platform', 'TNGA-K'],
          ['Powertrain', '2.5L A25A-FXS hybrid'],
          ['Output', '219 hp combined'],
          ['Drive', 'AWD-e'],
        ],
      },
      {
        brand: 'Lexus',
        name: 'NX 350h',
        price: 46000,
        year: 2025,
        tagline: 'Compact luxury hybrid SUV',
        specs: [
          ['Platform', 'TNGA-K (GA-K)'],
          ['Powertrain', '2.5L A25A-FXS hybrid'],
          ['Output', '240 hp combined'],
          ['Drive', 'AWD-e'],
        ],
      },
    ],
    takeaway:
      'Under the skin these are the same Toyota hybrid SUV. Most of the extra $11,000 goes to a quieter cabin, nicer materials, a longer warranty and the Lexus badge.',
    components: [
      {
        name: 'Platform / Chassis',
        status: 'tuned',
        weight: 25,
        part: 'TNGA-K · 2,690 mm wheelbase',
        same: 'Same TNGA-K architecture, wheelbase, crash structure and core stampings.',
        different: 'NX adds more structural adhesive and laser screw welding for a stiffer body shell.',
      },
      {
        name: 'Engine / Hybrid system',
        status: 'tuned',
        weight: 20,
        part: 'A25A-FXS · 2,487 cc I4',
        same: 'Identical 2.5L Atkinson-cycle four-cylinder block, head and fuel system.',
        different: 'NX software calibration and rear motor output add about 21 hp combined.',
      },
      {
        name: 'Transmission / Battery',
        status: 'identical',
        weight: 15,
        part: 'eCVT P710 · Li-ion 259 V',
        same: 'Same planetary eCVT and hybrid battery pack, built on the same line.',
        different: 'None that a driver would notice.',
      },
      {
        name: 'Suspension / Steering',
        status: 'tuned',
        weight: 10,
        part: 'MacPherson F / double-wishbone R',
        same: 'Same suspension geometry, subframes and electric power steering rack.',
        different: 'NX gets softer bushings, retuned dampers and optional adaptive variable suspension.',
      },
      {
        name: 'Safety sensors',
        status: 'identical',
        weight: 10,
        part: 'Denso mmWave radar + mono camera',
        same: 'Same radar and camera hardware behind Toyota Safety Sense and Lexus Safety System+.',
        different: 'Feature names differ; the sensing hardware does not.',
      },
      {
        name: 'Interior / Build',
        status: 'unique',
        weight: 10,
        part: 'Acoustic laminated glass · NuLuxe trim',
        same: 'Seat frames and HVAC module share a supplier.',
        different: 'Acoustic front glass, extra sound deadening, stitched upholstery and real aluminum trim.',
      },
      {
        name: 'Controls / UI',
        status: 'unique',
        weight: 5,
        part: '14" Lexus Interface vs 10.5" Toyota Audio Multimedia',
        same: 'Same underlying head-unit platform and connected-services backend.',
        different: 'Larger touchscreen, Lexus-specific software, heads-up display and touch-sensing wheel controls.',
      },
      {
        name: 'Warranty / Ownership',
        status: 'unique',
        weight: 5,
        part: '4 yr/50k basic · 6 yr/70k powertrain',
        same: 'Hybrid battery coverage is the same on both.',
        different: 'Lexus adds a year of basic coverage, a longer powertrain warranty and loaner cars at service.',
      },
    ],
    spendMore: [
      { item: 'Lexus badge and dealer experience', amount: 3500, note: 'Brand premium with no hardware behind it.' },
      { item: 'Quieter, nicer cabin', amount: 3100, note: 'Acoustic glass, sound deadening, upholstery and trim.' },
      { item: 'Bigger screen and HUD', amount: 1800, note: '14" display, heads-up display, upgraded audio.' },
      { item: 'Ride and power tuning', amount: 1400, note: 'Softer ride, stiffer body, +21 hp.' },
      { item: 'Longer warranty', amount: 1200, note: '+1 year basic, +1 year powertrain, service loaners.' },
    ],
    saveMoney: [
      'The same 2.5L hybrid engine, eCVT and battery pack',
      'The same TNGA-K chassis and crash structure',
      'The same safety radar and camera hardware',
      'Real-world fuel economy within about 2 mpg',
      'Cheaper parts and insurance from a higher-volume model',
    ],
  },

  airFryers: {
    id: 'airFryers',
    label: 'Air Fryers',
    noun: 'air fryer',
    pricierIf: 'Wi-Fi, the steel finish and a second year of warranty are worth {delta} to you.',
    platform: 'Ningbo-AF-5L',
    products: [
      {
        brand: 'Kestrel',
        name: 'Crisp 5.8 qt',
        price: 89,
        year: 2025,
        tagline: 'Basket air fryer, 1,700 W',
        specs: [
          ['ODM base', 'Ningbo-AF-5L'],
          ['Heater', '1,700 W coil'],
          ['Capacity', '5.8 qt'],
          ['FCC ID', '2AX9K-AF5L'],
        ],
      },
      {
        brand: 'Halden',
        name: 'Pro Air 5.8',
        price: 149,
        year: 2025,
        tagline: 'Smart basket air fryer, 1,700 W',
        specs: [
          ['ODM base', 'Ningbo-AF-5L'],
          ['Heater', '1,700 W coil'],
          ['Capacity', '5.8 qt'],
          ['FCC ID', '2AX9K-AF5L-W'],
        ],
      },
    ],
    takeaway:
      'Both come off the same factory line. The extra $60 buys a Wi-Fi board, a nicer finish and a longer warranty; the heating and airflow are identical.',
    components: [
      {
        name: 'Housing / Chassis',
        status: 'identical',
        weight: 20,
        part: 'Mold AF5L-H02 · PP + PC',
        same: 'Same injection-molded shell, vent pattern and internal brackets.',
        different: 'None structurally.',
      },
      {
        name: 'Heating element',
        status: 'identical',
        weight: 20,
        part: 'HE-1700-AF5 · 1,700 W',
        same: 'Same coil element, wattage and reflector plate.',
        different: 'None.',
      },
      {
        name: 'Fan / Motor',
        status: 'identical',
        weight: 15,
        part: 'BLDC-58 · 2,600 rpm',
        same: 'Same brushless motor, fan blade and airflow duct.',
        different: 'None.',
      },
      {
        name: 'Basket / Coating',
        status: 'identical',
        weight: 15,
        part: 'AF5L-B58 · PTFE-free ceramic',
        same: 'Same basket stamping, crisper plate and ceramic coating.',
        different: 'Handle color only.',
      },
      {
        name: 'Thermostat / Sensor',
        status: 'identical',
        weight: 12,
        part: 'NTC-100K · ±3 °C',
        same: 'Same temperature probe and thermal fuse.',
        different: 'None.',
      },
      {
        name: 'Controls / UI',
        status: 'tuned',
        weight: 10,
        part: 'MCU AF5L-C1 · capacitive panel',
        same: 'Same control board and touch panel layout.',
        different: 'Halden adds a Wi-Fi module, app pairing and four more preset programs.',
      },
      {
        name: 'Finish / Branding',
        status: 'unique',
        weight: 4,
        part: 'Matte black vs brushed steel wrap',
        same: 'Same shell underneath.',
        different: 'Halden uses a brushed stainless wrap and a recessed window.',
      },
      {
        name: 'Warranty',
        status: 'unique',
        weight: 4,
        part: '1 yr vs 2 yr limited',
        same: 'Same factory QA line and failure rate.',
        different: 'Halden covers one extra year.',
      },
    ],
    spendMore: [
      { item: 'Halden badge and retail placement', amount: 35, note: 'Brand premium with no hardware behind it.' },
      { item: 'Brushed steel finish', amount: 10, note: 'Cosmetic wrap over the same shell.' },
      { item: 'Wi-Fi and app presets', amount: 8, note: 'A $3 module plus app support.' },
      { item: 'Longer warranty', amount: 7, note: '2 years instead of 1.' },
    ],
    saveMoney: [
      'The same 1,700 W heating element and fan',
      'The same basket, crisper plate and coating',
      'The same temperature sensor and safety fuse',
      'Identical cooking results in side-by-side tests',
    ],
  },

  kitchenTools: {
    id: 'kitchenTools',
    label: 'Kitchen Tools',
    noun: 'mandoline',
    pricierIf: 'the 3-year warranty, separate chute and fry setting are worth {delta} to you, and you can still buy it (Dash lists it as sold out).',
    platform: 'upright mandoline, maker not identified',
    unverified: true,
    products: [
      {
        brand: 'Pampered Chef',
        name: 'Rapid-Prep Mandoline',
        price: 79,
        tagline: 'Upright mandoline, item 100351',
        source: 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351',
        specs: [
          ['Thickness', '1–8 mm, 8 settings'],
          ['Size', '13 × 5 × 5¼ in'],
          ['Warranty', '3 years'],
          ['Made in', 'China'],
        ],
      },
      {
        brand: 'Dash',
        name: 'Safe Slice Mandoline',
        price: 49.99,
        tagline: 'Collapsible mandoline (listed sold out)',
        source: 'https://bydash.com/products/safe-slice-mandoline',
        specs: [
          ['Thickness', '1–8 mm, "30+ combos"'],
          ['Size', '14 × 4.7 × 11 in'],
          ['Warranty', '1 yr, 2 with registration'],
          ['Made in', 'Not stated'],
        ],
      },
    ],
    takeaway:
      'On paper these look alike: same thickness range, a pusher that keeps hands off the blade, a catch container, and both fold away. No source we found shows they come from the same factory, so this pair is a lead to check, not a verdict.',
    components: [
      {
        name: 'Blade assembly',
        status: 'unverified',
        weight: 25,
        part: 'Stainless-steel blade (both)',
        same: 'Both makers describe a stainless-steel blade that food is pushed onto.',
        different: 'No part number, teardown or filing found that shows whether the blade is the same part.',
        sources: [['Pampered Chef', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'], ['Dash', 'https://bydash.com/products/safe-slice-mandoline']],
      },
      {
        name: 'Thickness control',
        status: 'unverified',
        weight: 15,
        part: '1–8 mm dial (both)',
        same: 'Both list a 1–8 mm thickness range set with a dial.',
        different: 'Pampered Chef lists 8 settings. Dash says "30+ slicing combos" and in one image "40 levels", so its steps differ or its page is inconsistent.',
        sources: [['Pampered Chef', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'], ['Dash', 'https://bydash.com/products/safe-slice-mandoline']],
      },
      {
        name: 'Cut styles',
        status: 'unverified',
        weight: 15,
        part: 'Slice · julienne · fries / dice',
        same: 'Both slice and julienne.',
        different: 'Pampered Chef lists fries and dicing via a cutting-style dial; Dash lists dice, julienne and matchsticks.',
        sources: [['Pampered Chef', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'], ['Ready Set Feast (how-to)', 'https://readysetfeast.com/how-to-use-pampered-chef-mandolin/'], ['Dash', 'https://bydash.com/products/safe-slice-mandoline']],
      },
      {
        name: 'Pusher / Chute',
        status: 'unverified',
        weight: 15,
        part: 'Food pusher + chute',
        same: 'Both feed food with a pusher so hands stay away from the blade.',
        different: 'Pampered Chef also lists a separate food chute and a plunger; Dash names only an "ingredient pusher".',
        sources: [['Pampered Chef', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'], ['Ready Set Feast (how-to)', 'https://readysetfeast.com/how-to-use-pampered-chef-mandolin/'], ['Dash', 'https://bydash.com/products/safe-slice-mandoline']],
      },
      {
        name: 'Catch container',
        status: 'unverified',
        weight: 10,
        part: 'Food catch tray / container',
        same: 'Both include a container that catches sliced food.',
        different: 'Not enough detail to compare size or fit.',
        sources: [['Pampered Chef', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'], ['Dash', 'https://bydash.com/products/safe-slice-mandoline']],
      },
      {
        name: 'Frame / Folding',
        status: 'unverified',
        weight: 10,
        part: '13 × 5 × 5¼ in vs 14 × 4.7 × 11 in',
        same: 'Both fold or collapse for storage, and both are top-rack dishwasher safe.',
        different: 'Listed dimensions differ, which may mean different housings or that one is measured folded.',
        sources: [['Pampered Chef', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'], ['Dash', 'https://bydash.com/products/safe-slice-mandoline']],
      },
      {
        name: 'Warranty',
        status: 'unique',
        weight: 10,
        part: '3 yr vs 1 yr (2 with registration)',
        same: 'Both are covered for home use.',
        different: 'Pampered Chef: three years, noncommercial use. Dash: one year, two with registration.',
        sources: [['Pampered Chef', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'], ['Dash', 'https://bydash.com/products/safe-slice-mandoline']],
      },
    ],
    spendMore: [
      { item: 'Longer warranty', amount: null, note: '3 years vs 1 year (2 with registration).' },
      { item: 'Separate chute and plunger', amount: null, note: 'Listed by Pampered Chef; Dash lists only a pusher.' },
      { item: 'Fry setting', amount: null, note: 'Pampered Chef lists fries; Dash lists dice and matchsticks instead.' },
    ],
    saveMoney: [
      'The same 1–8 mm thickness range, per both makers',
      'A pusher that keeps hands away from the blade',
      'A catch container and a cleaning brush',
      'Folds away and goes in the dishwasher (top rack)',
    ],
  },
}

export const STATUS = {
  identical: { label: 'Identical Part', dot: 'bg-same', pill: 'bg-same-bg text-same', bar: 'bg-same' },
  tuned: { label: 'Shared Base / Tuned', dot: 'bg-tuned', pill: 'bg-tuned-bg text-tuned', bar: 'bg-tuned' },
  unique: { label: 'Unique Engineering', dot: 'bg-unique', pill: 'bg-unique-bg text-unique', bar: 'bg-unique' },
  unverified: { label: 'Looks alike, unverified', dot: 'bg-muted', pill: 'bg-line/60 text-muted', bar: 'bg-muted/45' },
}

// Metrics a buyer can reduce a comparison to. `better` says which direction wins.
// Each candidate scores 0-10 per metric; `value` is the human-readable figure.
export const metrics = {
  cars: [
    { id: 'price', label: 'Price', better: 'low' },
    { id: 'efficiency', label: 'Fuel economy', better: 'high' },
    { id: 'comfort', label: 'Cabin comfort', better: 'high' },
    { id: 'tech', label: 'Infotainment', better: 'high' },
    { id: 'warranty', label: 'Warranty', better: 'high' },
    { id: 'power', label: 'Power', better: 'high' },
  ],
  airFryers: [
    { id: 'price', label: 'Price', better: 'low' },
    { id: 'cooking', label: 'Cooking results', better: 'high' },
    { id: 'smart', label: 'Smart features', better: 'high' },
    { id: 'warranty', label: 'Warranty', better: 'high' },
    { id: 'finish', label: 'Finish', better: 'high' },
    { id: 'noise', label: 'Quiet fan', better: 'high' },
  ],
  kitchenTools: [
    { id: 'price', label: 'Price', better: 'low' },
    { id: 'thickness', label: 'Thickness range', better: 'high' },
    { id: 'cuts', label: 'Cut styles', better: 'high' },
    { id: 'safety', label: 'Hand safety', better: 'high' },
    { id: 'warranty', label: 'Warranty', better: 'high' },
    { id: 'storage', label: 'Storage size', better: 'high' },
  ],
}

// Every mechanical twin in the family, for look-up and ranking.
// `dna` is the overlap with the family's base model.
export const families = {
  cars: [
    {
      brand: 'Toyota', name: 'RAV4 Hybrid XLE', price: 35000, dna: 100, base: true,
      scores: {
        price: [10, '$35,000'], efficiency: [9, '39 mpg'], comfort: [6, 'Standard glass'],
        tech: [6, '10.5" screen'], warranty: [5, '3 yr / 36k'], power: [6, '219 hp'],
      },
    },
    {
      brand: 'Toyota', name: 'RAV4 Hybrid Limited', price: 41000, dna: 96,
      scores: {
        price: [7, '$41,000'], efficiency: [8, '38 mpg'], comfort: [7, 'Leather, heated rear'],
        tech: [7, '10.5" + JBL'], warranty: [5, '3 yr / 36k'], power: [6, '219 hp'],
      },
    },
    {
      brand: 'Lexus', name: 'NX 350h', price: 46000, dna: 80,
      scores: {
        price: [4, '$46,000'], efficiency: [8, '37 mpg'], comfort: [9, 'Acoustic glass'],
        tech: [9, '14" + HUD'], warranty: [8, '4 yr / 50k'], power: [7, '240 hp'],
      },
    },
  ],
  airFryers: [
    {
      brand: 'Corvo', name: 'Basic 5.8', price: 69, dna: 95,
      scores: {
        price: [10, '$69'], cooking: [9, '1,700 W'], smart: [2, 'Dial, 4 presets'],
        warranty: [4, '1 yr'], finish: [4, 'Gloss plastic'], noise: [7, '52 dB'],
      },
    },
    {
      brand: 'Kestrel', name: 'Crisp 5.8 qt', price: 89, dna: 100, base: true,
      scores: {
        price: [8, '$89'], cooking: [9, '1,700 W'], smart: [5, 'Touch, 8 presets'],
        warranty: [4, '1 yr'], finish: [6, 'Matte black'], noise: [8, '50 dB'],
      },
    },
    {
      brand: 'Halden', name: 'Pro Air 5.8', price: 149, dna: 92,
      scores: {
        price: [4, '$149'], cooking: [9, '1,700 W'], smart: [9, 'Wi-Fi, 12 presets'],
        warranty: [7, '2 yr'], finish: [9, 'Brushed steel'], noise: [8, '50 dB'],
      },
    },
  ],
}

// Rank-based weights: the top metric counts most, switched-off metrics count zero.
// Kitchen tools: values come from each maker's product page; scores are our ranking of those values.
families.kitchenTools = [
  {
    brand: 'Pampered Chef', name: 'Rapid-Prep Mandoline', price: 79, dna: null, base: true,
    scores: {
      price: [5, '$79'], thickness: [8, '1–8 mm, 8 steps'], cuts: [7, 'Slice, julienne, fries'],
      safety: [9, 'Pusher, chute, plunger'], warranty: [9, '3 years'], storage: [8, '13 × 5 × 5¼ in'],
    },
  },
  {
    brand: 'Dash', name: 'Safe Slice Mandoline', price: 49.99, dna: null,
    scores: {
      price: [8, '$49.99'], thickness: [8, '1–8 mm, 30+ combos'], cuts: [8, 'Slice, dice, julienne, matchstick'],
      safety: [8, 'Ingredient pusher'], warranty: [5, '1 yr (2 registered)'], storage: [6, '14 × 4.7 × 11 in'],
    },
  },
]

export function weightsFor(priorities) {
  const on = priorities.filter((p) => p.on)
  return Object.fromEntries(priorities.map((p) => [p.id, p.on ? on.length - on.indexOf(p) : 0]))
}

export function scoreOf(candidate, weights) {
  let sum = 0
  let total = 0
  for (const [id, w] of Object.entries(weights)) {
    sum += w * candidate.scores[id][0]
    total += w
  }
  return total ? sum / total : 0
}
