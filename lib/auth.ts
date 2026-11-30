import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
const configuredSecret = process.env.AUTH_SECRET;
if (process.env.NODE_ENV === 'production' && (!configuredSecret || configuredSecret.length < 32)) {
  throw new Error('AUTH_SECRET must be configured with at least 32 characters in production.');
}
const secret = new TextEncoder().encode(configuredSecret || 'development-only-secret-change-before-deploy-123456');
export async function createSession(email: string) { return new SignJWT({ email, role: 'ADMIN' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('8h').sign(secret); }
export async function isAdmin() { const token = (await cookies()).get('rashfa_session')?.value; if (!token) return false; try { const { payload } = await jwtVerify(token, secret); return payload.role === 'ADMIN'; } catch { return false; } }
