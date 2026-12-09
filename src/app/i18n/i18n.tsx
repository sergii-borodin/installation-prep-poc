"use client";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { copyFor, initialLang, type Copy, type Locale } from "./strings";

type I18nValue = {
  lang: Locale;
  setLang: (lang: Locale) => void;
  copy: Copy;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Locale>(() =>
    initialLang(window.location.search, navigator.language),
  );
  const copy = useMemo(() => copyFor(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = copy.title;
  }, [lang, copy.title]);

  const value = useMemo(() => ({ lang, setLang, copy }), [lang, copy]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n must be used inside I18nProvider");
  }
  return value;
}
