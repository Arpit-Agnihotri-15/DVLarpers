import "./globals.css";
import "./companion.css";
import "./workspace.css";
export const metadata = {
  title: "Sanjaya • Visual Assistant",
  description:
    "Describe your surroundings, read labels and practice asking for help.",
  icons: { icon: "/sanjaya.svg", apple: "/icon-192.png" },
};
export const viewport = { themeColor: "#006958" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
