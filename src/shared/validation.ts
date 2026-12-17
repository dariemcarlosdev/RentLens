// Zod primitives shared by every feature schema. No React/DB imports.
import { z } from 'zod';

const MAX_MONEY_USD = 100_000;
const MAX_SQFT = 5000;
export const MAX_NAME_LENGTH = 40;

export const money = z.number().finite().min(0).max(MAX_MONEY_USD);
export const sqft = z.number().int().min(1).max(MAX_SQFT);
