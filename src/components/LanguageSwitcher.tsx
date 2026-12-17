import type { SupportedLocale } from '../config';
import { useI18n } from '../i18n/I18nContext';

interface LanguageSwitcherProps {
  readonly compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { locale, locales, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t.nav.languageLabel}
      className="inline-flex items-center gap-1 p-1 rounded-[14px] bg-[var(--color-surface-2)] border border-[var(--color-border)]"
    >
      {locales.map((item) => {
        const active = item.code === locale;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLocale(item.code as SupportedLocale)}
            aria-pressed={active}
            aria-label={item.nativeLabel}
            className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-[10px] text-xs sm:text-sm font-medium transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-subtle)] border border-[var(--color-border)]'
                : 'text-[var(--color-text)]/75 hover:text-[var(--color-text)] hover:bg-[var(--color-hover-bg)] border border-transparent'
            }`}
          >
            {compact ? item.shortLabel : item.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
