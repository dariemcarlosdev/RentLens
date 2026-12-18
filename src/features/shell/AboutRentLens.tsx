"use client";

import { useI18n } from "@/shared/i18n";

type Props = {
  /** Saved baseline property name; null while the saved state is still loading. */
  baselineName: string | null;
};

export function AboutRentLens({ baselineName }: Props) {
  const { t } = useI18n();
  const a = t.about;
  const property = baselineName ?? a.currentProperty;

  return (
    <aside
      aria-labelledby="about-rentlens"
      className="mb-8 overflow-hidden rounded-lg border border-line-strong border-t-2 border-t-brass bg-surface"
    >
      <div className="grid gap-8 px-5 py-7 sm:px-8 sm:py-9 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div>
          <h2
            id="about-rentlens"
            className="font-display text-2xl font-bold tracking-tight text-fg text-balance sm:text-3xl"
          >
            {a.title}
          </h2>
          <p className="mt-3 max-w-prose text-lg font-medium leading-snug text-fg text-pretty">
            {a.leadPre}{" "}
            <span className="break-words underline decoration-brass decoration-2 underline-offset-4">
              {property}
            </span>{" "}
            {a.leadPost}
          </p>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-muted text-pretty">
            {a.body(baselineName)}
          </p>
        </div>

        <dl className="divide-y divide-line self-center">
          {a.benefits.map((benefit) => (
            <div key={benefit.title} className="py-4 first:pt-0 last:pb-0">
              <dt className="text-base font-semibold text-fg">{benefit.title}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted">
                {benefit.body}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="border-t border-line bg-surface-2 px-5 py-3 text-sm text-muted sm:px-8">
        {a.footer}
      </p>
    </aside>
  );
}
