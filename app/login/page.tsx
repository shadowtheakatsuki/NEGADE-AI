import Site from "@/components/site";
export const metadata = {
  title: "Log in or explore demos · NEGADÉ AI",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <Site start="login" />;
}
