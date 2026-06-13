import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';
import { aiService } from '@/lib/ai/service';

/**
 * POST /api/outreach/send — queue an outreach message for a lead.
 * Plan Module 4 "Outreach APIs". Messages enter the APPROVAL queue
 * (approvalStatus=PENDING_APPROVAL) and are only dispatched once approved.
 * Body: { leadId, content?, messageType?, channel?, tone?, length?, productName?, valueProposition?, generate? }
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const body = await request.json();
    const { leadId, content, generate } = body;
    if (!leadId) return errorResponse('leadId is required', 400);

    const lead = await prisma.lead.findFirst({ where: { id: leadId, userId: auth.id }, include: { tags: true } });
    if (!lead) return errorResponse('Lead not found', 404);

    let messageContent = content as string | undefined;
    let tokensUsed = 0;

    // Generate with AI when no content supplied (or generate=true).
    if (!messageContent || generate) {
      const result = await aiService.generateMessage(
        auth.id, leadId,
        (body.messageType || 'CONNECTION_MESSAGE'),
        (body.tone || 'PROFESSIONAL'),
        (body.length || 'SHORT'),
        { firstName: lead.firstName, lastName: lead.lastName, company: lead.company || undefined, jobTitle: lead.jobTitle || undefined, notes: lead.notes || undefined, tags: lead.tags.map(t => t.name) },
        body.productName || 'our solution',
        body.valueProposition || 'help you grow',
      );
      if (!result.success) return errorResponse(result.error || 'Generation failed', 500);
      messageContent = result.message;
      tokensUsed = result.tokensUsed;
    }

    const msg = await prisma.scheduledMessage.create({
      data: {
        userId: auth.id,
        leadId,
        messageType: body.messageType || 'CONNECTION_MESSAGE',
        channel: body.channel || (lead.linkedinUrl ? 'linkedin' : 'email'),
        messageContent: messageContent!,
        scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : new Date(),
        approvalStatus: 'PENDING_APPROVAL',
      },
    });

    await prisma.leadActivity.create({
      data: { leadId, activityType: 'NOTE_ADDED', description: 'Outreach message drafted — awaiting approval' },
    }).catch(() => null);
    await prisma.notification.create({
      data: { userId: auth.id, type: 'OUTREACH_READY', title: `Approve message for ${lead.firstName} ${lead.lastName}`, body: messageContent!.slice(0, 300), link: '/dashboard/outreach' },
    }).catch(() => null);

    return successResponse({ id: msg.id, content: messageContent, approvalStatus: msg.approvalStatus, tokensUsed }, 'Outreach drafted — pending approval');
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
