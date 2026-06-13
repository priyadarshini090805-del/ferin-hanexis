import { prisma } from '@/lib/prisma';
import { addWorkflowResumeJob } from '@/lib/queue';

/**
 * Resumable workflow execution engine (Module 4).
 *
 * Runs a lead through an ordered list of WorkflowSteps. When it reaches a DELAY
 * step it persists progress (WorkflowExecution.currentStep), schedules a future
 * RESUME job (delayMinutes later) on the DB queue, and PAUSES. The cron
 * (/api/cron/process-scheduled -> processJobQueue) picks the resume job up when
 * it's due and continues from the saved step — this is what makes real,
 * multi-day follow-up sequences work.
 *
 * MESSAGE steps create outreach drafts in the approval queue (PENDING_APPROVAL),
 * so nothing is sent without human approval (Module 4 approval system).
 */
export class WorkflowRuntimeService {
  /** Start a fresh execution for a (campaign, lead, workflow). */
  static async executeWorkflow(campaignId: string, leadId: string, workflowId: string): Promise<string> {
    const wf = await prisma.workflow.findUnique({
      where: { id: workflowId },
      include: { steps: { orderBy: { stepNumber: 'asc' } } },
    });
    if (!wf || wf.steps.length === 0) throw new Error('Workflow not found or has no steps');

    const execution = await prisma.workflowExecution.create({
      data: { workflowId, campaignId, leadId, status: 'RUNNING', currentStep: 0 },
    });
    await this.runFrom(execution.id);
    return execution.id;
  }

  /** Resume a paused execution (called by the queue when a delay elapses). */
  static async resumeWorkflow(executionId: string): Promise<void> {
    const execution = await prisma.workflowExecution.findUnique({ where: { id: executionId } });
    if (!execution || execution.status !== 'RUNNING') return;
    await this.runFrom(executionId);
  }

  /** Core loop — executes steps from execution.currentStep until done or a delay. */
  private static async runFrom(executionId: string): Promise<void> {
    const execution = await prisma.workflowExecution.findUnique({ where: { id: executionId } });
    if (!execution) return;

    const wf = await prisma.workflow.findUnique({
      where: { id: execution.workflowId },
      include: { steps: { orderBy: { stepNumber: 'asc' } } },
    });
    if (!wf) { await this.fail(executionId, 'Workflow missing'); return; }

    const lead = await prisma.lead.findUnique({ where: { id: execution.leadId } });
    if (!lead) { await this.fail(executionId, 'Lead missing'); return; }

    const vars = {
      firstName: lead.firstName || '', lastName: lead.lastName || '',
      company: lead.company || '', jobTitle: lead.jobTitle || '',
    };

    try {
      for (let i = execution.currentStep; i < wf.steps.length; i++) {
        const step = wf.steps[i];

        if (step.type === 'DELAY') {
          const minutes = step.delayMinutes ?? 0;
          await prisma.workflowExecution.update({ where: { id: executionId }, data: { currentStep: i + 1 } });
          if (minutes > 0) {
            // Pause: schedule a resume job for `minutes` from now and stop here.
            await addWorkflowResumeJob(executionId, minutes * 60_000);
            return;
          }
          continue; // zero-delay → fall through
        }

        if (step.type === 'MESSAGE') {
          await this.createApprovalMessage(execution.campaignId, execution.leadId, lead.userId, step.messageTemplate || '', vars);
        }
        // CONDITION / BRANCH: evaluated inline (kept simple, always-continue).
        await prisma.workflowExecution.update({ where: { id: executionId }, data: { currentStep: i + 1 } });
      }
      await prisma.workflowExecution.update({
        where: { id: executionId }, data: { status: 'COMPLETED', completedAt: new Date() },
      });
    } catch (e: any) {
      await this.fail(executionId, String(e?.message || e));
    }
  }

  private static substitute(tpl: string, vars: Record<string, string>): string {
    let out = tpl || 'Hi {{firstName}}, I wanted to reach out about your work at {{company}}.';
    for (const [k, v] of Object.entries(vars)) out = out.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'gi'), v);
    return out.replace(/{{.*?}}/g, '').trim();
  }

  /** MESSAGE step → outreach draft in the approval queue + owner notification. */
  private static async createApprovalMessage(campaignId: string, leadId: string, userId: string, template: string, vars: Record<string, string>) {
    const content = this.substitute(template, vars);
    const cl = await prisma.campaignLead.upsert({
      where: { campaignId_leadId: { campaignId, leadId } },
      update: {}, create: { campaignId, leadId, status: 'PENDING' },
    });
    await prisma.scheduledMessage.create({
      data: { campaignLeadId: cl.id, userId, leadId, messageContent: content, scheduledFor: new Date(), approvalStatus: 'PENDING_APPROVAL' },
    });
    await prisma.leadActivity.create({
      data: { leadId, activityType: 'NOTE_ADDED', description: 'Workflow drafted a message — awaiting approval' },
    }).catch(() => null);
    await prisma.notification.create({
      data: { userId, type: 'OUTREACH_READY', title: `Approve message for ${vars.firstName}`, body: content.slice(0, 300), link: '/dashboard/outreach' },
    }).catch(() => null);
  }

  private static async fail(executionId: string, error: string) {
    await prisma.workflowExecution.update({
      where: { id: executionId }, data: { status: 'FAILED', completedAt: new Date(), error: error.slice(0, 900) },
    }).catch(() => null);
  }
}
