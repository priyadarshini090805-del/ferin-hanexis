import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';

/** POST a step. Accepts either flat fields or a legacy { content } object and maps
 *  them onto the real schema (messageTemplate / delayMinutes / condition). */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const payload = await verifyAuth(request);
    const { id } = await params;
    const body = await request.json();
    const c = body.content || {};

    const workflow = await prisma.workflow.findFirst({ where: { id, userId: payload.id } });
    if (!workflow) return errorResponse('Workflow not found', 404);

    const type = body.type || 'MESSAGE';
    const messageTemplate = body.messageTemplate ?? c.message ?? c.messageTemplate ?? null;
    let delayMinutes = body.delayMinutes ?? c.delayMinutes ?? null;
    if (delayMinutes == null && c.delayMs != null) delayMinutes = Math.round(Number(c.delayMs) / 60000);
    const condition = body.condition ?? c.condition ?? null;

    // server-assigned, collision-free step number
    const last = await prisma.workflowStep.findFirst({ where: { workflowId: id }, orderBy: { stepNumber: 'desc' }, select: { stepNumber: true } });
    const stepNumber = (last?.stepNumber ?? 0) + 1;

    const step = await prisma.workflowStep.create({
      data: { workflowId: id, type, stepNumber, messageTemplate, delayMinutes, condition },
    });
    return successResponse(step, 'Step added');
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const payload = await verifyAuth(request);
    const { id } = await params;
    const stepId = request.nextUrl.searchParams.get('stepId');
    if (!stepId) return errorResponse('Missing stepId', 400);
    const workflow = await prisma.workflow.findFirst({ where: { id, userId: payload.id } });
    if (!workflow) return errorResponse('Workflow not found', 404);
    await prisma.workflowStep.deleteMany({ where: { id: stepId, workflowId: id } });
    return successResponse(null, 'Step deleted');
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
