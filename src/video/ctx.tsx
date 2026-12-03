// Language, numbers and formatting shared by the video and the cards.
import React, { createContext, useContext } from "react";
import { locales, text, type Text } from "./i18n";
import type { Lang, Stats } from "./types";

export type Ctx = { t: Text; stats: Stats; locale: string; fmt: (n: number, dec?: number) => string };
const C = createContext<Ctx>(null as unknown as Ctx);
export const useC = () => useContext(C);

export const WrappedProvider: React.FC<{ lang: Lang; stats: Stats; children: React.ReactNode }> = ({ lang, stats, children }) => {
  const locale = locales[lang];
  const fmt = (n: number, dec = 0) => n.toLocaleString(locale, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return <C.Provider value={{ t: text[lang], stats, locale, fmt }}>{children}</C.Provider>;
};

export const dateLabel = (iso: string, months: string[]) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${months[m - 1]}`;
};
