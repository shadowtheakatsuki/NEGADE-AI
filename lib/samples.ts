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
    focus: 2,
    topic: ["Colour change", "የቀለም ለውጥ"],
    lesson: [
      "One hoodie changes colour. The total stays the same.",
      "የአንዱ ቀለም ተቀይሯል። ጠቅላላ ዋጋው አልተቀየረም።",
    ],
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
    focus: 3,
    topic: ["Partial cancellation", "ከፊል ስረዛ"],
    lesson: [
      "The cake and the delivery fee come off the order.",
      "ኬኩና የማድረሻ ዋጋው ከትዕዛዙ ተወግደዋል።",
    ],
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
    focus: 3,
    topic: ["Unclear quantity", "ግልጽ ያልሆነ ብዛት"],
    lesson: [
      "Four cables or four chargers? The total waits for your answer.",
      "አራት ገመዶች ወይስ አራት ቻርጀሮች? ድምሩ መልስዎን ይጠብቃል።",
    ],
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
    focus: 3,
    topic: ["Payment claim", "የክፍያ ማረጋገጫ"],
    lesson: [
      "The reported transfer still needs your verification.",
      "ደንበኛው ልኬያለሁ ያለው ክፍያ ማረጋገጫዎን ይጠብቃል።",
    ],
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
  {
    name: "Flower shop",
    am: "የአበባ ሱቅ",
    store: "Lily Flowers",
    customer: "Rahel",
    focus: 2,
    topic: ["More bouquets", "ተጨማሪ አበባ"],
    lesson: [
      "The customer doubles the quantity from two to four.",
      "የአበባው ብዛት ከሁለት ወደ አራት ተቀይሯል።",
    ],
    stock: [
      ["የአበባ እቅፍ", 500],
      ["የስጦታ ካርድ", 50],
    ],
    rows: [
      row("2 እቅፍ አበባ እፈልጋለሁ።", add("የአበባ እቅፍ", 2)),
      seller("አንዱ 500 ብር፣ ማድረሻ 100 ብር።", price("የአበባ እቅፍ", 500), fee(100)),
      row("አራት እቅፍ አድርጊልኝ።", {
        type: "UPDATE_QUANTITY",
        item: "የአበባ እቅፍ",
        qty: 4,
      }),
      row("ራሴ መጥቼ እወስዳለሁ።", pickup),
    ],
  },
  {
    name: "Bookshop",
    am: "የመጻሕፍት ሱቅ",
    store: "Arat Kilo Books",
    customer: "Yonas",
    focus: 3,
    topic: ["Order discount", "የዋጋ ቅናሽ"],
    lesson: [
      "The seller takes 100 ETB off the whole order.",
      "ሻጩ ከጠቅላላ ዋጋው 100 ብር ቀንሷል።",
    ],
    stock: [
      ["Notebook", 120],
      ["Pen", 20],
    ],
    rows: [
      row("5 notebooks and 5 pens please.", add("Notebook", 5), add("Pen", 5)),
      seller(
        "120 per notebook, 20 per pen.",
        price("Notebook", 120),
        price("Pen", 20),
      ),
      row("I’ll collect them today.", pickup),
      seller("100 birr off the whole order.", {
        type: "APPLY_DISCOUNT",
        amount: 10000,
      }),
    ],
  },
  {
    name: "Shoe shop",
    am: "የጫማ ሱቅ",
    store: "Merkato Shoes",
    customer: "Hirut",
    focus: 2,
    topic: ["Size swap", "የቁጥር ለውጥ"],
    lesson: [
      "Size 39 replaces 38. There’s still just one pair.",
      "ቁጥር 38 በ39 ተተክቷል። ትዕዛዙ አንድ ጥንድ ነው።",
    ],
    stock: [
      ["Sneakers · 38", 1800],
      ["Sneakers · 39", 1800],
    ],
    rows: [
      row("1 pair of sneakers, size 38.", add("Sneakers · 38", 1)),
      seller("1,800 ብር። ማድረሻ 150 ብር።", price("Sneakers · 38", 1800), fee(150)),
      row("Size 39 አድርገው።", {
        type: "CHANGE_VARIANT",
        item: "Sneakers · 38",
        variant: "Sneakers · 39",
      }),
      seller("OK, 1,700 birr for the pair.", price("Sneakers · 39", 1700)),
    ],
  },
  {
    name: "Lunch orders",
    am: "ምግብ ቤት",
    store: "Meskal Kitchen",
    customer: "Dawit",
    focus: 3,
    topic: ["Full cancellation", "ሙሉ ስረዛ"],
    lesson: [
      "The order is cancelled. Nothing is due.",
      "ትዕዛዙ ተሰርዟል። የሚከፈል ሂሳብ የለም።",
    ],
    stock: [
      ["Shiro", 180],
      ["Firfir", 210],
    ],
    rows: [
      row("Can I get 3 shiro for lunch?", add("Shiro", 3)),
      seller("180 birr each, delivery 60.", price("Shiro", 180), fee(60)),
      row("Actually just 2, please.", {
        type: "UPDATE_QUANTITY",
        item: "Shiro",
        qty: 2,
      }),
      row("Sorry, cancel the whole order.", { type: "CANCEL_ORDER" }),
    ],
  },
];
export function sampleIndex(id: string | null) {
  if (!id || !/^(0|[1-9]\d*)$/.test(id)) return undefined;
  const index = Number(id);
  return index < samples.length ? index : undefined;
}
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
