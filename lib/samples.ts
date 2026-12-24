import { Action, Order, Step, now, uid } from "./engine";
const add = (item: string, qty: number): Action => ({
  type: "ADD_ITEM",
  item,
  qty,
});
const price = (item: string, birr: number): Action => ({
  type: "SET_UNIT_PRICE",
  item,
  amount: birr * 100,
});
const fee = (birr: number): Action => ({
  type: "SET_DELIVERY",
  amount: birr * 100,
});
const claim = (birr: number): Action => ({
  type: "REPORT_PAYMENT",
  amount: birr * 100,
});
const pickup: Action = { type: "SET_PICKUP" };
const row = (text: string, ...actions: Action[]) => ({
  text,
  actions,
  role: "Customer" as Step["role"],
});
const seller = (text: string, ...actions: Action[]) => ({
  ...row(text, ...actions),
  role: "Seller" as Step["role"],
});
const black = "Black hoodie",
  white = "White hoodie";
export const samples = [
  {
    name: "Clothing store",
    am: "የልብስ ሱቅ",
    store: "Bole Threads",
    customer: "Selam",
    stock: [
      [black, 1200],
      [white, 1200],
      ["Red hoodie", 1200],
    ],
    rows: [
      row("I need 3 black hoodies.", add(black, 3)),
      seller("1,200 birr each.", price(black, 1200)),
      row("Actually make one of them white.", {
        type: "CHANGE_VARIANT",
        item: black,
        qty: 1,
        variant: white,
      }),
      row("I’ll pick them up myself.", pickup),
      row("1000 ብር ልኬያለሁ", claim(1000)),
    ],
  },
  {
    name: "Bakery",
    am: "ዳቦ ቤት",
    store: "Mimi Bakes",
    customer: "Hana",
    stock: [
      ["Cupcake", 85],
      ["Honey cake", 900],
    ],
    rows: [
      row(
        "6 cupcakes እና 1 honey cake",
        add("Cupcake", 6),
        add("Honey cake", 1),
      ),
      seller(
        "90 each, cake 900. Delivery 150 birr.",
        price("Cupcake", 90),
        price("Honey cake", 900),
        fee(150),
      ),
      seller("Actually 85 per cupcake today.", price("Cupcake", 85)),
      row(
        "ኬኩን ሰርዝልኝ። ራሴ እወስዳለሁ",
        { type: "REMOVE_ITEM", item: "Honey cake" },
        pickup,
      ),
      row("Make it a dozen please.", {
        type: "UPDATE_QUANTITY",
        item: "Cupcake",
        qty: 12,
      }),
    ],
  },
  {
    name: "Electronics shop",
    am: "ኤሌክትሮኒክስ",
    store: "Piazza Tech",
    customer: "Abel",
    stock: [
      ["USB-C cable", 350],
      ["Charger", 1500],
    ],
    rows: [
      row(
        "2 USB-C cables and 1 charger",
        add("USB-C cable", 2),
        add("Charger", 1),
      ),
      seller(
        "400 per cable, charger 1500. Delivery 200.",
        price("USB-C cable", 400),
        price("Charger", 1500),
        fee(200),
      ),
      seller(
        "OK, 350 per cable. Free delivery.",
        price("USB-C cable", 350),
        fee(0),
      ),
      row("Make it four.", {
        type: "REQUEST_CLARIFICATION",
        qty: 4,
        note: "Which item should have a quantity of four?",
      }),
    ],
  },
  {
    name: "Coffee merchant",
    am: "ቡና ነጋዴ",
    store: "Buna Roasters",
    customer: "Dawit",
    stock: [
      ["ይርጋጨፌ 1kg", 1400],
      ["ሲዳማ 1kg", 1200],
    ],
    rows: [
      row(
        "2 ኪሎ ይርጋጨፌ እና 1 ኪሎ ሲዳማ እፈልጋለሁ",
        add("ይርጋጨፌ 1kg", 2),
        add("ሲዳማ 1kg", 1),
      ),
      seller(
        "ይርጋጨፌ 1500፣ ሲዳማ 1200። ማድረሻ 100 ብር",
        price("ይርጋጨፌ 1kg", 1500),
        price("ሲዳማ 1kg", 1200),
        fee(100),
      ),
      seller("ይርጋጨፌ 1400 ይሁን። ማድረሻ 50 ብር", price("ይርጋጨፌ 1kg", 1400), fee(50)),
      row("2000 birr likewalehu", claim(2000)),
    ],
  },
];
export function demo(i: number): Order {
  const s = samples[i];
  return {
    id: "NG-" + (1048 + i),
    customer: s.customer,
    date: new Date().toISOString(),
    sample: i,
    steps: s.rows.map((r, j) => ({
      ...r,
      id: "m" + j,
      time: "10:0" + (j + 2),
      origin: "sample",
    })),
  };
}
export function blank(): Order {
  return {
    id: "NG-" + uid().slice(0, 6).toUpperCase(),
    customer: "",
    date: new Date().toISOString(),
    steps: [],
  };
}
export function manual(text: string, ...actions: Action[]): Step {
  return {
    id: uid(),
    text,
    origin: "manual",
    time: now(),
    role: "Merchant",
    actions,
  };
}
export function local(text: string, names: string[]): Action[] {
  const t = text.trim().toLowerCase(),
    red = names.find((l) => /red/i.test(l));
  if (/cancel the red|ቀዩን ሰርዝ/.test(t) && red)
    return [{ type: "REMOVE_ITEM", item: red }];
  if (/remove delivery|pick.?up|እወስዳለሁ/.test(t)) return [pickup];
  if (/cancel (the )?(whole )?order/.test(t)) return [{ type: "CANCEL_ORDER" }];
  if (/everything to blue|ሁሉንም ሰማያዊ/.test(t))
    return names.map((item) => ({
      type: "CHANGE_VARIANT",
      item,
      variant: "Blue " + item.replace(/^(red|black|white|blue) /i, ""),
    }));
  if (/አንዱን ቀይ/.test(t) && names.length)
    return [
      {
        type: "CHANGE_VARIANT",
        item: names[0],
        variant: "Red " + names[0].replace(/^(red|black|white|blue) /i, ""),
        qty: 1,
      },
    ];
  const q = t
    .replace(/^ሁለት አድርገው።?$/, "make it two")
    .match(/(?:make (?:it|that)|change to) (\d+|four|two)/);
  if (q)
    return [
      {
        type: "UPDATE_QUANTITY",
        qty: q[1] === "four" ? 4 : q[1] === "two" ? 2 : +q[1],
        item: names.length === 1 ? names[0] : undefined,
      },
    ];
  return [
    {
      type: "REQUEST_CLARIFICATION",
      note: "No matching local rule. Try a suggestion or use Gemini.",
    },
  ];
}
