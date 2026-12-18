import type { Messages } from '@/shared/i18n';
import { TOUR_STEPS } from './steps';

/** Driver.js is loaded on demand so first paint never pays for a tour most visits skip. */
export async function startTour(t: Messages['tour']) {
  const { driver } = await import('driver.js');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // A step whose element is not on screen is dropped rather than shown pointing at nothing.
  const steps = TOUR_STEPS.flatMap((step, index) => {
    const target = document.querySelector<HTMLElement>(step.selector);
    if (!target) return [];
    // On a narrow screen the values grid is one tall column: spotlight only its first field,
    // so the popover has room and does not cover the fields it is describing.
    const element =
      step.id === 'values' && window.innerWidth < 640 && target.firstElementChild ? target.firstElementChild : target;
    return [{ element, popover: { title: t.steps[index].title, description: t.steps[index].body, side: step.side } }];
  });
  if (steps.length === 0) return;

  driver({
    steps,
    animate: !reduced,
    smoothScroll: !reduced,
    overlayOpacity: 0.6,
    stagePadding: 8,
    stageRadius: 12,
    popoverClass: 'rentlens-tour',
    showProgress: true,
    showButtons: ['next', 'previous', 'close'],
    nextBtnText: t.next,
    prevBtnText: t.prev,
    doneBtnText: t.done,
    onPopoverRender: (popover, { state }) => {
      popover.progress.textContent = t.progress((state.activeIndex ?? 0) + 1, steps.length);
      popover.closeButton.textContent = t.skip;
    },
  }).drive();
}
