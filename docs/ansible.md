# Ansible

Host setup that lives outside Kubernetes, in `ansible/`.

- `storage.yml` shares the media disks over NFS: cube01's SSD at `/mnt/ssd`, and a 300G `media` LV carved out of beelink's spare space in `ubuntu-vg` at `/mnt/beelink`. The disks mount with `nofail`, so a dead disk can't stop a node from booting, and are exported with `mp`, so nothing is shared while a disk is missing. It also keeps the `/mnt/ssd` client entries in beelink's and cube02's fstab.
- `ssh.yml` allows only key logins on every node.
- `nodes.yml` sets UTC and daily security updates everywhere, removes Docker (k3s has its own runtime), and runs cube02 headless.
- `boot.yml` helps the nodes come back after power cuts: NetworkManager on the cubes retries the wired connection forever, every node keeps a persistent journal capped at 500M, and it holds the hardware watchdog config (see below).

Ansible and ansible-lint come from mise (`.mise.toml` in the repo root); the collections used ship with the `ansible` package.

```sh
mise install
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K --check --diff  # dry run
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K
```

`-K` prompts for gigday's sudo password on beelink; the cubes have passwordless sudo. The playbook owns `/etc/exports` on the NFS servers, so add any new export there. Without `-K` you can still run a play on cube01 alone with `--limit cube01`.

## Hardware watchdog

`boot.yml` sets systemd's `RuntimeWatchdogSec=15s` on every node and loads `iTCO_wdt` on beelink at boot (Ubuntu blocklists it). These tasks are tagged `never` and `watchdog`, so a plain run of `boot.yml` skips them. A broken watchdog reboots the node, and systemd re-reads the drop-in on every `daemon-reload` (apt triggers those too), so only apply them right before a reboot you're there for.

To turn it on, one node at a time:

```sh
ansible-playbook -i ansible/inventory.yml ansible/boot.yml -K --tags watchdog --limit cube02
ssh <node> sudo reboot
ssh <node> 'journalctl -b _PID=1 | grep -i watchdog; sudo wdctl'
```

On beelink, also check `journalctl -k -b | grep -i tco` for a firmware lock ("NO_REBOOT"), which disables the driver.
