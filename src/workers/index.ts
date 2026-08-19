import { readFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import chokidar from "chokidar";
import { prisma } from "@/lib/db";
import { ingestDocument } from "@/lib/documents/ingest";
import { evaluateTemporalAlerts } from "@/lib/alerts";
import { createDocumentWorker, getDocumentQueue, type DocumentJob } from "@/lib/queue";

const STABILITY_MS = Number(process.env.WATCH_STABILITY_MS ?? 1500);

async function processFileJob(officeId: string, absolutePath: string, filename: string) {
  const buffer = await readFile(absolutePath);
  await ingestDocument({
    officeId,
    buffer,
    filename,
    source: "PASTA_MONITORADA",
  });
  const processedDir = path.resolve(process.env.WATCH_FOLDER ?? "./data/inbox", "../processed");
  await mkdir(processedDir, { recursive: true });
  const target = path.join(processedDir, `${Date.now()}-${filename}`);
  try {
    await rename(absolutePath, target);
  } catch {
    // keep original if move fails; file remains archived in storage
  }
}

export async function startWorker() {
  const worker = createDocumentWorker(async (job) => {
    const data = job.data as DocumentJob;
    await processFileJob(data.officeId, data.absolutePath, data.filename);
  });

  worker.on("failed", (job, error) => {
    console.error("Falha no processamento de documento", job?.id, error.message);
  });

  const office = await prisma.office.findFirst({ where: { deletedAt: null } });
  const watchFolder = office?.watchedFolderPath ?? process.env.WATCH_FOLDER ?? "./data/inbox";
  await mkdir(watchFolder, { recursive: true });

  const queue = getDocumentQueue();
  const pending = new Map<string, NodeJS.Timeout>();

  const watcher = chokidar.watch(watchFolder, {
    ignoreInitial: false,
    depth: 0,
    awaitWriteFinish: { stabilityThreshold: STABILITY_MS, pollInterval: 200 },
  });

  watcher.on("add", (filePath) => {
    const base = path.basename(filePath);
    if (!path.extname(filePath) || base.startsWith(".") || base === ".gitkeep") return;
    const previous = pending.get(filePath);
    if (previous) clearTimeout(previous);
    pending.set(
      filePath,
      setTimeout(() => {
        void (async () => {
          const current = await prisma.office.findFirst({ where: { deletedAt: null } });
          if (!current) {
            console.error("Nenhum escritório cadastrado; arquivo ignorado até o seed.");
            return;
          }
          await queue.add("process-document", {
            officeId: current.id,
            absolutePath: filePath,
            filename: base,
          });
        })();
      }, STABILITY_MS),
    );
  });

  setInterval(() => {
    if (!office) return;
    void evaluateTemporalAlerts(office.id, office.timezone);
  }, 60 * 60 * 1000);

  console.log(`Worker iniciado. Monitorando ${watchFolder}`);
}

void startWorker();
