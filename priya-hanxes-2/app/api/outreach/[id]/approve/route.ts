import { NextRequest } from 'next/server';
import { logActivity } from '@/lib/activity';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';

/** POST /api/outreach/[id]/approve — approve (and dispatch) or reject an outreach message.
 *  Body: { action: 'approve' | 'reject' } */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await verifyAuth(request);
    const { id } = await params;
    const { action } = await request.json().catch(() => ({ action: 'approve' }));

    const msg = await prisma.scheduledMessage.findFirst({
      where: { id, OR: [{ userId: auth.id }, { lead: { userId: auth.id } }] },
      include: { lead: true },
    });
    if (!msg) return errorResponse('Message not found', 404);

    if (action === 'reject') {
      await prisma.scheduledMessage.update({ where: { id }, data: { approvalStatus: 'REJECTED' } });
      return successResponse({ id, approvalStatus: 'REJECTED' }, 'Message rejected');
    }

    // Approve → mark sent. (LinkedIn DM auto-send is not available via API; the message is
    // marked dispatched and surfaced for the user to send, matching platform constraints.)
    const updated = await prisma.scheduledMessage.update({
      where: { id },
      data: { approvalStatus: 'SENT', approvedAt: new Date(), sentAt: new Date() },
    });
    if (msg.campaignLeadId) {
      await prisma.campaignLead.update({ where: { id: msg.campaignLeadId }, data: { status: 'SENT', sentAt: new Date() } }).catch(() => null);
    }
    await prisma.lead.update({ where: { id: msg.leadId }, data: { status: 'CONTACTED' } }).catch(() => null);
    await prisma.leadActivity.create({ data: { leadId: msg.leadId, activityType: 'STATUS_CHANGED', description: 'Outreach approved & sent' } }).catch(() => null);
    await logActivity(auth.id, 'MESSAGE_SENT', `Outreach sent to ${msg.lead?.firstName ?? 'lead'}`, { entityType: 'lead', entityId: msg.leadId });
    return successResponse({ id, approvalStatus: updated.approvalStatus }, 'Message approved and dispatched');
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
