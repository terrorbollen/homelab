// The backup status endpoint: what the page's header line shows, read from the backup's Jobs and their pods.
import { afterEach, expect, test } from "bun:test";
import type { getBackupStatus } from "../agent/backup.ts";
import { fakeOpenAI, setup, stopFakes, type Routes } from "./fakes.ts";

afterEach(stopFakes);

// One fixed "now", so fixtures and expectations agree even when a test crosses a second boundary.
const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 60 * 60_000).toISOString().replace(/\.\d+Z$/, "Z");
const owner = [{ kind: "CronJob", name: "backup" }];

let jobCount = 0;
const job = (startedHoursAgo: number, conditions: string[], ownerReferences: unknown = owner) => ({
  metadata: { name: `backup-${++jobCount}`, creationTimestamp: hoursAgo(startedHoursAgo), ownerReferences },
  status: {
    startTime: hoursAgo(startedHoursAgo),
    ...(conditions.includes("Complete") && { completionTime: hoursAgo(startedHoursAgo - 0.01) }),
    conditions: conditions.map((type) => ({ type, status: "True" })),
  },
});
const pod = (of: { metadata: { name: string } }, phase: string, message?: string) => ({
  metadata: { labels: { "batch.kubernetes.io/job-name": of.metadata.name } },
  status: { phase, containerStatuses: [{ state: { terminated: { message } } }] },
});
const sizes = (upload: number, bucket: number) =>
  JSON.stringify({
    upload: { count: 4, bytes: upload, sizeless: 0 },
    bucket: { count: 9, bytes: bucket, sizeless: 0 },
  });

const cluster = (jobs: unknown[], pods: unknown[] = []): Routes => ({
  "GET /apis/batch/v1/namespaces/backup/jobs": () => ({ items: jobs }),
  "GET /api/v1/namespaces/backup/pods": () => ({ items: pods }),
});

const backupStatus = async (kube: Routes) => {
  const ctx = setup({ openai: fakeOpenAI([]), kube });
  const res = await fetch(`${ctx.url}/api/backup`);
  const body = (await res.json()) as Awaited<ReturnType<typeof getBackupStatus>> & { error?: string };
  return { ...ctx, res, body };
};

test("a good nightly run is reported with the sizes its pod left, using the ServiceAccount token", async () => {
  const older = job(36, ["SuccessCriteriaMet", "Complete"]);
  const last = job(12, ["SuccessCriteriaMet", "Complete"]);
  const { res, body, kube } = await backupStatus(
    cluster(
      [older, last],
      [pod(older, "Succeeded", sizes(1, 2)), pod(last, "Failed"), pod(last, "Succeeded", sizes(120e6, 250e6))],
    ),
  );

  expect(res.status).toBe(200);
  expect(body).toEqual({
    lastSuccess: { finishedAt: last.status.completionTime!, uploadBytes: 120e6, bucketBytes: 250e6 },
    latest: { status: "succeeded", startedAt: hoursAgo(12) },
    stale: false,
  });
  expect(kube.calls.map((c) => c.headers.get("authorization"))).toEqual(["Bearer kube-token", "Bearer kube-token"]);
});

test("the newest run the CronJob owns is the latest, whatever order the API lists them in", async () => {
  const good = job(12, ["Complete"]);
  const { body } = await backupStatus(
    cluster([job(1, [], [{ kind: "CronJob", name: "other" }]), job(2, ["FailureTarget", "Failed"]), good]),
  );

  expect(body.latest).toEqual({ status: "failed", startedAt: hoursAgo(2) });
  expect(body.lastSuccess?.finishedAt).toBe(good.status.completionTime!);
  expect(body.stale).toBe(false);
});

test("a run without a final condition yet is running", async () => {
  const { body } = await backupStatus(cluster([job(0.1, []), job(24, ["Complete"])]));

  expect(body.latest?.status).toBe("running");
});

test("a run from before the job reported sizes has none", async () => {
  const good = job(12, ["Complete"]);
  const { body } = await backupStatus(cluster([good], [pod(good, "Succeeded")]));

  expect(body.lastSuccess).toEqual({ finishedAt: good.status.completionTime!, uploadBytes: null, bucketBytes: null });
});

test("the backup is stale once the last success is over 26 hours old, or there is none", async () => {
  expect((await backupStatus(cluster([job(25, ["Complete"])]))).body.stale).toBe(false);
  expect((await backupStatus(cluster([job(3, ["Failed"]), job(27, ["Complete"])]))).body.stale).toBe(true);
  expect((await backupStatus(cluster([job(3, ["Failed"])]))).body).toMatchObject({ lastSuccess: null, stale: true });
  expect((await backupStatus(cluster([]))).body).toEqual({ lastSuccess: null, latest: null, stale: true });
});

test("an API error is passed on, so the page can say the status is unavailable", async () => {
  const { res, body } = await backupStatus({
    "GET /apis/batch/v1/namespaces/backup/jobs": () => ({ items: [] }),
    "GET /api/v1/namespaces/backup/pods": () => new Response("forbidden", { status: 403 }),
  });

  expect(res.status).toBe(502);
  expect(body.error).toBe("The Kubernetes API returned HTTP 403 for /api/v1/namespaces/backup/pods");
});
