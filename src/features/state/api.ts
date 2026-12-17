// Client-side fetch helpers for /api/state.
import { request } from '@/shared/http';
import { stateSchema, type CalculatorState } from './schema';

export async function fetchState(): Promise<CalculatorState | null> {
  const parsed = stateSchema.safeParse(await request('/api/state'));
  return parsed.success ? parsed.data : null;
}

export async function saveState(state: CalculatorState, signal?: AbortSignal): Promise<void> {
  await request('/api/state', { method: 'PUT', body: JSON.stringify(state), signal });
}
