// Translate derived interface strings only. Keep order IDs, names and source text intact.
const amharic: Record<string, string> = {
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
  gemini: "Gemini",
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
  "No matching local rule. Try a suggestion or use Gemini.":
    "ይህን መልዕክት መተንተን አልተቻለም። ከምሳሌዎቹ አንዱን ይሞክሩ።",
  English: "እንግሊዝኛ",
  Amharic: "አማርኛ",
  Mixed: "ድብልቅ",
  Corrections: "ማስተካከያዎች",
  "Pricing & payment": "ዋጋና ክፍያ",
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
