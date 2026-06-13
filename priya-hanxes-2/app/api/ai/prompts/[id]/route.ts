import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await verifyAuth(request);
    const { id } = await params;
    await prisma.promptTemplate.deleteMany({ where: { id, userId: auth.id } });
    return successResponse({ id }, 'Template deleted');
  } catch (e: any) { return errorResponse(e.message, 500); }
}
