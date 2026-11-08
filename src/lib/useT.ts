import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { $dictVersion, $lang, translate, type Key, type Lang } from "./i18n";

/** Server-rendered islands get their language from the page via this context. */
export const LangContext = createContext<Lang | null>(null);

const subscribe = (cb: () => void) => {
  const a = $lang.listen(cb);
  const b = $dictVersion.listen(cb);
  return () => { a(); b(); };
};
const getVersion = () => $dictVersion.get();

export function useT() {
  const fromPage = useContext(LangContext);
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const lang = fromPage ?? $lang.get();
  const t = useCallback((k: Key, vars?: Record<string, string | number>) => translate(lang, k, vars), [lang]);
  return { t, lang };
}
