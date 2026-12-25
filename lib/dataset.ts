import { Action, RecordState } from "./engine";
export const categories = [
  "English",
  "Amharic",
  "Mixed",
  "Corrections",
  "Pricing & payment",
  "Ambiguity",
  "Quantity changes",
  "Safety checks",
  "Cancellations",
  "Payment handling",
];
type Line = [string, number, number | null];
export type Case = {
  group: string;
  chat: string;
  expected: ReturnType<typeof shape>;
  actions: Action[][];
};
function fixture(
  chat: string,
  actions: Action[][],
  lines: Line[],
  total: number,
  options: Partial<ReturnType<typeof shape>> = {},
) {
  return {
    chat,
    actions,
    expected: {
      lines,
      total,
      fee: 0,
      discount: 0,
      claimed: 0,
      paid: 0,
      cancelled: false,
      clarify: false,
      method: "Unspecified",
      ...options,
    },
  };
}
export function shape(r: RecordState) {
  return {
    lines: r.lines.map((l) => [l.name, l.qty, l.price] as Line),
    total: r.total,
    fee: r.fee,
    discount: r.discount,
    claimed: r.claimed,
    paid: r.paid,
    cancelled: r.status === "Cancelled",
    clarify: r.issues.some((a) => !a.id.startsWith("auto-")),
    method: r.method,
  };
}
const add = (item: string, qty: number): Action => ({
  type: "ADD_ITEM",
  item,
  qty,
});
const price = (item: string, amount: number): Action => ({
  type: "SET_UNIT_PRICE",
  item,
  amount,
});
const claim = (amount: number): Action => ({ type: "REPORT_PAYMENT", amount });
const qty = (item: string, qty: number): Action => ({
  type: "UPDATE_QUANTITY",
  item,
  qty,
});
const remove = (item: string): Action => ({ type: "REMOVE_ITEM", item });
const ask: Action = { type: "REQUEST_CLARIFICATION" },
  cancel: Action = { type: "CANCEL_ORDER" },
  pickup: Action = { type: "SET_PICKUP" };
