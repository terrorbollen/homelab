# ansible

Host setup that lives outside Kubernetes. `storage.yml` carves a 300G `media` LV out of beelink's free space in `ubuntu-vg`, mounts it at `/mnt/beelink` and shares it over NFS with the same options as cube01's `/mnt/ssd`.

Ansible and ansible-lint come from mise (`.mise.toml` in the repo root); the collections used ship with the `ansible` package.

```sh
mise install
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K --check --diff  # dry run
ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K
```

`-K` prompts for gigday's sudo password. The playbook owns `/etc/exports` on beelink, so add any new export there.
