// Translate derived interface strings only. Keep order IDs, names and source text intact.
const amharic: Record<string, string> = {
  "Recheck earlier approval after editing": "ከለውጡ በኋላ የቀድሞውን ማረጋገጫ ይከልሱ",
  "Repeated payment amount • verify separately": "ተመሳሳይ የክፍያ መጠን ተደግሟል። ለየብቻ ያረጋግጡ",
  "Confirm customer price": "ደንበኛው የጠቀሰውን ዋጋ ያረጋግጡ",
  "Possible quantity correction": "የብዛት ለውጥ ሊሆን ይችላል",
  Draft: "ረቂቅ",
  Confirmed: "የተረጋገጠ",
  Fulfilled: "የተጠናቀቀ",
  Cancelled: "የተሰረዘ",
  "Needs review": "ግምገማ ይፈልጋል",
  Unspecified: "አልተገለጸም",
  Pickup: "በአካል",
  Delivery: "ማድረሻ",
  Discount: "ቅናሽ",
  sample: "ምሳሌ",
  local: "በመሣሪያዎ",
  manual: "በእጅ",
  pending: "ይጠበቃል",
  gemini: "የቀድሞ ትንተና",
  "Order cancelled": "ትዕዛዙ ተሰርዟል",
  "Add a product": "ምርት ይጨምሩ",
  "Which item should be removed?": "የትኛው ምርት ይወገድ?",
  "Check this message • outside local rules":
    "መልዕክቱን ይከልሱ። በዚህ መሣሪያ ሊተነተን አልቻለም።",
  "Check this instruction": "መመሪያውን ይከልሱ",
  "Analyse or review this message": "ይህን መልዕክት ይተንትኑ ወይም ይከልሱ",
  "Check payment amount": "የክፍያ መጠኑን ያረጋግጡ",
  "Reported amount exceeds balance": "የተገለጸው ክፍያ ከቀሪ ሂሳቡ ይበልጣል",
  "Review resolved": "ግምገማው ተጠናቋል",
  "Repeated message • check for duplicates": "መልዕክቱ ተደግሟል። ያረጋግጡ።",
  "Discount exceeds subtotal": "ቅናሹ ከድምሩ ይበልጣል",
  "Note added": "ማስታወሻ ተጨምሯል",
  "Check the wording or edit this message": "መልዕክቱን ያረጋግጡ ወይም ያርሙ",
  "Confirm the product and quantity": "ምርቱንና ብዛቱን ያረጋግጡ",
  "Confirm the request before changing this order":
    "ትዕዛዙን ከመቀየርዎ በፊት ጥያቄውን ያረጋግጡ",
  "Check amount or quantity": "ዋጋውን ወይም ብዛቱን ያረጋግጡ",
  "Check replacement product": "የሚተካውን ምርት ያረጋግጡ",
  "Which product is this unit price for?": "ይህ የአንዱ ዋጋ ለየትኛው ምርት ነው?",
  "Check product and unit price": "ምርቱንና የአንዱን ዋጋ ያረጋግጡ",
  "Check how many to remove": "የሚቀነሰውን ብዛት ያረጋግጡ",
  "Check product name, quantity or duplicate": "የምርቱን ስም፣ ብዛት ወይም ድግግሞሽ ያረጋግጡ",
  "Label seller prices with Seller: or ሻጭ:": "የሻጩን ዋጋ በሻጭ: ወይም በSeller: ይጀምሩ",
  "Check delivery fee": "የማድረሻ ክፍያውን ያረጋግጡ",
  "Identify the sender": "ላኪውን ይለዩ",
  "Order cancelled • start a new order": "ትዕዛዙ ተሰርዟል። አዲስ ትዕዛዝ ይጀምሩ",
  English: "እንግሊዝኛ",
  Amharic: "አማርኛ",
  Mixed: "ድብልቅ",
  Corrections: "ማስተካከያዎች",
  "Pricing & payment": "ዋጋና ክፍያ",
  Cancellations: "የትዕዛዝ ስረዛ",
  "Payment handling": "የክፍያ አያያዝ",
  "Quantity changes": "የብዛት ለውጦች",
  "Safety checks": "የጥንቃቄ ፍተሻዎች",
  Ambiguity: "ግልጽ ያልሆነ",
  "add item": "ምርት ጨምር",
  "change variant": "ዓይነት ቀይር",
  "set unit price": "ዋጋ ወስን",
  "set delivery": "ማድረሻ ወስን",
  "set pickup": "በአካል መውሰድ",
  "remove item": "ምርት አስወግድ",
  "update quantity": "ብዛት ቀይር",
  "report payment": "የተገለጸ ክፍያ",
  "cancel order": "ትዕዛዝ ሰርዝ",
  "apply discount": "ቅናሽ",
  "request clarification": "ማብራሪያ ጠይቅ",
  verify: "አረጋግጥ",
  status: "ሁኔታ",
  resolve: "ተፈቷል",
};
export function describe(text: string) {
  if (Object.hasOwn(amharic, text)) return amharic[text];
  return text
    .replace(/^Approve proposed amount/, "የቀረበውን ዋጋ ያረጋግጡ")
    .replace(/^Added (.+)$/, "$1 ተጨምሯል")
    .replace(/^Removed (.+)$/, "$1 ተወግዷል")
    .replace(/^Reported (.+) · verify receipt$/, "የተገለጸ ክፍያ · $1 · መግባቱን ያረጋግጡ")
    .replace(/^Confirmed (.+) ETB$/, "የተረጋገጠ · $1 ETB")
    .replace(
      /^Which item should have a quantity of (\d+)\?$/,
      "ብዛቱ ወደ $1 የሚቀየረው የትኛው ምርት ነው?",
    )
    .replace(/^Missing price · /, "ዋጋ ያልተሰጠው ምርት · ")
    .replace(/ ETB each$/, " ETB በአንድ")
    .replace(
      /^(Delivery|Pickup|Discount) · /,
      (_, key) => amharic[key] + " · ",
    );
}
