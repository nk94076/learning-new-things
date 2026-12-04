import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { hash } from 'bcryptjs';
import { db } from '../../../../lib/db';
import { createSession } from '../../../../lib/auth';
import { credentials } from '../../../../lib/validators';
import { fail } from '../../../../lib/http';
import { rejectCrossOrigin, throttle } from '../../../../lib/request-security';

export async function POST(req: Request) {
  const origin = rejectCrossOrigin(req); if (origin) return origin;
  const limited = await throttle(req, 'register', 5, 3600); if (limited) return limited;
  let input: unknown;
  try { input = await req.json(); } catch { return fail('Invalid JSON'); }
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return fail('Invalid email or password');
  const { email, password } = parsed.data;

  // Validate the session configuration BEFORE creating any database records.
  // A missing or weak secret must never leave an account partially registered.
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    console.error('Registration is unavailable: configure SESSION_SECRET (at least 32 characters).');
    return fail('Registration is temporarily unavailable', 503);
  }

  const client = await db.connect();
  let committed = false;
  try {
    await client.query('BEGIN');
    const passwordHash = await hash(password, 12);
    const user = await client.query(
      'INSERT INTO users(email,password_hash) VALUES($1,$2) RETURNING id,email',
      [email, passwordHash]
    );
    const space = await client.query(
      'INSERT INTO workspaces(name) VALUES($1) RETURNING id',
      [email.split('@')[0] + "'s Team"]
    );
    await client.query(
      'INSERT INTO workspace_members(workspace_id,user_id,role) VALUES($1,$2,$3)',
      [space.rows[0].id, user.rows[0].id, 'owner']
    );

    // Signing happens before COMMIT so failures can safely roll back.
    const token = await createSession(user.rows[0].id);
    await client.query('COMMIT');
    committed = true;

    (await cookies()).set('tc_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 604800
    });

    return NextResponse.json(
      { user: { id: user.rows[0].id, email }, workspaceId: space.rows[0].id },
      { status: 201 }
    );
  } catch (error) {
    if (!committed) {
      try { await client.query('ROLLBACK'); } catch (rollbackError) {
        console.error('Registration transaction rollback failed', rollbackError);
      }
    }
    if ((error as { code?: string }).code === '23505') return fail('Account already exists', 409);
    console.error('Registration failed:', error);
    return fail('Registration failed', 500);
  } finally {
    client.release();
  }
}
