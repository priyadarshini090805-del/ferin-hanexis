import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';

/** GET /api/activities — the user's unified activity feed. */
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const type = request.nextUrl.searchParams.get('type') || undefined;
    const limit = Math.min(100, parseInt(request.nextUrl.searchParams.get('limit') || '30', 10));
    const items = await prisma.activity.findMany({
      where: { userId: auth.id, ...(type ? { type } : {}) },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return successResponse(items);
  } catch (e: any) {
    return errorResponse(e.message, 500);
  }
}
