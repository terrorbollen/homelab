# 0011. Upgrade k3s through an Ansible playbook

Status: Accepted
Date: 2026-12-11

## Context

k3s is several minor versions behind and must be upgraded one minor at a time. The goal is also a full teardown and rebuild of any node, and k3s is part of the host layer ([0006](0006-host-layer-in-ansible-apps-in-argo-cd.md)).

## Decision

One Ansible playbook installs, upgrades and rebuilds k3s from a single pinned version, one node at a time: drain, install, wait for Ready, uncordon.

## Alternatives

- system-upgrade-controller: upgrades merge-triggered from git, but can't install k3s on a fresh node, keeps a second version pin next to Ansible's, and breaks along with the cluster it upgrades.
- By hand with the install script: fine once, but nothing is recorded.
- An immutable OS such as Talos or Kairos: doesn't support the Pi 5 well.

## Consequences

Installing, upgrading and rebuilding a node use the same path and version pin. Upgrades run when someone runs the playbook, not automatically, which suits upgrades that need checks between minors. OS patches stay automatic through unattended upgrades, with kured planned for reboots. Not built yet.

Revisit when: Talos or another immutable OS supports the Pi 5.
