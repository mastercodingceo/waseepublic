import "./globals.css";

export const metadata = {
  title: "Wasee Map",
  description: "My first Next.js + Tailwind 4 project",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
