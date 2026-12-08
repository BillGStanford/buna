export const THEME_COOKIE = "buna-theme";
export type Theme = "light" | "dark";
export const parseTheme = (v: string | undefined | null): Theme => (v === "dark" ? "dark" : "light");
