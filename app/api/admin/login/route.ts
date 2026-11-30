import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { createSession } from '@/lib/auth';
import { db } from '@/lib/prisma';

const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) });
export async function POST(req: NextRequest) {
  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'أدخل بريدًا إلكترونيًا وكلمة مرور صحيحين.' }, { status: 400 });
  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.role !== 'ADMIN' || !user.passwordHash || !await bcrypt.compare(password, user.passwordHash)) {
    return NextResponse.json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' }, { status: 401 });
  }
  const token = await createSession(user.email);
  const response = NextResponse.json({ ok: true });
  response.cookies.set('rashfa_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 28800 });
  return response;
}
