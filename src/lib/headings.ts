export const SCREENS = ["phone", "tablet", "desktop"] as const;
export type Screen = (typeof SCREENS)[number];
export const HEADING_LEVELS = ["main", "section"] as const;
export type HeadingLevel = (typeof HEADING_LEVELS)[number];

/** Sizes are percentages of the design's own size on that screen; the colours are for light and for navy backgrounds. */
export type Headings = Record<HeadingLevel, Record<Screen, number>> & { onLight: string; onDark: string };

export const SCALE = { min: 70, max: 130, step: 5 };
const normal = { phone: 100, tablet: 100, desktop: 100 };
export const defaultHeadings: Headings = { main: normal, section: normal, onLight: "#00061a", onDark: "#ffffff" };

/** Valid headings whatever comes in: the result ends up in the page's styles. */
export function cleanHeadings(input: unknown): Headings {
  const v = (input ?? {}) as Partial<Record<string, unknown>>;
  const sizes = (level: HeadingLevel) => {
    const given = (v[level] ?? {}) as Partial<Record<Screen, unknown>>;
    const size = (s: Screen) => {
      const n = Math.round(Number(given[s] ?? 100));
      return Number.isFinite(n) ? Math.min(SCALE.max, Math.max(SCALE.min, n)) : 100;
    };
    return { phone: size("phone"), tablet: size("tablet"), desktop: size("desktop") };
  };
  const color = (key: "onLight" | "onDark") => {
    const c = v[key];
    return typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : defaultHeadings[key];
  };
  return { main: sizes("main"), section: sizes("section"), onLight: color("onLight"), onDark: color("onDark") };
}

/** The CSS variables that the .title classes in globals.css read. */
export function headingVars(h: Headings): Record<`--${string}`, string> {
  return {
    ...Object.fromEntries(HEADING_LEVELS.flatMap((l) => SCREENS.map((s) => [`--${l}-${s}`, String(h[l][s] / 100)]))),
    "--title-on-light": h.onLight,
    "--title-on-dark": h.onDark,
  };
}

/** WCAG contrast ratio between two #rrggbb colours. */
export function contrast(a: string, b: string) {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
