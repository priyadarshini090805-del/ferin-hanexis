import { prisma } from '@/lib/prisma';
import { LinkedInService } from '@/lib/services/linkedin.service';
import { InstagramService } from '@/lib/services/instagram.service';
import { NotificationService } from '@/lib/services/notification.service';
import { logActivity } from '@/lib/activity';

function parseBody(body: string): { caption: string; imageUrl?: string } {
  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed === 'object') return { caption: parsed.caption || parsed.text || body, imageUrl: parsed.imageUrl };
  } catch { /* plain text */ }
  return { caption: body };
}
const extractText = (b: string) => parseBody(b).caption;

/**
 * Publishes due, APPROVED (SCHEDULED) content to LinkedIn / Instagram with retry.
 * Shared by the Vercel cron route AND the standalone worker (container hosts).
 * Use case: "Content scheduling".
 */
export async function publishDueContent(limit = 10) {
  const now = new Date();
  const due = await prisma.scheduledContent.findMany({
    where: { status: { in: ['SCHEDULED'] as any }, scheduledFor: { lte: now } },
    take: limit, orderBy: { scheduledFor: 'asc' },
  });

  const results: any[] = [];
  for (const item of due) {
    await prisma.scheduledContent.update({ where: { id: item.id }, data: { status: 'PUBLISHING' as any } }).catch(() => null);
    try {
      let postRef = '';
      if (item.platform.toLowerCase() === 'linkedin') {
        const { postUrn } = await LinkedInService.publishPost(item.userId, null, extractText(item.body));
        postRef = postUrn;
      } else if (item.platform.toLowerCase() === 'instagram') {
        const parsed = parseBody(item.body);
        postRef = await InstagramService.publishPost(item.userId, null, parsed.caption, parsed.imageUrl);
      } else {
        throw new Error(`Unsupported platform: ${item.platform}`);
      }
      await prisma.scheduledContent.update({ where: { id: item.id }, data: { status: 'PUBLISHED' as any, publishedAt: new Date(), failureReason: null } });
      await logActivity(item.userId, 'CONTENT_PUBLISHED', `Published to ${item.platform}: ${item.title}`, { entityType: 'content', entityId: item.id });
      await NotificationService.create(item.userId, {
        type: 'POST_PUBLISHED', title: `Post published to ${item.platform}`, body: item.title,
        link: '/dashboard/scheduler', metadata: { scheduledContentId: item.id, postRef },
      });
      results.push({ id: item.id, status: 'published' });
    } catch (e: any) {
      const attempts = await prisma.publishingQueue.count({ where: { scheduledContentId: item.id, status: 'failed' } });
      const willRetry = attempts < 2;
      await prisma.publishingQueue.create({
        data: { scheduledContentId: item.id, platform: item.platform, status: 'failed', attemptCount: attempts + 1, lastAttemptAt: new Date(), errorMessage: e.message?.slice(0, 900) },
      });
      await prisma.scheduledContent.update({
        where: { id: item.id },
        data: willRetry
          ? { status: 'SCHEDULED' as any, scheduledFor: new Date(Date.now() + 5 * 60 * 1000), failureReason: e.message?.slice(0, 500) }
          : { status: 'FAILED' as any, failureReason: e.message?.slice(0, 500) },
      });
      if (!willRetry) {
        await NotificationService.create(item.userId, { type: 'POST_FAILED', title: `Failed to publish to ${item.platform}`, body: e.message?.slice(0, 300), link: '/dashboard/scheduler' });
      }
      results.push({ id: item.id, status: willRetry ? 'retry_scheduled' : 'failed', error: e.message });
    }
  }
  return results;
}
