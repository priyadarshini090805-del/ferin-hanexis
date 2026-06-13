import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { ContentService } from '@/lib/services/content.service';
import { z } from 'zod';

const updateScheduleSchema = z.object({
  scheduledFor: z.string().datetime().optional(),
  title: z.string().optional(),
  body: z.string().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAuth(request);
    if (!auth) {
      return errorResponse('Unauthorized', 401);
    }

    const { id } = await params;
    const body = await request.json();
    const data = updateScheduleSchema.parse(body);

    if (data.scheduledFor) {
      const result = await ContentService.rescheduleContent(
        auth.id,
        id,
        new Date(data.scheduledFor)
      );
      return successResponse('Content rescheduled', result);
    }

    return errorResponse('No reschedule data provided', 400);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return errorResponse('Validation error', error.errors, 400);
    }
    console.error('PUT /api/scheduler/:id error:', error);
    return errorResponse(error.message, 500);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAuth(request);
    if (!auth) {
      return errorResponse('Unauthorized', 401);
    }

    const { id } = await params;
    const result = await ContentService.cancelScheduled(auth.id, id);

    return successResponse('Scheduled content cancelled', result);
  } catch (error: any) {
    console.error('DELETE /api/scheduler/:id error:', error);
    return errorResponse(error.message, 500);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Approve a PENDING item for publishing, or reject it.
  try {
    const auth = await verifyAuth(request);
    const { id } = await params;
    const { action } = await request.json().catch(() => ({ action: 'approve' }));
    const { prisma } = await import('@/lib/prisma');
    const item = await prisma.scheduledContent.findFirst({ where: { id, userId: auth.id } });
    if (!item) return errorResponse('Not found', 404);
    if (action === 'publish_now') {
      const updated = await prisma.scheduledContent.update({
        where: { id }, data: { status: 'SCHEDULED' as any, scheduledFor: new Date(Date.now() - 1000), cancelledAt: null },
      });
      return successResponse('Queued to publish on the next cron cycle (within a minute)', updated);
    }
    const status = action === 'reject' ? 'CANCELLED' : 'SCHEDULED';
    const updated = await prisma.scheduledContent.update({
      where: { id }, data: { status: status as any, cancelledAt: action === 'reject' ? new Date() : null },
    });
    return successResponse(action === 'reject' ? 'Rejected' : 'Approved for publishing', updated);
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
