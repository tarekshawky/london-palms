import { Cairo, Cormorant_Garamond, Lato, Source_Code_Pro } from "next/font/google";
import localFont from "next/font/local";

const crimson = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display-face" });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-lato" });
const sourceCode = Source_Code_Pro({ subsets: ["latin"], weight: "500", variable: "--font-source-code", preload: false });
const cairo = Cairo({ subsets: ["arabic"], weight: ["400", "600", "700"], variable: "--font-cairo" });
// Material Symbols, subset to the icons this project uses
const icons = localFont({ src: "./icons.woff2", variable: "--font-icons", display: "block", adjustFontFallback: false });

export const fontVariables = [crimson, lato, sourceCode, cairo, icons].map((f) => f.variable).join(" ");
