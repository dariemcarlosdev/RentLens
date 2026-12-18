'use client';

import { useI18n } from '@/shared/i18n';

interface Props {
  onStart: () => void;
  onDismiss: () => void;
}

/** Non-blocking first-visit invitation: the user opts in to the tour instead of being interrupted by it. */
export function TourInvite({ onStart, onDismiss }: Props) {
  const { t } = useI18n();
  const m = t.tour;
  return (
    <section
      aria-labelledby="tour-invite-title"
      className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg border border-line-strong border-l-2 border-l-brass bg-surface px-4 py-3 sm:px-5"
    >
      <div className="min-w-0">
        <h2 id="tour-invite-title" className="font-display text-base font-semibold tracking-tight">
          {m.inviteTitle}
        </h2>
        <p className="mt-0.5 text-sm text-muted">{m.inviteBody}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={onDismiss} className="btn h-11 px-4 text-sm font-medium">
          {m.dismiss}
        </button>
        <button type="button" onClick={onStart} className="btn btn-primary h-11 px-4 text-sm font-medium">
          {m.start}
        </button>
      </div>
    </section>
  );
}
