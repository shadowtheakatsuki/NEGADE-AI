import "@fontsource-variable/geist";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/noto-sans-ethiopic";
import "./style.css";
import "./interaction.css";
import "./examples.css";
import "./check.css";
import "./light.css";
import "./mobile.css";
import "./motion.css";
import "./access.css";
export const metadata = {
  title: "NEGADÉ AI · ነጋዴ AI — Chat orders and invoices",
  description:
    "Turn English and Amharic chats into orders and invoices in birr. Explore how AI highlights unclear messages and suggests questions for customers.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#090b0a" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var q=new URLSearchParams(location.search),t=q.get("theme");document.documentElement.dataset.theme=t==="light"||t!=="dark"&&localStorage.light==="true"?"light":"dark";if(document.documentElement.dataset.theme==="light")document.querySelector('meta[name=theme-color]').content="#fcf9f2"}catch{}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
