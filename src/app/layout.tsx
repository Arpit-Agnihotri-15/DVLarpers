import "./globals.css";
import "./companion.css";
import "./workspace.css";
export const metadata = {
  title: "Sanjaya • Visual Assistant",
  description:
    "Describe your surroundings, read labels and practice asking for help.",
  icons: { icon: "/mark.svg", apple: "/icon-192.png" },
};
export const viewport = { themeColor: "#164fd8" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
