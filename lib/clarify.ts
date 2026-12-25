// Static questions prevent model text from authorising financial changes.
export const questions = {
  quantity: ["How many of each item should I prepare?", "ከእያንዳንዱ ዕቃ ስንት ላዘጋጅ?"],
  variant: [
    "Which item, colour and size would you like?",
    "የትኛውን ዕቃ፣ ቀለም እና መጠን ይፈልጋሉ?",
  ],
  price: [
    "Which item is that price for, and is it per item or for the whole order?",
    "ዋጋው ለየትኛው ዕቃ ነው? ለአንዱ ወይስ ለጠቅላላ ትዕዛዙ?",
  ],
  payment: [
    "Which order is this payment for? I will check my account before confirming.",
    "ክፍያው ለየትኛው ትዕዛዝ ነው? ከማረጋገጤ በፊት ሂሳቤን እመለከታለሁ።",
  ],
  delivery: [
    "Will you collect the order or would you like delivery?",
    "ትዕዛዙን ራስዎ ይወስዳሉ ወይስ እንላክልዎ?",
  ],
  cancellation: [
    "Should I cancel the whole order or just one item?",
    "ሙሉ ትዕዛዙን ወይስ አንድ ዕቃ ብቻ ልሰርዝ?",
  ],
  unclear: [
    "What would you like me to change in the order?",
    "በትዕዛዙ ላይ ምን እንድቀይር ይፈልጋሉ?",
  ],
} as const;
export type Hint = { topic: keyof typeof questions; quote: string };
export function supportedLine(text: string) {
  return (
    !!text.trim() &&
    !/sk-[A-Za-z0-9_-]{16,}/.test(text) &&
    !/[\r\n\u2028\u2029]/.test(text) &&
    new TextEncoder().encode(text).length <= 600
  );
}
export function checkHint(value: unknown, line: string): Hint | null {
  if (!value || typeof value !== "object") return null;
  const { topic, quote } = value as Hint;
  if (
    typeof topic !== "string" ||
    !Object.hasOwn(questions, topic) ||
    typeof quote !== "string" ||
    !quote.trim() ||
    !line.includes(quote)
  )
    return null;
  return { topic, quote };
}
