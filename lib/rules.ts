import { Action, Step, current, norm, minor } from "./engine";
// Deliberately narrow offline grammar. Unknown text never writes a financial value.
export function rules(input: Step[]) {
  const result: Step[] = [];
  for (const m of input) {
    if (m.origin !== "pending") {
      result.push(m);
      continue;
    }
    const r = current(result),
      s = norm(m.text.replace(/,(?=\d{3}\b)/g, "")).replace(/[.።!]$/, "");
    const names = r.lines.map((l) => l.name);
    const find = (term: string) => {
      const a = names.filter((n) => norm(n).includes(norm(term)));
      return a.length === 1 ? a[0] : undefined;
    };
    const target =
      names.length === 1
        ? names[0]
        : names.find(
            (n) =>
              s.includes(norm(n)) &&
              names.filter((k) => s.includes(norm(k))).length === 1,
          );
    const actions: Action[] = [];
    const ask = (qty?: number) =>
      actions.push({
        type: "REQUEST_CLARIFICATION",
        qty,
        note: qty
          ? "Which item should have a quantity of " + qty + "?"
          : "Check this message • outside local rules",
      });
    const pay =
      s.match(
        /^(?:i (?:sent|paid) |sent |paid )(\d+(?:\.\d{1,2})?)(?: etb| birr| ብር)?$/,
      ) ||
      s.match(
        /^(\d+(?:\.\d{1,2})?)\s*(?:etb|birr|ብር)?\s*(?:ልኬያለሁ|likewalehu)$/,
      );
    const quantity = s.match(
      /^(?:actually )?(?:make (?:it|that) |change to )?(\d+|two|three|four)(?: instead| አድርገው)?$/,
    );
    const cancel = s.match(/^(?:cancel|remove) (?:the )?(.+?)(?: one)?$/);
    const amount = s.match(
      /^(?:etb\s*)?(\d+(?:\.\d{1,2})?)\s*(?:birr|ብር|etb)?(?:\s*each)?$/,
    );
    const delivery = s.match(/^(?:delivery|ማድረሻ)\s*(\d+)\s*(?:birr|ብር|etb)?$/);
    const split = s.match(
      /^(?:actually )?make one (?:of them )?(white|blue|red|black)$/,
    );
    if (m.role === "Unknown" || s.includes("[?]")) ask();
    else if (/^(cancel (?:the |my )?order|ትዕዛዙን ሰርዝ)$/.test(s))
      actions.push({ type: "CANCEL_ORDER" });
    else if (
      /^(?:remove delivery|(?:i’ll |i'll |i will )?pick (?:them |it )?up(?: myself)?|pickup|ራሴ እወስዳለሁ)$/.test(
        s,
      )
    )
      actions.push({ type: "SET_PICKUP" });
    else if (pay)
      actions.push({ type: "REPORT_PAYMENT", amount: minor(pay[1]) });
    else if (delivery && m.role === "Seller")
      actions.push({ type: "SET_DELIVERY", amount: minor(delivery[1]) });
    else if (cancel && find(cancel[1]))
      actions.push({ type: "REMOVE_ITEM", item: find(cancel[1]) });
    else if (m.role === "Seller" && target && amount)
      actions.push({
        type: "SET_UNIT_PRICE",
        item: target,
        amount: minor(amount[1]),
      });
    else if (quantity && m.role === "Customer" && /make|change|አድርገው/.test(s)) {
      const q =
        Number(quantity[1]) ||
        ["", "", "two", "three", "four"].indexOf(quantity[1]);
      if (target)
        actions.push({ type: "UPDATE_QUANTITY", item: target, qty: q });
      else ask(q);
    } else if (split && target && /^(white|blue|red|black) /.test(target))
      actions.push({
        type: "CHANGE_VARIANT",
        item: target,
        qty: 1,
        variant: target.replace(/^\w+/, split[1]),
      });
    else if (
      m.role === "Customer" &&
      !/[?]|\bor\b|\b(?:etb|birr|instead|cancel|paid|each)\b|ብር/.test(s)
    ) {
      const parts = s
        .replace(/^(?:i need |i want |please )/, "")
        .replace(/ (?:please|እፈልጋለሁ)$/, "")
        .split(/ and | እና |, /);
      const parsed = parts.map((p) =>
        p.match(/^(\d{1,4})\s+([a-z\u1200-\u139f][a-z\u1200-\u139f -]{0,70})$/),
      );
      if (parsed.every((p) => p && +p[1] > 0))
        for (const p of parsed)
          actions.push({ type: "ADD_ITEM", qty: +p![1], item: p![2] });
      else ask();
    } else ask();
    result.push({ ...m, origin: "local", actions });
  }
  return result;
}
