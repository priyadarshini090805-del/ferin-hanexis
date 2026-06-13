import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guard';

/** GET /api/users — admin: list users with search + pagination. */
export async function GET(request: NextRequest) {
  try {
    await requireRole(request, 'ADMIN');
    const q = request.nextUrl.searchParams.get('search') || '';
    const page = parseInt(request.nextUrl.searchParams.get('page') || '1', 10);
    const pageSize = Math.min(100, parseInt(request.nextUrl.searchParams.get('pageSize') || '25', 10));
    const where: any = q
      ? { OR: [{ email: { contains: q, mode: 'insensitive' } }, { firstName: { contains: q, mode: 'insensitive' } }, { lastName: { contains: q, mode: 'insensitive' } }] }
      : {};
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
        select: { id: true, firstName: true, lastName: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
      }),
      prisma.user.count({ where }),
    ]);
    return successResponse({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
  } catch (e: any) {
    return errorResponse(e.message, e.status || 500);
  }
}
