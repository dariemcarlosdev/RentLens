// Client-side fetch helper for the Neon-backed API routes.
export async function request(input: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(input, { ...init, headers: { 'Content-Type': 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
