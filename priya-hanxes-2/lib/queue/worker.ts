/**
 * Standalone queue worker / scheduler for container hosts (Railway, Fly, a VM) —
 * the part Vercel Cron handles in the serverless deploy.
 *
 *   npm run worker
 *
 * Two modes:
 *  - polling (default): every 60s publishes due content + drains the DB job queue.
 *    Covers all 3 plan use cases (follow-up reminders, content scheduling, notifications)
 *    without Redis.
 *  - bullmq (QUEUE_DRIVER=bullmq + REDIS_URL): real BullMQ workers for follow-up/outreach/
 *    notification jobs, plus a 60s content-publish tick.
 */
import { isBullMQ } from '@/lib/queue/bullmq';
import { processJobQueue } from '@/lib/queue/processor';
import { publishDueContent } from '@/lib/services/publisher';
import { WorkflowRuntimeService } from '@/lib/services/workflow-runtime.service';
import { prisma } from '@/lib/prisma';

async function runFollowup(d: any) {
  if (d?.executionId) return WorkflowRuntimeService.resumeWorkflow(d.executionId);
  if (d?.campaignId && d?.leadId) {
    const c = await prisma.campaign.findUnique({ where: { id: d.campaignId }, select: { workflowId: true } });
    const wf = d.workflowId || c?.workflowId;
    if (wf) return WorkflowRuntimeService.executeWorkflow(d.campaignId, d.leadId, wf);
  }
}

async function bullmqMode() {
  const { Worker } = await import('bullmq');
  const IORedis = (await import('ioredis')).default;
  const connection = new IORedis(process.env.REDIS_URL as string, { maxRetriesPerRequest: null });

  new Worker('followup', async (job: any) => runFollowup(job.data), { connection });
  new Worker('notification', async (job: any) => {
    const d = job.data || {};
    await prisma.notification.create({ data: { userId: d.userId, type: d.type || 'SYSTEM', title: d.title || (d.message || '').slice(0, 120), body: d.message, link: d.link } });
  }, { connection });
  // content is time-based → publish due items on a tick
  const tick = async () => { try { await publishDueContent(20); } catch (e) { console.error('publish tick', e); } };
  await tick(); setInterval(tick, 60_000);
  console.log('[worker] BullMQ workers started (followup, notification) + content tick');
}

async function pollingMode() {
  const tick = async () => {
    try { await publishDueContent(10); await processJobQueue(20); }
    catch (e) { console.error('[worker] tick error', e); }
  };
  await tick(); setInterval(tick, 60_000);
  console.log('[worker] polling scheduler started (DB queue, 60s)');
}

(isBullMQ() ? bullmqMode() : pollingMode()).catch((e) => { console.error('[worker] fatal', e); process.exit(1); });
