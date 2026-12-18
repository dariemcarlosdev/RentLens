'use client';

import { createContext, useContext } from 'react';
import { DEFAULT_LOCALE, messages, type Locale, type Messages } from './messages';

export { LOCALES, DEFAULT_LOCALE, isLocale, messages, type Locale, type Messages } from './messages';

interface I18n {
  locale: Locale;
  t: Messages;
}

/** Default value = Spanish, so a component rendered outside the provider (tests, stories) still reads. */
const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, t: messages[DEFAULT_LOCALE] });

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <I18nContext value={{ locale, t: messages[locale] }}>{children}</I18nContext>;
}

export const useI18n = () => useContext(I18nContext);
