import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { hasRole } from '@/lib/auth/roles';
import type { UserRole } from '@prisma/client';

/** Resolve the user and assert a minimum role. Throws on failure (caller returns 401/403). */
export async function requireRole(request: NextRequest, min: UserRole) {
  const user = await verifyAuth(request); // throws if unauthenticated
  if (!hasRole(user.role, min)) {
    const err: any = new Error('Insufficient permissions');
    err.status = 403;
    throw err;
  }
  return user;
}
