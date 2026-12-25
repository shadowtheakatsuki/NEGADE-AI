import {
  type Action,
  type Line,
  type Step,
  minor,
  norm,
  replay,
} from "./engine";

const numbers = new Map<string, number>();
for (const words of [
  "one two three four five six seven eight nine ten eleven twelve",
  "አንድ ሁለት ሦስት አራት አምስት ስድስት ሰባት ስምንት ዘጠኝ አስር",
  "፩ ፪ ፫ ፬ ፭ ፮ ፯ ፰ ፱ ፲",
])
  words.split(" ").forEach((word, i) => numbers.set(word, i + 1));
const romanQty = new Map([
  ["andd", 1],
  ["hulet", 2],
  ["hulete", 2],
  ["sost", 3],
  ["arat", 4],
  ["amist", 5],
  ["amst", 5],
  ["sidist", 6],
  ["sebat", 7],
  ["simint", 8],
  ["zetegn", 9],
  ["asir", 10],
]);
numbers.set("ሶስት", 3);
numbers.set("አሥር", 10);
const colors = new Map([
  ["ጥቁር", "black"],
  ["ነጭ", "white"],
  ["ቀይ", "red"],
  ["ሰማያዊ", "blue"],
  ["አረንጓዴ", "green"],
  ["ቢጫ", "yellow"],
  ["ቡናማ", "brown"],
  ["ሮዝ", "pink"],
  ["ግራጫ", "gray"],
  ["ሐምራዊ", "purple"],
  ["ብርቱካናማ", "orange"],
]);
const equivalents = new Map([
  ...colors,
  ["ኬክ", "cake"] as const,
  ["ሸሚዝ", "shirt"] as const,
  ["ቦርሳ", "bag"] as const,
  ["ጫማ", "shoe"] as const,
  ["ባርኔጣ", "cap"] as const,
  ["ቲሸርት", "tee"] as const,
]);
const palette = new Set([...colors.values(), "navy", "beige"]);
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function singular(s: string) {
  if (/^(?:glass|dress|box|watch|brush|dish|sandwich)es$/.test(s))
    return s.slice(0, -2);
  if (/^(?:batter|berr|cherr|pastr|cand)ies$/.test(s))
    return s.slice(0, -3) + "y";
  return /^[a-z-]+s$/.test(s) &&
    !/(?:ss|us|is|jeans|pants|trousers|sneakers|shorts|scissors|sunglasses|headphones)$/.test(
      s,
    )
    ? s.slice(0, -1)
    : s;
}
function keyword(s: string) {
  const word = singular(s);
  return equivalents.get(word) ?? (word === "grey" ? "gray" : word);
}
function find(lines: Line[], term: string) {
  const name = term
    .replace(/^(?:the |my |of the |of )/, "")
    .replace(/ (?:one|1)$/, "")
    .replace(/^ቀዩን$/, "ቀይ")
    .replace(/^ጥቁሩን$/, "ጥቁር")
    .replace(/^ነጩን$/, "ነጭ")
    .replace(/^ኬኩን$/, "ኬክ")
    .replace(/^ቦርሳውን$/, "ቦርሳ")
    .replace(/^ሸሚዙን$/, "ሸሚዝ");
  if (!name || /^(?:it|them|that|of them|እሱን)$/.test(name))
    return lines.length === 1 ? lines[0] : undefined;
  const keys = name.split(" ").map(keyword);
  const matches = lines.filter((l) => {
    const words = norm(l.name).split(" ").map(keyword);
    return keys.every((k) => words.includes(k));
  });
  return matches.length === 1 ? matches[0] : undefined;
}
function ask(
  note = "Check the wording or edit this message",
  qty?: number,
): Action {
  return { type: "REQUEST_CLARIFICATION", note, qty };
}
function change(line: Line | undefined, qty: number): Action {
  if (qty < 1 || qty > 9999) return ask("Check amount or quantity");
  return line
    ? { type: "UPDATE_QUANTITY", item: line.name, qty }
    : ask("Which item should have a quantity of " + qty + "?", qty);
}
function remove(lines: Line[], text: string): Action {
  const m = text.replace(/^the /, "").match(/^(\d+)(?: (.*))?$/);
  const line = find(lines, m ? (m[2] ?? "") : text);
  if (!line) return ask("Which item should be removed?");
  const qty = m ? Number(m[1]) : / 1$/.test(text) ? 1 : line.qty;
  if (qty < 1 || qty > line.qty) return ask("Check how many to remove");
  return qty === line.qty
    ? { type: "REMOVE_ITEM", item: line.name }
    : change(line, line.qty - qty);
}
function recolor(
  lines: Line[],
  term: string,
  hue: string,
  qty?: number,
): Action[] {
  const color = keyword(hue);
  if (!palette.has(color)) return [ask("Check replacement product")];
  const all = /^(?:everything|all|all of them|ሁሉንም)$/.test(term);
  const line = find(lines, term);
  const targets = all ? lines : line ? [line] : [];
  if (
    !targets.length ||
    (qty !== undefined && (qty < 1 || all || qty > targets[0].qty))
  )
    return [ask("Check replacement product")];
  const names = new Set(
    lines.filter((l) => !targets.includes(l)).map((l) => norm(l.name)),
  );
  const actions: Action[] = [];
  for (const { name } of targets) {
    const words = norm(name).split(" ");
    const am = /[\u1200-\u135a]/.test(name);
    if (palette.has(keyword(words[0]))) words.shift();
    const localized = am
      ? [...colors].find(([, c]) => c === color)?.[0]
      : title(color);
    if (!localized || !words.length) return [ask("Check replacement product")];
    const variant =
      localized + " " + words.join(" ").replace(/\busb-c\b/g, "USB-C");
    if (names.has(norm(variant))) return [ask("Check replacement product")];
    names.add(norm(variant));
    if (norm(variant) !== norm(name))
      actions.push({ type: "CHANGE_VARIANT", item: name, qty, variant });
  }
  return actions;
}
function add(s: string, lines: Line[], correct: boolean): Action {
  const m = s.match(/^(?:(add) )?(\d{1,4})(?:\s*x\s+|\s+)(.+)$/);
  if (!m || !+m[2]) return ask("Confirm the product and quantity");
  const [, plus, n, raw] = m;
  if (raw === "more") return ask("Confirm the product and quantity");
  let name = raw.replace(/^pairs? of /, "").replace(/^more /, "");
  const size = name.match(/ (?:size|ቁጥር) (\d{1,3}|xs|s|m|l|xl|xxl)$/);
  if (size) name = name.slice(0, -size[0].length);
  if (
    !/^[\p{L}][\p{L}\p{M} '-]{0,70}$/u.test(name) ||
    /\b(?:more|or|of|to|each|for|cancel|later|instead|it|these|them|those|ones?|please|paid|sent|transfer|tomorrow|today|delivery|pickup|discount|off|birr|etb|total|less|remove|change|make|add|only|left|available|days?|hours?)\b|ብር(?: |$)|ሰርዝ|አድርግ|ወይም|ቀንስ|ክፍያ|ልኬ|ማድረሻ|ቅናሽ/.test(
      name,
    ) ||
    palette.has(keyword(name))
  )
    return ask("Confirm the product and quantity");
  const kg = /^(?:ኪሎ|kg) /.test(name);
  const words = name.replace(/^(?:ኪሎ|kg) /, "").split(" ");
  words[words.length - 1] = singular(words.at(-1)!);
  const item =
    title(words.join(" "))
      .replace(/^Usb-c\b/, "USB-C")
      .replace(/^እቅፍ አበባ$/, "የአበባ እቅፍ") +
    (kg ? " 1kg" : "") +
    (size ? " · " + size[1].toUpperCase() : "");
  const line = find(lines, item);
  if (plus || raw.startsWith("more ")) {
    if (line) return change(line, line.qty + +n);
    if (raw.startsWith("more ") || lines.some((l) => find([l], item)))
      return ask("Confirm the product and quantity");
  }
  if (correct && lines.length)
    return line ? change(line, +n) : ask("Confirm the product and quantity");
  return { type: "ADD_ITEM", item, qty: +n };
}

// Quoted prices must be explicit numbers. Never turn quantity words into money.
const currency = /(?:\b(?:etb|birr)\b|ብር)/g;
function quote(s: string, lines: Line[]): Action {
  const value = s
    .replace(currency, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ (?:today|ይሁን|for the pair)$/, "");
  const m = value.match(/^(?:(.+?) )?(\d{1,8}(?:\.\d{1,2})?)(?: (.+))?$/);
  if (!m || (m[1] && m[3])) return ask("Check product and unit price");
  if (/^(?:total|for|including|all|ሁሉም|ድምር)(?: |$)/.test(m[1] || m[3] || ""))
    return ask("Check product and unit price");
  const term = (m[1] || m[3] || "")
    .replace(/^(?:each|አንዱ|per item|each is)$/, "")
    .replace(/^(?:per|for each|each) /, "")
    .replace(/ (?:each|is|at|አንዱ)$/, "");
  const amount = minor(m[2]);
  if (!amount || amount > 1e9) return ask("Check product and unit price");
  const line = find(lines, term);
  if (!line && (term || !lines.length))
    return ask("Check product and unit price");
  return { type: "SET_UNIT_PRICE", item: line?.name, amount };
}
// One insertion, deletion or substitution is a hint, never a command.
function closeWord(word: string, match: string) {
  if (Math.abs(word.length - match.length) > 1 || word === match) return false;
  const [a, b] = word.length > match.length ? [word, match] : [match, word];
  let i = 0;
  while (i < b.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + Number(a.length === b.length));
}
function instruction(raw: string, lines: Line[], seller: boolean): Action[] {
  const correct = /^(?:actually|instead|just|only) | instead$/.test(raw);
  const s = raw
    .replace(
      /^(?:actually |sorry |ok |okay |fine |please |እባክህ |እባክሽ |እባክዎ |እባክዎን )+/,
      "",
    )
    .replace(
      /(?: please| እባክህ| እባክሽ| እባክዎ| እባክዎን| እፈልጋለሁ| ስጠኝ| ይላኩልኝ| for lunch| instead)+$/,
      "",
    );
  if (/^(?:ok|okay|thank you|thanks|hello|hi|እሺ|ሰላም|አመሰግናለሁ)$/.test(s))
    return [];
  if (
    /^(?:cancel (?:the |my )?(?:(?:whole|entire) )?order|cancel everything|ት[ዕእ]ዛዙን ሰርዝ(?:ልኝ)?|ሁሉንም ሰርዝ(?:ልኝ)?)$/.test(
      s,
    )
  )
    return [{ type: "CANCEL_ORDER" }];
  if (
    /^(?:remove delivery|(?:switch to |change to )?pick[ -]?up|(?:i'll |i will )?(?:pick (?:them |it )?up|collect(?: it| them)?)(?: myself| today)?|(?:ራሴ )?(?:መጥቼ )?እወስዳለሁ)$/.test(
      s,
    )
  )
    return [{ type: "SET_PICKUP" }];
  const payment =
    s.match(
      /^(?:i(?:'ve| have)? )?(?:sent|paid|transferred) (?:etb )?(\d+(?:\.\d{1,2})?)(?: ?(?:etb|birr|ብር))?(?: (?:via|by|through|on) (?:transfer|telebirr|bank transfer|cbe))?$/,
    ) ??
    s.match(
      /^(\d+(?:\.\d{1,2})?)\s*(?:etb|birr|ብር)?\s*(?:ልኬያለሁ|ልኬአለሁ|ከፍያለሁ|likewalehu)$/,
    );
  if (payment) return [{ type: "REPORT_PAYMENT", amount: minor(payment[1]) }];
  const money = s.replace(currency, " ").replace(/\s+/g, " ").trim();
  if (/^(?:free delivery|delivery is free|ነፃ ማድረሻ|ነጻ ማድረሻ)$/.test(money))
    return [{ type: "SET_DELIVERY", amount: 0 }];
  const fee =
    money.match(
      /^(?:delivery(?: fee)?|ማድረሻ)(?: (?:is )?(\d+(?:\.\d{1,2})?))?$/,
    ) ?? money.match(/^(\d+(?:\.\d{1,2})?) (?:delivery|ማድረሻ)$/);
  if (fee)
    return [
      {
        type: "SET_DELIVERY",
        amount: fee[1] === undefined ? undefined : minor(fee[1]),
      },
    ];
  const discount =
    money.match(/^(?:discount|ቅናሽ) (\d+(?:\.\d{1,2})?)$/) ??
    money.match(
      /^(\d+(?:\.\d{1,2})?) (?:discount|ቅናሽ|off(?: the whole order)?)$/,
    );
  if (discount) return [{ type: "APPLY_DISCOUNT", amount: minor(discount[1]) }];
  if (seller) return [quote(s, lines)];
  if (/^\d+ (?:ብር|birr|etb) (?:እልካለሁ|later)/.test(s))
    return [ask("Check payment amount")];
  if (/^(?:etb\s*)?\d+(?:\.\d+)?\s*(?:birr|etb|ብር|each)(?: |$)/i.test(s))
    return [ask("Label seller prices with Seller: or ሻጭ:")];
  const t = s
    .replace(/^(\S+)ብቻ(?= |$)/u, (text, word: string) =>
      numbers.has(word) || /^\d+$/.test(word) ? word + " ብቻ" : text,
    )
    .replace(
      /^(?:i (?:need|want|would like)|i'd like|can i (?:get|have)|could i (?:get|have)|please send(?: me)?|send me|just|only) /,
      "",
    )
    .replace(/^([a-z]+) (?:bicha|ብቻ)$/, (text, word: string) =>
      romanQty.has(word) ? romanQty.get(word) + " bicha" : text,
    )
    .replace(/\ba dozen\b|\bdozen\b/g, "12")
    .replace(/^(?:an?|አንዱን|አንዷን) /, "1 ")
    .replace(/^(?:አንዱን|አንዷን)$/, "1")
    .replace(/^(remove|cancel|add) (?:a|an) /, "$1 1 ")
    .split(" ")
    .map((w) => numbers.get(w) ?? w)
    .join(" ");
  // Keep the customer's proposed unit price separate from accepted amounts.
  const offer =
    t.match(
      /^(\d{1,4} .+?) (?:at|@) (?:(?:etb|birr) )?(\d{1,8}(?:\.\d{1,2})?)\s*(?:birr|etb|ብር)? *(?:each|per item)$/,
    ) ?? t.match(/^(\d{1,4} .+?) (?:አንዱ|እያንዳንዱ) (\d{1,8}(?:\.\d{1,2})?) ?ብር$/);
  if (offer) {
    const item = add(offer[1], lines, correct);
    const amount = minor(offer[2]);
    if (item.type !== "ADD_ITEM" || !amount || amount > 1e9)
      return [ask("Check product and unit price")];
    return [{ ...item, amount }];
  }
  const only = t
    .replace(/(\d)(ብቻ)/g, "$1 $2")
    .match(
      /^(\d{1,4})(?: (.+?))? (?:ብቻ|only|bicha)(?: አድርገው| አድርግልኝ| አድርጊልኝ| ነው| ይሁን)?$/,
    );
  if (only) {
    const target = only[2] ?? "";
    if (/ብር|\b(?:birr|etb|delivery|total|discount)\b/.test(target))
      return [ask("Check product and unit price")];
    if (target && !lines.length)
      return [add(only[1] + " " + target, lines, false)];
    return [change(find(lines, target), +only[1])];
  }
  if (t.includes("ብቻ") || t.includes("bicha")) return [ask()];
  const maybe = t.match(/^(\d{1,4}) (\p{L}{2,8})$/u);
  if (
    maybe &&
    +maybe[1] > 0 &&
    lines.length &&
    ["ብቻ", "only", "bicha"].some((word) => closeWord(maybe[2], word))
  ) {
    return [ask("Possible quantity correction", +maybe[1])];
  }
  const rm =
    t.match(/^(?:cancel|remove|drop) (.+)$/) ??
    t.match(/^(.+) (?:ሰርዝ(?:ልኝ)?|ቀንስ(?:ልኝ)?)$/);
  if (rm) return [remove(lines, rm[1])];
  const size = t.match(
    /^(?:change (?:it )?to )?(?:size|ቁጥር) (\d{1,3}|xs|s|m|l|xl|xxl)(?: አድርገው)?$/,
  );
  if (size) {
    const line = find(lines, "");
    return [
      line
        ? {
            type: "CHANGE_VARIANT",
            item: line.name,
            variant: line.name.split(" · ")[0] + " · " + size[1].toUpperCase(),
          }
        : ask("Check replacement product"),
    ];
  }
  const extra =
    t.match(/^(?:add )?(\d+) more$/) ?? t.match(/^(\d+) ጨምር(?:ልኝ)?$/);
  if (extra)
    return [
      lines.length === 1 && +extra[1] > 0
        ? change(lines[0], lines[0].qty + +extra[1])
        : ask("Confirm the product and quantity"),
    ];
  const am = t.match(/^(.+) (?:አድርገው|አድርጊው|አድርግልኝ|አድርጊልኝ|ይሁን)$/);
  const command = t.match(/^(?:make|change|set|switch) (.+)$/);
  if (am || command || (correct && /^\d+$/.test(t))) {
    const body = (am?.[1] ?? command?.[1] ?? t)
      .replace(/^to /, "")
      .replace(/ to /, " ")
      .replace(/^(\d+) of (?:the )?(.+) ones? /, "$1 $2 ");
    const qty = body.match(/^(?:(.+) )?(\d+)$/);
    if (qty) {
      const term = qty[1] ?? "";
      if (/^(?:price|fee|total|discount|delivery|ቅናሽ|ዋጋ|ማድረሻ)$/.test(term))
        return [ask("Check product and unit price")];
      return [change(find(lines, term), +qty[2])];
    }
    const variant = body.match(/^(?:(\d+) )?(?:(.+) )?(\S+)$/);
    if (variant && palette.has(keyword(variant[3])))
      return recolor(
        lines,
        variant[2] ?? "",
        variant[3],
        variant[1] ? +variant[1] : undefined,
      );
    const named = body.match(/^(\d+) (.+)$/);
    if (named) return [change(find(lines, named[2]), +named[1])];
    return [ask()];
  }
  const repeat = t.match(/^(?:add )?(\d+) (?:more )?(.+?) more$/);
  if (repeat) {
    const line = find(lines, repeat[2]);
    return [
      line && +repeat[1]
        ? change(line, line.qty + +repeat[1])
        : ask("Confirm the product and quantity"),
    ];
  }
  return [add(t, lines, correct)];
}

function interpret(m: Step, lines: Line[]): Action[] {
  if (m.role === "Unknown") return [ask("Identify the sender")];
  const text = norm(
    m.text
      .replace(/^[“"](.+)[”"]$/u, "$1")
      .replace(/፡(?!፡)/g, " ")
      .replace(/[’‘]/g, "'")
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .replace(/[,፣]\s*(?=(?:size|ቁጥር) )/gi, " ")
      .replace(/[።!.\s]+$/, ""),
  )
    .replace(
      /^(actually|fine|ok|okay|sorry|please|እባክህ|እባክሽ|እባክዎ|እባክዎን)[,፣]\s*/,
      "$1 ",
    )
    .replace(/[,፣] *(please|thanks|እባክህ|እባክሽ|እባክዎ|እባክዎን)$/, " $1");
  if (
    !text ||
    m.text.length > 1500 ||
    /\bor\b|ወይም|\b(?:maybe|if|unless|not|don't|never|might|deciding|probably|would|possibly)\b|አትሰርዝ|አልፈልግ/.test(
      text.replace(/^i would like /, ""),
    )
  )
    return [ask("Confirm the request before changing this order")];
  const seller = m.role === "Seller";
  const clean =
    !seller && /^(?:can|could) i (?:get|have) /.test(text)
      ? text.replace(/\?$/, "")
      : text;
  if (/[?፧]/.test(clean))
    return [ask("Confirm the request before changing this order")];
  const parts = clean
    .split(
      seller
        ? /\s*[,፣።;]\s*|\.\s+| (?:and|plus|less|እና|\+) /
        : /\s*[,፣።;]\s*|\.\s+| (?:and|እና|\+|&) /,
    )
    .filter(Boolean);
  if (!parts.length || parts.length > 32) return [ask()];
  if (/\d,\d/.test(clean)) return [ask("Check amount or quantity")];
  const actions = parts.flatMap((part) => instruction(part, lines, seller));
  if (actions.length > 1 && actions.some((a) => a.type === "CANCEL_ORDER"))
    return [ask("Confirm the request before changing this order")];
  // An unlabelled quote is safe only when exactly one product remains unmatched.
  const prices = actions.filter((a) => a.type === "SET_UNIT_PRICE");
  const missing = prices.filter((a) => !a.item);
  const named = new Set(prices.map((a) => a.item).filter(Boolean));
  const other = lines.filter((l) => !named.has(l.name));
  if (
    prices.length === 1 &&
    missing.length === 1 &&
    other.length > 1 &&
    /\beach\b|\bper item\b|አንዱ/.test(clean)
  ) {
    const index = actions.indexOf(missing[0]);
    actions[index] = {
      ...ask("Which product is this unit price for?"),
      amount: missing[0].amount,
    };
  } else {
    if (missing.length === 1 && other.length === 1)
      missing[0].item = other[0].name;
    if (
      prices.some((a) => !a.item) ||
      named.size + missing.length !== prices.length
    )
      return [ask("Check product and unit price")];
  }
  const changed = new Set<string>();
  for (const a of actions) {
    if (a.type === "REQUEST_CLARIFICATION") continue;
    const key = a.item ?? (a.type === "SET_PICKUP" ? "SET_DELIVERY" : a.type);
    if (changed.has(key))
      return [ask("Confirm the request before changing this order")];
    changed.add(key);
  }
  return actions;
}
export function rules(input: Step[]): Step[] {
  const result: Step[] = [];
  replay(input, (step, state) => {
    const next: Step =
      step.origin === "pending"
        ? { ...step, origin: "local", actions: interpret(step, state.lines) }
        : step;
    result.push(next);
    return next;
  });
  return result;
}

// Reinterpret affected chat messages in their original order. Preserve explicit
// merchant work, but never silently replay a decision about a replaced quote.
export function reviseChat(
  steps: Step[],
  at: number,
  replacement?: Step,
): Step[] {
  if (
    !steps[at] ||
    steps[at].role === "Merchant" ||
    steps.some((s) => s.actions.some((a) => a.type === "VERIFY"))
  )
    return steps;
  const rebuilt: Step[] = [];
  for (const [index, s] of steps.entries()) {
    if (index < at) {
      rebuilt.push(s);
      continue;
    }
    if (index === at) {
      if (replacement)
        rebuilt.push({ ...replacement, origin: "pending", actions: [] });
      continue;
    }
    if (s.role !== "Merchant") {
      rebuilt.push({ ...s, origin: "pending", actions: [] });
      continue;
    }
    // A previous confirmation or choice doesn't approve changed evidence.
    if (
      s.actions.some(
        (a) =>
          a.type === "STATUS" ||
          (a.type === "RESOLVE" &&
            !rebuilt
              .slice(0, at)
              .some((old) => a.resolve?.startsWith(old.id + "-"))),
      )
    ) {
      rebuilt.push({
        ...s,
        actions: [ask("Recheck earlier approval after editing")],
      });
    } else rebuilt.push(s);
  }
  return rules(rebuilt);
}