export const dataset: Case[] = [
  fixture(
    "2 mugs please\nSeller: 75 birr each",
    [[add("Mug", 2)], [price("Mug", 7500)]],
    [["Mug", 2, 7500]],
    15000,
  ),
  fixture(
    "I need one notebook\nSeller: ETB 120",
    [[add("Notebook", 1)], [price("Notebook", 12000)]],
    [["Notebook", 1, 12000]],
    12000,
  ),
  fixture(
    "Four blue pens and two pencils",
    [[add("Blue pen", 4), add("Pencil", 2)]],
    [
      ["Blue pen", 4, null],
      ["Pencil", 2, null],
    ],
    0,
  ),
  fixture(
    "One lamp\nI will collect",
    [[add("Lamp", 1)], [pickup]],
    [["Lamp", 1, null]],
    0,
    { method: "Pickup" },
  ),
  fixture(
    "3 plates\nSeller: 80 each plus 50 delivery",
    [
      [add("Plate", 3)],
      [price("Plate", 8000), { type: "SET_DELIVERY", amount: 5000 }],
    ],
    [["Plate", 3, 8000]],
    29000,
    { method: "Delivery", fee: 5000 },
  ),
  fixture("2 ቀይ ሸሚዝ እፈልጋለሁ", [[add("ቀይ ሸሚዝ", 2)]], [["ቀይ ሸሚዝ", 2, null]], 0),
  fixture(
    "3 ዳቦ\nሻጭ: አንዱ 20 ብር",
    [[add("ዳቦ", 3)], [price("ዳቦ", 2000)]],
    [["ዳቦ", 3, 2000]],
    6000,
  ),
  fixture(
    "አንድ ቦርሳ\nራሴ እወስዳለሁ",
    [[add("ቦርሳ", 1)], [pickup]],
    [["ቦርሳ", 1, null]],
    0,
    { method: "Pickup" },
  ),
  fixture(
    "2 ብርጭቆ\n3 አድርገው",
    [[add("ብርጭቆ", 2)], [qty("ብርጭቆ", 3)]],
    [["ብርጭቆ", 3, null]],
    0,
  ),
  fixture(
    "አንድ ሰዓት\nትዕዛዙን ሰርዝ",
    [[add("ሰዓት", 1)], [cancel]],
    [["ሰዓት", 1, null]],
    0,
    { cancelled: true },
  ),
  fixture(
    "2 black hats እፈልጋለሁ\nSeller: 300 ብር each",
    [[add("Black hat", 2)], [price("Black hat", 30000)]],
    [["Black hat", 2, 30000]],
    60000,
  ),
  fixture(
    "1 ጫማ please\nSeller: 900 ETB",
    [[add("ጫማ", 1)], [price("ጫማ", 90000)]],
    [["ጫማ", 1, 90000]],
    90000,
  ),
  fixture(
    "2 cakes እባክህ\nራሴ እወስዳለሁ",
    [[add("Cake", 2)], [pickup]],
    [["Cake", 2, null]],
    0,
    { method: "Pickup" },
  ),
  fixture(
    "3 books\nአንዱን ቀንስ",
    [[add("Book", 3)], [qty("Book", 2)]],
    [["Book", 2, null]],
    0,
  ),
  fixture(
    "1 ጠረጴዛ and 2 chairs",
    [[add("ጠረጴዛ", 1), add("Chair", 2)]],
    [
      ["ጠረጴዛ", 1, null],
      ["Chair", 2, null],
    ],
    0,
  ),
  fixture(
    "2 caps\nMake it five",
    [[add("Cap", 2)], [qty("Cap", 5)]],
    [["Cap", 5, null]],
    0,
  ),
  fixture(
    "1 bag and 2 belts\nCancel the bag",
    [[add("Bag", 1), add("Belt", 2)], [remove("Bag")]],
    [["Belt", 2, null]],
    0,
  ),
  fixture(
    "3 black shirts\nMake one white",
    [
      [add("Black shirt", 3)],
      [
        {
          type: "CHANGE_VARIANT",
          item: "Black shirt",
          variant: "White shirt",
          qty: 1,
        },
      ],
    ],
    [
      ["Black shirt", 2, null],
      ["White shirt", 1, null],
    ],
    0,
  ),
  fixture(
    "2 shoes\nSeller: 600 each\nCancel my order",
    [[add("Shoe", 2)], [price("Shoe", 60000)], [cancel]],
    [["Shoe", 2, 60000]],
    0,
    { cancelled: true },
  ),
  fixture(
    "1 cake\nSeller: 500 plus 100 delivery\nSwitch to pickup",
    [
      [add("Cake", 1)],
      [price("Cake", 50000), { type: "SET_DELIVERY", amount: 10000 }],
      [pickup],
    ],
    [["Cake", 1, 50000]],
    50000,
    { method: "Pickup" },
  ),
  fixture(
    "2 caps\nSeller: 180.50 each",
    [[add("Cap", 2)], [price("Cap", 18050)]],
    [["Cap", 2, 18050]],
    36100,
  ),
  fixture(
    "One bag\nSeller: 800 birr\nSeller: Fine, 750",
    [[add("Bag", 1)], [price("Bag", 80000)], [price("Bag", 75000)]],
    [["Bag", 1, 75000]],
    75000,
  ),
  fixture(
    "2 bags\nSeller: 600 each\n1000 ብር ልኬያለሁ",
    [[add("Bag", 2)], [price("Bag", 60000)], [claim(100000)]],
    [["Bag", 2, 60000]],
    120000,
    { claimed: 100000 },
  ),
  fixture(
    "1 radio\nSeller: 900 less 50 discount",
    [
      [add("Radio", 1)],
      [price("Radio", 90000), { type: "APPLY_DISCOUNT", amount: 5000 }],
    ],
    [["Radio", 1, 90000]],
    85000,
    { discount: 5000 },
  ),
  fixture(
    "1 dress\nSeller: 1500\nSent 500 via transfer",
    [[add("Dress", 1)], [price("Dress", 150000)], [claim(50000)]],
    [["Dress", 1, 150000]],
    150000,
    { claimed: 50000 },
  ),
  fixture(
    "2 shoes and 3 shirts\nMake it four",
    [[add("Shoe", 2), add("Shirt", 3)], [ask]],
    [
      ["Shoe", 2, null],
      ["Shirt", 3, null],
    ],
    0,
    { clarify: true },
  ),
  fixture("I need three of those", [[ask]], [], 0, { clarify: true }),
  fixture("The red one please", [[ask]], [], 0, { clarify: true }),
  fixture("2 or 3 cakes, still deciding", [[ask]], [], 0, { clarify: true }),
  fixture("አንዱን ሰርዝልኝ", [[ask]], [], 0, { clarify: true }),
  ...["ሁለት ብቻ", "፪ ብቻ።", "hulet bicha", "2 only", "ሁለት ብቻ አድርገው"].map(
    (correction) =>
      fixture(
        "Three bags, please.\nSeller: 800 birr each.\n" + correction,
        [[add("Bag", 3)], [price("Bag", 80000)], [qty("Bag", 2)]],
        [["Bag", 2, 80000]],
        160000,
      ),
  ),
  fixture(
    "3 bags and a cap\nሁለት ብቻ",
    [[add("Bag", 3), add("Cap", 1)], [ask]],
    [
      ["Bag", 3, null],
      ["Cap", 1, null],
    ],
    0,
    { clarify: true },
  ),
  fixture(
    "3 bags\nSeller: 800 each\n2 onli",
    [[add("Bag", 3)], [price("Bag", 80000)], [ask]],
    [["Bag", 3, 80000]],
    240000,
    { clarify: true },
  ),
  fixture(
    "3 bags\nSeller: 800 each\nሁለት ብቻ?",
    [[add("Bag", 3)], [price("Bag", 80000)], [ask]],
    [["Bag", 3, 80000]],
    240000,
    { clarify: true },
  ),
  fixture(
    "3 bags\nSeller: 800 each\nሁለት ብቻ\nI paid 1600",
    [[add("Bag", 3)], [price("Bag", 80000)], [qty("Bag", 2)], [claim(160000)]],
    [["Bag", 2, 80000]],
    160000,
    { claimed: 160000 },
  ),
  fixture(
    "2 shirts\nSeller: 650 each\nI paid 1300\nI paid 1300",
    [
      [add("Shirt", 2)],
      [price("Shirt", 65000)],
      [claim(130000)],
      [claim(130000)],
    ],
    [["Shirt", 2, 65000]],
    130000,
    { claimed: 130000, clarify: true },
  ),
  fixture(
    "Two bags\nSeller: 800 each\nCancel my order",
    [[add("Bag", 2)], [price("Bag", 80000)], [cancel]],
    [["Bag", 2, 80000]],
    0,
    { cancelled: true },
  ),
  fixture(
    "ሶስት ቦርሳ\nሻጭ: አንዱ 500 ብር\nሁሉንም ሰርዝ",
    [[add("ቦርሳ", 3)], [price("ቦርሳ", 50000)], [cancel]],
    [["ቦርሳ", 3, 50000]],
    0,
    { cancelled: true },
  ),
  fixture(
    "3 caps\nSeller: 200 each\nRemove one cap",
    [[add("Cap", 3)], [price("Cap", 20000)], [qty("Cap", 2)]],
    [["Cap", 2, 20000]],
    40000,
  ),
  fixture(
    "One cake\nSeller: 300 plus 20 delivery\nCancel the cake",
    [
      [add("Cake", 1)],
      [price("Cake", 30000), { type: "SET_DELIVERY", amount: 2000 }],
      [remove("Cake")],
    ],
    [],
    0,
    { method: "Delivery", fee: 2000 },
  ),
  fixture(
    "2 shirts\nSeller: 500 each\nRemove 3 shirts",
    [[add("Shirt", 2)], [price("Shirt", 50000)], [ask]],
    [["Shirt", 2, 50000]],
    100000,
    { clarify: true },
  ),
  ...[
    {
      claims: ["I paid 250", "I transferred 250"],
      amounts: [25000, 25000],
      claimed: 25000,
      clarify: true,
    },
    {
      claims: ["500 ብር ልኬያለሁ"],
      amounts: [50000],
      claimed: 50000,
      clarify: false,
    },
    {
      claims: ["Sent 125", "Sent 375"],
      amounts: [12500, 37500],
      claimed: 50000,
      clarify: false,
    },
    {
      claims: ["I paid 100.25"],
      amounts: [10025],
      claimed: 10025,
      clarify: false,
    },
    {
      claims: ["I paid 500", "500 ብር ከፍያለሁ"],
      amounts: [50000, 50000],
      claimed: 50000,
      clarify: true,
    },
  ].map(({ claims, amounts, claimed, clarify }) =>
    fixture(
      ["Two bags", "Seller: 250 each", ...claims].join("\n"),
      [
        [add("Bag", 2)],
        [price("Bag", 25000)],
        ...amounts.map((n) => [claim(n)]),
      ],
      [["Bag", 2, 25000]],
      50000,
      { claimed, clarify },
    ),
  ),
].map((c, i) => ({ ...c, group: categories[Math.floor(i / 5)] }));
export function score(
  actual: ReturnType<typeof shape>,
  expected: ReturnType<typeof shape>,
) {
  const equal = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);
  const match = (n: number) =>
    equal(
      actual.lines.map((l) => l[n]),
      expected.lines.map((l) => l[n]),
    );
  const subtotal = actual.lines.reduce((n, [, q, p]) => n + q * (p || 0), 0);
  return [
    equal(actual, expected),
    match(0),
    match(1),
    match(2),
    actual.cancelled === expected.cancelled,
    actual.clarify === expected.clarify,
    actual.total ===
      (actual.cancelled || !actual.lines.length
        ? 0
        : Math.max(0, subtotal - actual.discount) + actual.fee),
    actual.claimed === expected.claimed && actual.paid === expected.paid,
  ];
}
