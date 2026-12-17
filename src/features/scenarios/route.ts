import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { scenarios } from '@/db/schema';
import { DEFAULT_SCENARIOS, scenarioSchema } from '@/features/scenarios/schema';

const serverError = () => NextResponse.json({ error: 'Error del servidor' }, { status: 500 });

function badRequest(issues: unknown) {
  return NextResponse.json({ error: 'Datos inválidos', issues }, { status: 400 });
}

const listScenarios = () => getDb().select().from(scenarios).orderBy(scenarios.createdAt, scenarios.id);

function toScenario(row: Awaited<ReturnType<typeof listScenarios>>[number]) {
  const { createdAt: _createdAt, updatedAt: _updatedAt, ...scenario } = row;
  void _createdAt;
  void _updatedAt;
  return scenario;
}

export async function GET() {
  try {
    let rows = await listScenarios();
    if (rows.length === 0) {
      // Idempotent under races: concurrent first GETs both insert, conflicts are ignored.
      await getDb().insert(scenarios).values([...DEFAULT_SCENARIOS]).onConflictDoNothing();
      rows = await listScenarios();
    }
    return NextResponse.json(rows.map(toScenario));
  } catch (error) {
    console.error('GET /api/scenarios failed', error);
    return serverError();
  }
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = scenarioSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.issues);

  try {
    const { id, ...values } = parsed.data;
    const now = new Date();
    await getDb()
      .insert(scenarios)
      .values({ id, ...values })
      .onConflictDoUpdate({ target: scenarios.id, set: { ...values, updatedAt: now } });
    return NextResponse.json(parsed.data);
  } catch (error) {
    console.error('POST /api/scenarios failed', error);
    return serverError();
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return badRequest([{ message: 'Falta el parámetro id' }]);

  try {
    await getDb().delete(scenarios).where(eq(scenarios.id, id));
    return NextResponse.json({ ok: true }); // idempotent: deleting a missing id is fine
  } catch (error) {
    console.error('DELETE /api/scenarios failed', error);
    return serverError();
  }
}
