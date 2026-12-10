# homelab

- Tools are pinned in `.mise.toml`; run `mise install` once.
- Before committing, run `mise run fmt` and then `mise run lint`. The dashboard app also has its own `bun run verify`, which `lint` calls.
- Host setup lives in `ansible/` (`storage.yml`, `ssh.yml`, `nodes.yml`). beelink's sudo needs a password, so run playbooks yourself in a terminal, e.g. `ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K`, dry run first with `--check --diff`. See `ansible/README.md`.
