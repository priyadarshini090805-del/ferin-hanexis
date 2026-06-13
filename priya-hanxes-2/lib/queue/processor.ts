import { prisma } from '@/lib/prisma';
import { WorkflowRuntimeService } from '@/lib/services/workflow-runtime.service';

const MAX_ATTEMPTS = 3;

/** Parse the JSON job payload stored on a PublishingQueue row (in errorMessage). */
function parsePayload(row: { errorMessage: string | null; scheduledContentId: string }): any {
  try { if (row.errorMessage) return JSON.parse(row.errorMessage); } catch { /* noop */ }
  // Fall back to the encoded scheduledContentId, e.g. "outreach:campaignId:leadId"
  const parts = row.scheduledContentId.split(':');
  if (parts[0] === 'outreach' && parts[2]) return { campaignId: parts[1], leadId: parts[2] };
  if (parts[0] === 'followup' && parts[1]) return { campaignLeadId: parts[1] };
  return {};
}

/**
 * Drains the outreach / followup / workflow job queue (PublishingQueue rows whose
 * platform is not a social network). This is what makes campaign + workflow execution
 * actually RUN. Called every minute by /api/cron/process-scheduled.
 */
export async function processJobQueue(limit = 20) {
  const now = new Date();
  const rows = await prisma.publishingQueue.findMany({
    where: {
      status: 'pending',
      platform: { in: ['outreach', 'followup', 'workflow', 'notification'] },
      OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
    },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });

  const results: any[] = [];
  for (const row of rows) {
    // claim
    await prisma.publishingQueue.update({ where: { id: row.id }, data: { status: 'processing', lastAttemptAt: now } }).catch(() => null);
    try {
      const data = parsePayload(row);
      await runJob(row.platform, data);
      await prisma.publishingQueue.update({ where: { id: row.id }, data: { status: 'published' } });
      results.push({ id: row.id, status: 'done' });
    } catch (e: any) {
      const attempts = (row.attemptCount || 0) + 1;
      const failed = attempts >= MAX_ATTEMPTS;
      await prisma.publishingQueue.update({
        where: { id: row.id },
        data: {
          status: failed ? 'failed' : 'pending',
          attemptCount: attempts,
          nextRetryAt: failed ? null : new Date(Date.now() + 5 * 60 * 1000),
          errorMessage: row.errorMessage, // preserve payload for retry
        },
      }).catch(() => null);
      results.push({ id: row.id, status: failed ? 'failed' : 'retry', error: e?.message });
    }
  }
  return results;
}

async function runJob(platform: string, data: any) {
  // Resume a paused workflow execution (real delayed follow-up).
  if (platform === 'workflow' && data.executionId) {
    await WorkflowRuntimeService.resumeWorkflow(data.executionId);
    return;
  }

  // Followup: store + mark a single campaign lead's message as sent.
  if (platform === 'followup' && data.campaignLeadId) {
    const cl = await prisma.campaignLead.findUnique({ where: { id: data.campaignLeadId } });
    if (!cl) return;
    await prisma.scheduledMessage.create({
      data: { campaignLeadId: cl.id, leadId: cl.leadId, messageContent: data.message || 'Follow-up', scheduledFor: new Date(), sentAt: new Date() },
    });
    await prisma.campaignLead.update({ where: { id: cl.id }, data: { status: 'SENT', sentAt: new Date() } }).catch(() => null);
    return;
  }

  // Per-lead workflow execution.
  if (data.campaignId && data.leadId) {
    const campaign = await prisma.campaign.findUnique({ where: { id: data.campaignId }, select: { workflowId: true } });
    const workflowId = data.workflowId || campaign?.workflowId;
    if (!workflowId) throw new Error('No workflow attached to campaign');
    await WorkflowRuntimeService.executeWorkflow(data.campaignId, data.leadId, workflowId);
    return;
  }

  // Campaign-level start/resume: fan out to each pending lead.
  if (data.campaignId && !data.leadId) {
    const campaign = await prisma.campaign.findUnique({
      where: { id: data.campaignId },
      include: { leads: { where: { status: { in: ['PENDING'] } }, take: 100 } },
    });
    if (!campaign?.workflowId) throw new Error('Campaign has no workflow');
    for (const cl of campaign.leads) {
      await WorkflowRuntimeService.executeWorkflow(campaign.id, cl.leadId, campaign.workflowId).catch(() => null);
    }
    // refresh campaign counters
    const sent = await prisma.campaignLead.count({ where: { campaignId: campaign.id, sentAt: { not: null } } });
    await prisma.campaign.update({ where: { id: campaign.id }, data: { sentCount: sent } }).catch(() => null);
    return;
  }
}
