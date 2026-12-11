# 0014. The descheduler rebalances pods by actual memory use

Status: Accepted
Date: 2026-12-11

## Context

Kubernetes never moves a running pod, so after cube01 and cube02 were drained and rebooted, cube02 (4GB, failing SD card) ended up at 74% memory use while cube01 (8GB) sat at 30%. kured will make reboots routine. Many pods can't move: Immich, Emby and Jellyfin are pinned to beelink, and pods on local-path PVs are tied to their node. 44 pods declare no resource requests, so balancing by requests would be misleading.

## Decision

The descheduler v0.34 runs as a CronJob every 30 minutes and evicts at most two pods per run. LowNodeUtilization uses actual memory use from k3s's metrics-server: nodes over 65% give pods to nodes under 40%. RemoveDuplicates spreads replicas. It evicts only pods that fit on another node (`nodeFit`) and are at least an hour old. It skips `kube-system`, system-critical pods, DaemonSets and every pod with a PVC.

## Alternatives

- Thresholds by requests: beelink looks 85% full because loki-chunks-cache requests 9.8Gi, while the pods with no requests look free.
- Descheduler v0.37, which can protect only pods on `local-path` PVs: upstream tests each release against its own Kubernetes minor and the two before it, and the cluster runs 1.32.
- `nodeFit` alone: it ignores a PV's node affinity, so local-path pods would be evicted and restart on the same node.
- A long-running Deployment: a CronJob does the same work and runs no pod between runs.
- `kubectl rollout restart` after each reboot: easy to forget, and kured reboots on its own.
- topologySpreadConstraints in every chart: many charts to change, and it spreads each app but doesn't balance memory between nodes.

## Consequences

Pods drift back to the emptier node within an hour or two of a reboot, at most two restarts per half hour. Pods with a PVC never move, including the media pods on the NFS-backed media-ssd PVC that could run anywhere. A Renovate rule keeps the chart below 0.35 until k3s is upgraded. The descheduler only evicts; the scheduler still picks the node, so cube02 isn't avoided beyond the 65% threshold.

Revisit when: k3s reaches 1.35 and descheduler v0.37+ can limit PVC protection to `local-path`, or cube02 should get a `PreferNoSchedule` taint.
