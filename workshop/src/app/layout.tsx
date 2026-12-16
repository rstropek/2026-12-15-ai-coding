import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const rubik = localFont({
  src: "../../node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2",
  weight: "300 900",
  variable: "--font-rubik",
});

// Names such as Łukasz or Zoltán Győri. Only loaded when needed.
const rubikExtended = localFont({
  src: "../../node_modules/@fontsource-variable/rubik/files/rubik-latin-ext-wght-normal.woff2",
  weight: "300 900",
  variable: "--font-rubik-extended",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0100-0130, U+0132-0151, U+0154-02BA, U+1E00-1EFF, U+20A0-20AB",
    },
  ],
});

export const metadata: Metadata = {
  title: "Wichteln",
  description:
    "Ein Handy geht reihum, und jede Person packt aus, wen sie beschenkt.",
};

export const viewport: Viewport = {
  themeColor: "#14206f",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${rubik.variable} ${rubikExtended.variable}`}>
      <body>{children}</body>
    </html>
  );
}
