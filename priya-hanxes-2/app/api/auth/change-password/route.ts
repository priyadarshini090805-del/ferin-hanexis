import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';
import { verifyPassword, hashPassword } from '@/lib/auth/crypto';
import { createAuditLog, AuditAction } from '@/lib/security/audit';

/** POST /api/auth/change-password — authenticated user changes their own password. */
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const { currentPassword, newPassword } = await request.json();
    if (!newPassword || newPassword.length < 8) return errorResponse('New password must be at least 8 characters', 400);

    const user = await prisma.user.findUnique({ where: { id: auth.id } });
    if (!user) return errorResponse('User not found', 404);

    // Users created via OAuth have no password yet — allow setting one without current.
    if (user.passwordHash) {
      const ok = await verifyPassword(currentPassword || '', user.passwordHash);
      if (!ok) return errorResponse('Current password is incorrect', 400);
    }
    await prisma.user.update({ where: { id: auth.id }, data: { passwordHash: await hashPassword(newPassword) } });
    await prisma.session.deleteMany({ where: { userId: auth.id } }).catch(() => null); // force re-login elsewhere
    await createAuditLog({ userId: auth.id, action: AuditAction.PASSWORD_CHANGE, entityType: 'User', entityId: auth.id, request });
    return successResponse({ ok: true }, 'Password updated');
  } catch (e: any) {
    return errorResponse(e.message, 500);
  }
}
