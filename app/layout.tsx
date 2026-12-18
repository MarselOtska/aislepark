import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "Aislepark · Garage console",
  description: "Indoor parking and ticket management demo",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
