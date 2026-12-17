import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { calculatorState, STATE_ROW_ID } from '@/db/schema';
import { stateSchema } from '@/features/state/schema';

export async function GET() {
  try {
    const [row] = await getDb().select().from(calculatorState).where(eq(calculatorState.id, STATE_ROW_ID));
    if (!row) return NextResponse.json(null); // client falls back to its own defaults
    const { id: _id, updatedAt: _updatedAt, ...state } = row;
    void _id;
    void _updatedAt;
    return NextResponse.json(state);
  } catch (error) {
    console.error('GET /api/state failed', error);
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = stateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    await getDb()
      .insert(calculatorState)
      .values({ id: STATE_ROW_ID, ...parsed.data })
      .onConflictDoUpdate({ target: calculatorState.id, set: { ...parsed.data, updatedAt: new Date() } });
    return NextResponse.json(parsed.data);
  } catch (error) {
    console.error('PUT /api/state failed', error);
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}
