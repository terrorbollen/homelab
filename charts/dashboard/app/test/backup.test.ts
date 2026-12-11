// The backup status endpoint: what the page's header line shows, read from the backup CronJob and its Jobs.
import { afterEach, expect, test } from "bun:test";
import type { getBackupStatus } from "../agent/backup.ts";
import { fakeOpenAI, setup, stopFakes, type Routes } from "./fakes.ts";

afterEach(stopFakes);

// One fixed "now", so fixtures and expectations agree even when a test crosses a second boundary.
const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 60 * 60_000).toISOString().replace(/\.\d+Z$/, "Z");
const owner = [{ kind: "CronJob", name: "backup" }];
const job = (createdHoursAgo: number, conditions: string[], ownerReferences: unknown = owner) => ({
  metadata: { creationTimestamp: hoursAgo(createdHoursAgo), ownerReferences },
  status: {
    startTime: hoursAgo(createdHoursAgo),
    conditions: conditions.map((type) => ({ type, status: "True" })),
  },
});
const cluster = (lastSuccessfulTime: string | undefined, jobs: unknown[]): Routes => ({
  "GET /apis/batch/v1/namespaces/backup/cronjobs/backup": () => ({ status: { lastSuccessfulTime } }),
  "GET /apis/batch/v1/namespaces/backup/jobs": () => ({ items: jobs }),
});

const backupStatus = async (kube: Routes) => {
  const ctx = setup({ openai: fakeOpenAI([]), kube });
  const res = await fetch(`${ctx.url}/api/backup`);
  const body = (await res.json()) as Awaited<ReturnType<typeof getBackupStatus>> & { error?: string };
  return { ...ctx, res, body };
};

test("a good nightly run is reported with its time, using the ServiceAccount token", async () => {
  const { res, body, kube } = await backupStatus(
    cluster(hoursAgo(12), [job(36, ["SuccessCriteriaMet", "Complete"]), job(12, ["SuccessCriteriaMet", "Complete"])]),
  );

  expect(res.status).toBe(200);
  expect(body).toEqual({
    lastSuccessAt: hoursAgo(12),
    latest: { status: "succeeded", startedAt: hoursAgo(12) },
    stale: false,
  });
  expect(kube.calls.map((c) => c.headers.get("authorization"))).toEqual(["Bearer kube-token", "Bearer kube-token"]);
});

test("the newest run the CronJob owns is the latest, whatever order the API lists them in", async () => {
  const { body } = await backupStatus(
    cluster(hoursAgo(12), [
      job(1, [], [{ kind: "CronJob", name: "other" }]),
      job(2, ["FailureTarget", "Failed"]),
      job(12, ["Complete"]),
    ]),
  );

  expect(body.latest).toEqual({ status: "failed", startedAt: hoursAgo(2) });
  expect(body.stale).toBe(false);
});

test("a run without a final condition yet is running", async () => {
  const { body } = await backupStatus(cluster(hoursAgo(24), [job(0.1, [])]));

  expect(body.latest?.status).toBe("running");
});

test("the backup is stale once the last success is over 26 hours old, or there never was one", async () => {
  expect((await backupStatus(cluster(hoursAgo(25), []))).body).toEqual({
    lastSuccessAt: hoursAgo(25),
    latest: null,
    stale: false,
  });
  expect((await backupStatus(cluster(hoursAgo(27), [job(3, ["Failed"])]))).body.stale).toBe(true);
  expect((await backupStatus(cluster(undefined, []))).body).toMatchObject({ lastSuccessAt: null, stale: true });
});

test("an API error is passed on, so the page can say the status is unavailable", async () => {
  const { res, body } = await backupStatus({
    "GET /apis/batch/v1/namespaces/backup/cronjobs/backup": () => new Response("forbidden", { status: 403 }),
    "GET /apis/batch/v1/namespaces/backup/jobs": () => ({ items: [] }),
  });

  expect(res.status).toBe(502);
  expect(body.error).toBe("The Kubernetes API returned HTTP 403 for /apis/batch/v1/namespaces/backup/cronjobs/backup");
});
