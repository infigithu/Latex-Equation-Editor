import { useCallback, useSyncExternalStore } from "react";
import { $lang, translate, type Key, type Lang } from "./i18n";

const subscribe = (cb: () => void) => $lang.listen(cb);
const getLang = () => $lang.get();
/** Server-rendered islands are always English; hydrate as English, then switch. */
const getServerLang = (): Lang => "en";

export function useT() {
  const lang = useSyncExternalStore(subscribe, getLang, getServerLang);
  const t = useCallback((k: Key, vars?: Record<string, string | number>) => translate(lang, k, vars), [lang]);
  return { t, lang };
}
