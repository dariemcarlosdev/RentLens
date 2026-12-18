import { MIN_REAL_MONTHLY_GAIN_USD, type CalculatorInput, type CalculatorResult } from '@/features/calculation/calculator';
import { formatMonth, formatSignedUsd, formatUsd } from '@/shared/format';
import { getVerdict, type VerdictTier } from '@/features/verdict/verdict';
import { useI18n } from '@/shared/i18n';

// Full class strings so Tailwind can see them at build time.
const SURFACE: Record<VerdictTier, string> = {
  yes: 'border-line-strong bg-surface',
  marginal: 'border-line-strong bg-surface',
  no: 'border-line-strong bg-surface',
};
const TONE_WASH: Record<VerdictTier, string> = { yes: 'bg-yes-wash', marginal: 'bg-marginal-wash', no: 'bg-no-wash' };
const TONE_TEXT: Record<VerdictTier, string> = { yes: 'text-yes', marginal: 'text-marginal', no: 'text-no' };
const TONE_DOT: Record<VerdictTier, string> = { yes: 'bg-yes', marginal: 'bg-marginal', no: 'bg-no' };

interface RuleProps {
  label: string;
  value: string;
  passed: boolean;
  /** 0..1 filled share of the track. */
  fill: number;
  /** 0..1 position of the pass/fail threshold on the track. */
  limit: number;
}

function Rule({ label, value, passed, fill, limit }: RuleProps) {
  const { t } = useI18n();
  return (
    <li>
      <div className="flex items-start justify-between gap-3 text-sm">
        <span className="flex items-start gap-2 text-fg">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className={`mt-0.5 h-4 w-4 shrink-0 ${passed ? 'text-yes' : 'text-no'}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {passed ? <path d="M3.5 8.5l3 3 6-7" /> : <path d="M4 4l8 8M12 4l-8 8" />}
          </svg>
          <span>
            {label}
            <span className="sr-only">{passed ? t.hero.pass : t.hero.fail}</span>
          </span>
        </span>
        <span className="shrink-0 font-medium tabular-nums">{value}</span>
      </div>
      <div className="relative mt-2 h-1.5 rounded-full bg-fg/10" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${passed ? 'bg-yes' : 'bg-no'}`}
          style={{ width: `${Math.max(0, Math.min(1, fill)) * 100}%` }}
        />
        <span className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-fg" style={{ left: `calc(${limit * 100}% - 1px)` }} />
      </div>
    </li>
  );
}

export function VerdictHero({ result, input, baselineName }: { result: CalculatorResult; input: CalculatorInput; baselineName: string }) {
  const { t } = useI18n();
  const verdict = getVerdict(result, input, baselineName, t.verdict);
  const { leaseMonths } = input;
  const { netMonthlyReal, netTerm, sunkCost, beMonth } = result;

  const maxBreakEven = leaseMonths / 2;
  const recovers = Number.isFinite(beMonth);
  const gainPassed = netMonthlyReal >= MIN_REAL_MONTHLY_GAIN_USD;
  const breakEvenPassed = recovers && beMonth <= maxBreakEven;

  return (
    <section data-tour="verdict" aria-labelledby="verdict-title" className={`rounded-2xl border p-5 sm:p-6 ${SURFACE[verdict.tier]}`}>
      <p className={`inline-flex items-center gap-2 rounded-full ${TONE_WASH[verdict.tier]} px-2.5 py-1 text-[13px] font-medium ${TONE_TEXT[verdict.tier]}`}>
        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${TONE_DOT[verdict.tier]}`} />
        {verdict.badge}
      </p>

      <h2 id="verdict-title" className="mt-3 max-w-[24ch] font-display text-2xl font-semibold leading-[1.15] tracking-tight text-fg sm:text-3xl">
        {verdict.title}
      </h2>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-brass pt-5">
        <div>
          <p className="text-sm text-muted">{t.hero.gain}</p>
          <p className={`mt-1 font-display font-semibold tabular-nums leading-none tracking-tight ${TONE_TEXT[verdict.tier]}`}>
            <span className="text-5xl sm:text-6xl">{formatSignedUsd(netMonthlyReal)}</span>
            <span className="ml-1.5 text-lg font-medium text-muted">{t.hero.perMonth}</span>
          </p>
        </div>
        <dl className="flex gap-6 text-sm">
          <div>
            <dt className="text-muted">{t.hero.netInMonths(leaseMonths)}</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{formatSignedUsd(netTerm)}</dd>
          </div>
          <div>
            <dt className="text-muted">{t.hero.sunk}</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{formatUsd(sunkCost)}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted">{verdict.detail}</p>

      <div className="mt-5 border-t border-fg/10 pt-4">
        <h3 className="text-[13px] font-medium text-muted">{t.hero.rulesTitle}</h3>
        <ul className="mt-3 space-y-4">
          <Rule
            label={t.hero.ruleGain(formatUsd(MIN_REAL_MONTHLY_GAIN_USD))}
            value={t.hero.ruleGainValue(formatSignedUsd(netMonthlyReal), formatUsd(MIN_REAL_MONTHLY_GAIN_USD))}
            passed={gainPassed}
            fill={netMonthlyReal / MIN_REAL_MONTHLY_GAIN_USD}
            limit={1}
          />
          <Rule
            label={t.hero.ruleBreakEven}
            value={recovers ? t.hero.breakEvenValue(formatMonth(beMonth), formatMonth(maxBreakEven)) : t.hero.neverRecovers}
            passed={breakEvenPassed}
            fill={recovers ? beMonth / leaseMonths : 1}
            limit={0.5}
          />
        </ul>
      </div>
    </section>
  );
}
