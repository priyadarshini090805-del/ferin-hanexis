import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guard';
import { createAuditLog, AuditAction } from '@/lib/security/audit';

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'SALES', 'USER'];

/** PATCH /api/users/[id] — admin: change role / active status. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(request, 'ADMIN');
    const { id } = await params;
    const body = await request.json();
    const data: any = {};
    if (body.role) {
      if (!ROLES.includes(body.role)) return errorResponse('Invalid role', 400);
      data.role = body.role;
    }
    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
    if (Object.keys(data).length === 0) return errorResponse('Nothing to update', 400);

    if (id === admin.id && data.role && data.role !== admin.role) {
      return errorResponse('You cannot change your own role', 400);
    }
    const updated = await prisma.user.update({
      where: { id }, data,
      select: { id: true, email: true, role: true, isActive: true },
    });
    await createAuditLog({ userId: admin.id, action: AuditAction.ROLE_CHANGE, entityType: 'User', entityId: id, newValue: JSON.stringify(data), request });
    return successResponse(updated, 'User updated');
  } catch (e: any) {
    return errorResponse(e.message, e.status || 500);
  }
}

/** DELETE /api/users/[id] — admin: deactivate a user (soft). */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(request, 'ADMIN');
    const { id } = await params;
    if (id === admin.id) return errorResponse('You cannot deactivate yourself', 400);
    await prisma.user.update({ where: { id }, data: { isActive: false } });
    await prisma.session.deleteMany({ where: { userId: id } }).catch(() => null);
    return successResponse({ id }, 'User deactivated');
  } catch (e: any) {
    return errorResponse(e.message, e.status || 500);
  }
}
