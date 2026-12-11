# 0011. Upgrade k3s through an Ansible playbook

Status: Accepted
Date: 2026-12-11

## Context

k3s needs upgrading now and then. Rancher's system-upgrade-controller upgrades from inside the cluster, but k3s is part of the host layer ([0006](0006-host-layer-in-ansible-apps-in-argo-cd.md)).

## Decision

One Ansible playbook installs, upgrades and rebuilds k3s on every node from a single pinned version.

## Alternatives

- system-upgrade-controller: upgrades the cluster from inside the cluster, a second place to pin the version, and no help when rebuilding a node.

## Consequences

Installing, upgrading and rebuilding a node use the same path and version pin. Upgrades run when someone runs the playbook, not automatically. Not built yet.
