// The nightly backup (charts/backup), from its Jobs and their pods. Read-only; the agent's Role covers only that namespace.
import type { Config } from "./server.ts";

type Job = {
  metadata: { name: string; creationTimestamp: string; ownerReferences?: { kind: string; name: string }[] };
  status: { startTime?: string; completionTime?: string; conditions?: { type: string; status: string }[] };
};
type Pod = {
  metadata: { labels?: Record<string, string> };
  status: { phase: string; containerStatuses?: { state: { terminated?: { message?: string } } }[] };
};
// What a successful run writes to its termination log: `rclone size --json` of that night's upload and the bucket.
type Sizes = { upload: { bytes: number }; bucket: { bytes: number } };

// A nightly job, plus a couple of hours of slack for a slow or late run.
const STALE_AFTER_MS = 26 * 60 * 60_000;

async function kube<T>(cfg: Config, path: string): Promise<T> {
  // The projected ServiceAccount token rotates, so it is read on every request.
  const token = (await Bun.file(cfg.kube.tokenFile).text()).trim();
  const res = await fetch(`${cfg.kube.url}${path}`, { headers: { authorization: `Bearer ${token}` } }).catch((e) => {
    throw new Error(`The Kubernetes API is unreachable: ${e.message}`);
  });
  if (!res.ok) throw new Error(`The Kubernetes API returned HTTP ${res.status} for ${path}`);
  return (await res.json()) as T;
}

const runStatus = (job: Job) => {
  const has = (type: string) => job.status.conditions?.some((c) => c.type === type && c.status === "True");
  return has("Complete") ? "succeeded" : has("Failed") ? "failed" : "running";
};

export async function getBackupStatus(cfg: Config) {
  const [{ items: jobs }, { items: pods }] = await Promise.all([
    kube<{ items: Job[] }>(cfg, "/apis/batch/v1/namespaces/backup/jobs"),
    kube<{ items: Pod[] }>(cfg, "/api/v1/namespaces/backup/pods"),
  ]);
  // Manual runs (`kubectl create job --from=cronjob/backup`) upload a real backup too, and the CronJob owns them.
  const runs = jobs
    .filter((j) => j.metadata.ownerReferences?.some((o) => o.kind === "CronJob" && o.name === "backup"))
    .sort((a, b) => b.metadata.creationTimestamp.localeCompare(a.metadata.creationTimestamp));
  const latest = runs[0];
  const good = runs.find((j) => runStatus(j) === "succeeded");
  // A run may retry, so a good one can have a failed pod next to the one that succeeded.
  const message = pods.find(
    (p) =>
      p.metadata.labels?.["batch.kubernetes.io/job-name"] === good?.metadata.name && p.status.phase === "Succeeded",
  )?.status.containerStatuses?.[0]?.state.terminated?.message;
  // Runs from before the job reported sizes have no message.
  const sizes = message ? (JSON.parse(message) as Sizes) : undefined;
  const finishedAt = good?.status.completionTime;
  return {
    lastSuccess: finishedAt
      ? { finishedAt, uploadBytes: sizes?.upload.bytes ?? null, bucketBytes: sizes?.bucket.bytes ?? null }
      : null,
    latest: latest
      ? { status: runStatus(latest), startedAt: latest.status.startTime ?? latest.metadata.creationTimestamp }
      : null,
    stale: !finishedAt || Date.now() - Date.parse(finishedAt) > STALE_AFTER_MS,
  };
}
