'use client';

import { useRef, type KeyboardEvent } from 'react';
import { LOCALES, useI18n, type Locale } from '@/shared/i18n';

interface Props {
  /** Language to show as selected; may lead the app's own locale while a switch is animating. */
  value: Locale;
  onChange: (next: Locale) => void;
  disabled?: boolean;
}

/**
 * Two-option language switch: one tap flips it, the thumb glides to the other code.
 * Radio semantics (one tab stop, arrows move and select); each option carries its own `lang`
 * so screen readers pronounce "Español" and "English" correctly.
 */
export function LanguageToggle({ value, onChange, disabled }: Props) {
  const { t } = useI18n();
  const refs = useRef<Record<Locale, HTMLButtonElement | null>>({ es: null, en: null });
  const index = LOCALES.indexOf(value);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = LOCALES[(index + step + LOCALES.length) % LOCALES.length];
    onChange(next);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={t.language.label}
      onKeyDown={onKeyDown}
      className="relative inline-flex h-11 shrink-0 items-center rounded-lg border border-line-strong bg-surface p-[3px] transition-colors hover:border-fg has-[:disabled]:opacity-50 has-[:disabled]:hover:border-line-strong"
    >
      <span
        aria-hidden="true"
        className="absolute left-[3px] top-[3px] h-[calc(100%-6px)] w-[calc(50%-3px)] rounded-md bg-fg shadow-[0_1px_2px_rgb(14_18_23/0.25)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {LOCALES.map((locale) => {
        const selected = locale === value;
        return (
          <button
            key={locale}
            ref={(node) => {
              refs.current[locale] = node;
            }}
            type="button"
            role="radio"
            lang={locale}
            aria-checked={selected}
            aria-label={t.language[locale]}
            title={t.language[locale]}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            onClick={() => !selected && onChange(locale)}
            className={`relative z-10 h-full w-10 rounded-md text-[13px] font-semibold tracking-wide transition-colors duration-200 ${
              selected ? 'text-white' : 'text-muted hover:text-fg'
            }`}
          >
            {locale.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
