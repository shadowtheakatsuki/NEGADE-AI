import "@fontsource-variable/geist";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/noto-sans-ethiopic";
import "./style.css";
import "./interaction.css";
export const metadata = {
  title: "NEGADÉ AI · ነጋዴ — From conversation to commerce",
  description:
    "Turn English and Amharic customer chats into traceable orders and invoices in Ethiopian birr.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
