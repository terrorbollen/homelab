// The nightly backup (charts/backup), from its CronJob and Jobs. Read-only; the agent's Role covers only that namespace.
import type { Config } from "./server.ts";

type Job = {
  metadata: { creationTimestamp: string; ownerReferences?: { kind: string; name: string }[] };
  status: { startTime?: string; conditions?: { type: string; status: string }[] };
};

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

export async function getBackupStatus(cfg: Config) {
  const base = "/apis/batch/v1/namespaces/backup";
  const [cronJob, { items }] = await Promise.all([
    kube<{ status: { lastSuccessfulTime?: string } }>(cfg, `${base}/cronjobs/backup`),
    kube<{ items: Job[] }>(cfg, `${base}/jobs`),
  ]);
  // Manual runs (`kubectl create job --from=cronjob/backup`) upload a real backup too, and the CronJob owns them.
  const latest = items
    .filter((j) => j.metadata.ownerReferences?.some((o) => o.kind === "CronJob" && o.name === "backup"))
    .sort((a, b) => b.metadata.creationTimestamp.localeCompare(a.metadata.creationTimestamp))[0];
  const has = (type: string) => latest?.status.conditions?.some((c) => c.type === type && c.status === "True");
  const lastSuccessAt = cronJob.status.lastSuccessfulTime ?? null;
  return {
    lastSuccessAt,
    latest: latest
      ? {
          status: has("Complete") ? "succeeded" : has("Failed") ? "failed" : "running",
          startedAt: latest.status.startTime ?? latest.metadata.creationTimestamp,
        }
      : null,
    stale: !lastSuccessAt || Date.now() - Date.parse(lastSuccessAt) > STALE_AFTER_MS,
  };
}
