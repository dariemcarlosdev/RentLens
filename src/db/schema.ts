import { boolean, doublePrecision, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// Shared by scenarios and the single calculator_state row. Mirrors CalculatorState in features/state/schema.ts.
const calculatorColumns = {
  propType: text('prop_type', { enum: ['complex', 'condo'] }).notNull(),
  leaseMonths: integer('lease_months').notNull(),
  moveInDate: text('move_in_date').notNull(), // YYYY-MM-DD
  paysDoubleRent: boolean('pays_double_rent').notNull().default(true),
  prorateEntryMonth: boolean('prorate_entry_month').notNull().default(true),
  baseRentUsd: doublePrecision('base_rent_usd').notNull(),
  freeMonths: doublePrecision('free_months').notNull(),
  addMonthlyFeesUsd: doublePrecision('add_monthly_fees_usd').notNull(),
  appFeeUsd: doublePrecision('app_fee_usd').notNull(),
  adminFeeUsd: doublePrecision('admin_fee_usd').notNull(),
  moveInFeesUsd: doublePrecision('move_in_fees_usd').notNull(),
  physicalMoveUsd: doublePrecision('physical_move_usd').notNull(),
  // Informational unit details (nullable sqft: existing rows have no size).
  sqft: integer('sqft'),
  beds: integer('beds').notNull().default(1),
  baths: doublePrecision('baths').notNull().default(1),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

export const scenarios = pgTable('scenarios', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  isReference: boolean('is_reference').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  ...calculatorColumns,
});

export const calculatorState = pgTable('calculator_state', {
  id: text('id').primaryKey(), // always STATE_ROW_ID
  // Palmetto Place baseline (editable in settings); defaults mirror PALMETTO_RENEWAL / PALMETTO_UTILITIES.
  palmettoRenewalUsd: doublePrecision('palmetto_renewal_usd').notNull().default(1936.61),
  palmettoUtilitiesUsd: doublePrecision('palmetto_utilities_usd').notNull().default(160),
  palmettoRefundUsd: doublePrecision('palmetto_refund_usd').notNull().default(1700),
  palmettoSqft: integer('palmetto_sqft').notNull().default(700),
  palmettoLeaseEndDate: text('palmetto_lease_end_date').notNull().default('2027-03-01'), // YYYY-MM-DD
  palmettoName: text('palmetto_name').notNull().default('Palmetto Place'),
  locale: text('locale', { enum: ['es', 'en'] }).notNull().default('es'), // UI language
  tourSeen: boolean('tour_seen').notNull().default(false), // first-run tour accepted/dismissed
  ...calculatorColumns,
});

export const STATE_ROW_ID = 'default';
