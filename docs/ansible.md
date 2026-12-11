# Ansible

Host setup that lives outside Kubernetes, in `ansible/`.

- `storage.yml` shares the media disks over NFS: cube01's SSD at `/mnt/ssd`, and a 300G `media` LV carved out of beelink's spare space in `ubuntu-vg` at `/mnt/beelink`. It also keeps the `/mnt/ssd` client entries in beelink's and cube02's fstab.
- `ssh.yml` allows only key logins on every node.
- `nodes.yml` sets UTC and daily security updates everywhere, removes Docker (k3s has its own runtime), and runs cube02 headless.

Ansible and ansible-lint come from mise (`.mise.toml` in the repo root); the collections used ship with the `ansible` package.

```sh
mise install
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K --check --diff  # dry run
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K
```

`-K` prompts for gigday's sudo password on beelink; the cubes have passwordless sudo. The playbook owns `/etc/exports` on the NFS servers, so add any new export there. Without `-K` you can still run a play on cube01 alone with `--limit cube01`.
