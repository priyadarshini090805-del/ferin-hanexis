import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';

/** GET /api/outreach/history — outreach messages for the current user. ?status=PENDING_APPROVAL|APPROVED|SENT */
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const status = request.nextUrl.searchParams.get('status') || undefined;
    const page = parseInt(request.nextUrl.searchParams.get('page') || '1', 10);
    const pageSize = Math.min(100, parseInt(request.nextUrl.searchParams.get('pageSize') || '25', 10));

    const where: any = { OR: [{ userId: auth.id }, { lead: { userId: auth.id } }] };
    if (status) where.approvalStatus = status;

    const [items, total] = await Promise.all([
      prisma.scheduledMessage.findMany({
        where,
        include: { lead: { select: { id: true, firstName: true, lastName: true, company: true, status: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.scheduledMessage.count({ where }),
    ]);
    return successResponse({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
