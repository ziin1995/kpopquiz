'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translate, errKey, type Key, type Lang } from '@/lib/i18n';

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
  te: (e: unknown) => string;
};
const LangCtx = createContext<Ctx | null>(null);
const STORE = 'kq_lang';

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORE); } catch { /* storage unavailable */ }
    const initial: Lang = saved === 'ko' || saved === 'en'
      ? saved
      : (navigator.language || '').toLowerCase().startsWith('ko') ? 'ko' : 'en';
    setLangState(initial);
  }, []);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(STORE, l); } catch { /* ignore */ }
  }, []);

  const t = useCallback((key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  const te = useCallback((e: unknown) => {
    const msg = e instanceof Error ? e.message
      : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message)
      : String(e);
    return translate(lang, errKey(msg));
  }, [lang]);

  return <LangCtx.Provider value={{ lang, setLang, t, te }}>{children}</LangCtx.Provider>;
}

export function useLang(): Ctx {
  const c = useContext(LangCtx);
  if (!c) throw new Error('LangProvider missing');
  return c;
}
