import { prisma } from '@/lib/prisma';

export type ActivityType =
  | 'LEAD_CREATED' | 'LEAD_CONVERTED' | 'MESSAGE_SENT' | 'CAMPAIGN_LAUNCHED'
  | 'CONTENT_PUBLISHED' | 'CONTENT_CREATED' | 'INTEGRATION_CONNECTED' | 'AI_GENERATED';

/** Append to the unified user activity feed. Never throws (best-effort). */
export async function logActivity(
  userId: string,
  type: ActivityType,
  title: string,
  opts: { description?: string; entityType?: string; entityId?: string; metadata?: any } = {}
): Promise<void> {
  try {
    await prisma.activity.create({
      data: {
        userId, type, title,
        description: opts.description, entityType: opts.entityType,
        entityId: opts.entityId, metadata: opts.metadata,
      },
    });
  } catch { /* best-effort */ }
}
