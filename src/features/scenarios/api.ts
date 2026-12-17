// Client-side fetch helpers for /api/scenarios.
import { z } from 'zod';
import { request } from '@/shared/http';
import { scenarioSchema, type Scenario } from './schema';

export async function fetchScenarios(): Promise<Scenario[]> {
  return z.array(scenarioSchema).parse(await request('/api/scenarios'));
}

export async function saveScenario(scenario: Scenario): Promise<void> {
  await request('/api/scenarios', { method: 'POST', body: JSON.stringify(scenario) });
}

export async function deleteScenario(id: string): Promise<void> {
  await request(`/api/scenarios?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}
