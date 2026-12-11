# Ansible

Host setup that lives outside Kubernetes, in `ansible/`. The playbooks describe a freshly installed node, so a rebuild starts from Raspberry Pi OS Lite (bookworm, 64-bit) on the cubes and Ubuntu Server 24.04 on beelink. One-off cleanups of a node's own history are run once by hand and recorded in the PR, not kept as tasks.

- `storage.yml` shares the media disks over NFS: cube01's SSD at `/mnt/ssd`, and a 300G `media` LV carved out of beelink's spare space in `ubuntu-vg` at `/mnt/beelink`. The disks mount with `nofail`, so a dead disk can't stop a node from booting, and are exported with `mp`, so nothing is shared while a disk is missing. It also keeps the `/mnt/ssd` client entries in beelink's and cube02's fstab.
- `ssh.yml` allows only key logins on every node.
- `nodes.yml` sets the hostname (k3s's node name), UTC and daily security updates everywhere (on the cubes also from the Raspberry Pi archive, except `rpi-eeprom`, which stays manual). On the cubes it also does what k3s needs from a Pi: no swap, the memory cgroup in `cmdline.txt`, and the 4K-page kernel (`kernel8.img`). The boot settings take effect on the next reboot.
- `tailscale.yml` puts every node on the tailnet so remote access doesn't depend on Kubernetes (see below).
- `boot.yml` helps the nodes come back after power cuts: NetworkManager on the cubes retries the wired connection forever, every node keeps a persistent journal capped at 500M, and it holds the hardware watchdog config (see below).

Ansible and ansible-lint come from mise (`.mise.toml` in the repo root); the collections used ship with the `ansible` package.

```sh
mise install
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K --check --diff  # dry run
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K
```

`-K` prompts for gigday's sudo password on beelink; the cubes have passwordless sudo. The playbook owns `/etc/exports` on the NFS servers, so add any new export there. Without `-K` you can still run a play on cube01 alone with `--limit cube01`.

## Hardware watchdog

`boot.yml` sets systemd's `RuntimeWatchdogSec=15s` on nodes with `hardware_watchdog: true` in `inventory.yml`, so a node that freezes reboots itself within 15 seconds. It only catches freezes: a node that boots but has SSH or networking broken keeps pinging the watchdog. The playbook arms it with a `daemon-reload`, no reboot needed, and removes it again on nodes set to `false`.

The cubes have it on (armed 2026-12-11). beelink stays off until someone is home to test it, as a broken watchdog reboots the node: Ubuntu blocklists `iTCO_wdt`, so the play also loads that driver at boot. To turn it on, set `hardware_watchdog: true` for beelink, then:

```sh
ansible-playbook -i ansible/inventory.yml ansible/boot.yml -K --tags watchdog --limit beelink
ssh beelink sudo reboot
ssh beelink 'journalctl -b _PID=1 | grep -i watchdog; journalctl -k -b | grep -i tco; sudo wdctl'
```

A firmware lock ("NO_REBOOT" in the kernel log) disables the driver; then leave it off.

## Tailscale

`tailscale.yml` installs Tailscale from its apt repo, joins each node as `tag:node` under its inventory name, and advertises only that node's own LAN IP, which `terraform/tailscale` auto-approves. The nodes keep their own DNS, don't accept routes, use OpenSSH rather than Tailscale SSH, and update Tailscale themselves (`--auto-update`, which needs the repo in `tailscale.list` exactly as the playbook writes it).

A node only needs an auth key the first time it joins. Create one in the admin console under Settings → Keys: reusable, pre-approved, tagged `tag:node`, with a short expiry. Tagged devices never expire, so the key doesn't need to outlive the rollout. The play prompts for it; press Enter on nodes that have already joined.

```sh
ansible-playbook -i ansible/inventory.yml ansible/tailscale.yml -K --limit <node> --check --diff
ansible-playbook -i ansible/inventory.yml ansible/tailscale.yml -K --limit <node>
```

If you're reaching the node over Tailscale, its route moves to the node itself as it joins, which cuts Ansible's SSH session: the join step hangs or reports the node unreachable. The join still completes; press Ctrl-C and run the play again to apply the rest. `tailscale status --json` on your own machine shows which device is the primary router for each route (`PrimaryRoutes`).
