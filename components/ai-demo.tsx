"use client";

import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

import { useApp } from "./ui";

export default function AiDemo() {
  const { t, am, go } = useApp();
  const [selected, select] = useState(0);
  const examples = [
    {
      label: t("Payment", "ክፍያ"),
      topic: "payment",
      draft: t(
        "Thanks for the update. Could you share the reference for the 175 birr transfer?",
        "ስላሳወቁኝ አመሰግናለሁ። የ175 ብሩን የዝውውር ማጣቀሻ ቁጥር ይላኩልኝ?",
      ),
      quote: "I paid",
      rest: " 175 birr.",
      reason: t(
        "The buyer says they paid. Which order was it for? The full 175 birr stays due until you check your account.",
        "ደንበኛው እንደከፈለ ገልጿል። ለየትኛው ትዕዛዝ ነው? ሂሳብዎን እስኪያረጋግጡ ድረስ 175 ብር ቀሪ ዕዳ ሆኖ ይቆያል።",
      ),
    },
    {
      label: t("Quantity", "ብዛት"),
      topic: "quantity",
      draft: t(
        "How many bags and shirts would you like? Which one should I reduce to two?",
        "ስንት ቦርሳና ሸሚዝ ይፈልጋሉ? ወደ ሁለት የምቀንሰው የትኛውን ነው?",
      ),
      quote: "ሁለት ብቻ",
      rest: "።",
      reason: t(
        "“Just two” could mean two bags or two shirts. Ask which item changed before you pack the order.",
        "ሁለት ቦርሳ ወይስ ሁለት ሸሚዝ? ዕቃውን ከማሸግዎ በፊት የትኛው እንደተቀየረ ይጠይቁ።",
      ),
    },
    {
      label: t("Price", "ዋጋ"),
      topic: "price",
      draft: t(
        "Did you mean 800 birr per item or 800 birr for both bags?",
        "800 ብር ያሉት ለአንድ ቦርሳ ነው ወይስ ለሁለቱ?",
      ),
      quote: "800 birr",
      rest: " for the bags?",
      reason: t(
        "For two bags, 800 birr each would mean 1,600 birr in total. Check what the buyer means before invoicing.",
        "የአንዱ ቦርሳ ዋጋ 800 ብር ከሆነ የሁለቱ ድምር 1,600 ብር ነው። ደረሰኝ ከማዘጋጀትዎ በፊት ዋጋውን ያጣሩ።",
      ),
    },
  ] as const;
  const example = examples[selected];
  return (
    <section id="ai" className="block split" aria-labelledby="ai-title">
      <div className="stack">
        <div className="eyebrow">
          <Sparkles size={17} aria-hidden />
          {t("AI reply demo", "የAI መልስ ምሳሌ")}
        </div>
        <h2 id="ai-title">{t("What should you ask next?", "ቀጥሎ ምን ይጠይቃሉ?")}</h2>
        <p>
          {t(
            "In AI Mode, GPT reads the whole chat, tracks order changes and drafts a reply based on what still needs attention.",
            "በAI ሁነታ GPT ሙሉ ውይይቱን ያነባል፣ የትዕዛዝ ለውጦችን ይለያል፣ በቀሩት ጉዳዮች ላይ መልስ ያዘጋጃል።",
          )}
        </p>
        <small className="muted">
          {t(
            "These examples are prepared. Judges and owners can run a live analysis with permission to share the chat.",
            "እነዚህ ቀድመው የተዘጋጁ ምሳሌዎች ናቸው። ዳኞችና ባለቤቶች ውይይቱን ለማጋራት ፈቃድ ካላቸው ቀጥታ ትንታኔ ማግኘት ይችላሉ።",
          )}
        </small>
        <button className="link" onClick={() => go("paste")}>
          {t("Try with your own chat", "ውይይቴን ለጥፍ ይክፈቱ")} <ArrowRight />
        </button>
      </div>
      <div className="surface stack aiExample">
        <div className="wrap">
          {examples.map(({ label, topic }, i) => (
            <button
              key={topic}
              className="chip"
              aria-pressed={selected === i}
              onClick={() => select(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="stack" aria-live="polite">
          <div>
            <small>
              {t("Customer message · AI highlight", "የደንበኛ መልእክት · AI የለየው")}
            </small>
            <blockquote lang={selected === 1 ? "am" : "en"}>
              “<mark>{example.quote}</mark>
              {example.rest}”
            </blockquote>
          </div>
          <p>{example.reason}</p>
          <label>
            {t("Edit the suggested reply", "የተጠቆመውን መልስ ያርሙ")}
            <textarea
              key={example.topic + am}
              rows={3}
              defaultValue={example.draft}
            />
          </label>
        </div>
        <small>
          {t(
            "Practice only. Nothing is sent or saved.",
            "ለሙከራ ብቻ። ምንም አይላክም ወይም አይቀመጥም።",
          )}
        </small>
      </div>
    </section>
  );
}
