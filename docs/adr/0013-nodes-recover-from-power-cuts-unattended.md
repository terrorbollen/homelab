# 0013. Nodes boot unattended; the hardware watchdog is set per node

Status: Accepted
Date: 2026-12-11

## Context

Three power cuts took all nodes down at once. The Pis came back on their own but could end up unreachable: NetworkManager gave up DHCP after four tries when the router booted slower, and a missing media disk would stop a node in emergency mode with SSH down. cube01 kept its journal in RAM, so the failed boots left no logs. The nodes are often managed from away, where an unreachable node can't be fixed.

## Decision

`ansible/boot.yml` and `ansible/storage.yml` make each boot reach the network and SSH on its own: the cubes' wired connection retries forever, media disks mount with `nofail` and NFS exports them only while mounted (`mp`), and every node keeps a persistent journal capped at 500M. The hardware watchdog (`RuntimeWatchdogSec=15s`, plus `iTCO_wdt` on beelink) is set per node with `hardware_watchdog` in `ansible/inventory.yml`. It was meant to wait for a reboot someone is present for; on 2026-12-11 the cubes were armed remotely instead, after several unattended reboots had come back cleanly and cube02's failing SD card made a hang more likely. beelink stays off until someone is home, since its firmware may refuse the driver and it is the only control plane.

## Alternatives

- Global `autoconnect-retries-default=0` in NetworkManager.conf: its man page doesn't document 0 as forever, only the per-connection property does.
- A `RequiresMountsFor` drop-in on nfs-server instead of `mp`: a missing disk would stop NFS altogether, and it wouldn't come back when the disk appears later.
- Arm the watchdog with the rest: systemd re-reads the drop-in on every `daemon-reload`, apt's included, so writing it arms it, and a wrong setup reboots the node while nobody can step in.
- No watchdog: a hung node stays hung until someone power-cycles it.

## Consequences

A slow router or a dead disk no longer costs remote access, and failed boots leave logs. A cube that freezes reboots itself within 15 seconds; beelink still needs a manual power cycle. The watchdog only catches freezes: a node that boots with SSH or networking broken keeps pinging it. beelink staying off after a power cut is a BIOS setting, outside Ansible.

Revisit when: someone is home to arm beelink's watchdog (see `docs/ansible.md`).
