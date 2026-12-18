// Tour order follows the mental flow: configure -> simulate -> compare. Copy lives in `t.tour.steps[i]`, same index.
export const TOUR_STEPS = [
  { id: 'settings', selector: '[data-tour="settings"]', side: 'bottom' },
  { id: 'date', selector: '[data-tour="date"]', side: 'right' },
  { id: 'values', selector: '[data-tour="values"]', side: 'right' },
  { id: 'verdict', selector: '[data-tour="verdict"]', side: 'left' },
  { id: 'chart', selector: '[data-tour="chart"]', side: 'left' },
  { id: 'scenarios', selector: '[data-tour="scenarios"]', side: 'bottom' },
] as const;
