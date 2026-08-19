import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";

const QUEUE_NAME = process.env.DOCUMENT_QUEUE_NAME ?? "gestorfiscal-documents";

let connection: IORedis | null = null;

export function getRedis(): IORedis {
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", {
      maxRetriesPerRequest: null,
    });
  }
  return connection;
}

export function getDocumentQueue() {
  return new Queue(QUEUE_NAME, { connection: getRedis() });
}

export type DocumentJob = {
  officeId: string;
  absolutePath: string;
  filename: string;
};

export function createDocumentWorker(processor: (job: Job<DocumentJob>) => Promise<void>) {
  return new Worker<DocumentJob>(QUEUE_NAME, processor, {
    connection: getRedis(),
    concurrency: 2,
  });
}
