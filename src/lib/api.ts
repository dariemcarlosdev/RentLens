// Client-side fetch helpers for the Neon-backed API routes.
import { z } from 'zod';
import { scenarioSchema, stateSchema, type CalculatorState, type Scenario } from './schemas';

async function request(input: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(input, { ...init, headers: { 'Content-Type': 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchState(): Promise<CalculatorState | null> {
  const parsed = stateSchema.safeParse(await request('/api/state'));
  return parsed.success ? parsed.data : null;
}

export async function saveState(state: CalculatorState, signal?: AbortSignal): Promise<void> {
  await request('/api/state', { method: 'PUT', body: JSON.stringify(state), signal });
}

export async function fetchScenarios(): Promise<Scenario[]> {
  return z.array(scenarioSchema).parse(await request('/api/scenarios'));
}

export async function saveScenario(scenario: Scenario): Promise<void> {
  await request('/api/scenarios', { method: 'POST', body: JSON.stringify(scenario) });
}

export async function deleteScenario(id: string): Promise<void> {
  await request(`/api/scenarios?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}
