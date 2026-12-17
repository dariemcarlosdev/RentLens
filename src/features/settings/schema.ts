// Current-lease baseline: a real-world fact shared by every scenario, so it lives only in the current state.
import { z } from 'zod';
import {
  DEFAULT_PROPERTY_NAME,
  PALMETTO_REFUND,
  PALMETTO_RENEWAL,
  PALMETTO_SQFT,
  PALMETTO_UTILITIES,
} from '@/features/calculation/calculator';
import { MAX_NAME_LENGTH, money, sqft } from '@/shared/validation';

export const baselineShape = {
  palmettoRenewalUsd: money.default(PALMETTO_RENEWAL),
  palmettoUtilitiesUsd: money.default(PALMETTO_UTILITIES),
  palmettoRefundUsd: money.default(PALMETTO_REFUND),
  palmettoSqft: sqft.default(PALMETTO_SQFT),
  palmettoName: z.string().trim().min(1).max(MAX_NAME_LENGTH).default(DEFAULT_PROPERTY_NAME),
};

export type Baseline = z.infer<z.ZodObject<typeof baselineShape>>;
/** Numeric part of the baseline: all that ranking and overlays need. */
export type PriceBaseline = Pick<Baseline, 'palmettoRenewalUsd' | 'palmettoUtilitiesUsd' | 'palmettoSqft'>;
