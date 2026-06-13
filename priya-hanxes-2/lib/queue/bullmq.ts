/**
 * Optional Redis + BullMQ driver (the plan's queue stack).
 * Active only when QUEUE_DRIVER=bullmq AND REDIS_URL is set — otherwise the app
 * uses the Postgres-backed queue + cron (the serverless/Vercel default).
 * bullmq/ioredis are imported lazily so the default path never loads them.
 */
let _conn: any = null;
const _queues: Record<string, any> = {};

export function isBullMQ(): boolean {
  return process.env.QUEUE_DRIVER === 'bullmq' && !!process.env.REDIS_URL;
}

async function connection() {
  if (!_conn) {
    const IORedis = (await import('ioredis')).default;
    _conn = new IORedis(process.env.REDIS_URL as string, { maxRetriesPerRequest: null });
  }
  return _conn;
}

export async function getQueue(name: string) {
  if (!_queues[name]) {
    const { Queue } = await import('bullmq');
    _queues[name] = new Queue(name, { connection: await connection() });
  }
  return _queues[name];
}

export async function enqueue(queue: string, jobName: string, data: any, delayMs = 0) {
  const q = await getQueue(queue);
  return q.add(jobName, data, {
    delay: delayMs,
    attempts: 3,
    backoff: { type: 'exponential', delay: 60_000 },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  });
}

export async function getConnection() { return connection(); }
