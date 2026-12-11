# homelab

- Tools are pinned in `.mise.toml`; run `mise install` once.
- Before committing, run `mise run fmt` and then `mise run lint`. The dashboard app also has its own `bun run verify`, which `lint` calls.
- Host setup lives in `ansible/` (`storage.yml`, `ssh.yml`, `nodes.yml`, `boot.yml`, `tailscale.yml`). beelink's sudo needs a password, so run playbooks yourself in a terminal, e.g. `ansible-playbook -i ansible/inventory.yml ansible/storage.yml -K`, dry run first with `--check --diff`. See `docs/ansible.md`.
- Decisions live in `docs/adr/` (copy `template.md`, take the next number, add a row to `index.md`). Write one when choosing between real alternatives or making a choice that's hard to reverse; skip routine config.
- Before proposing a design change, check `docs/adr/` for an ADR that rejected or deferred it; if its "Revisit when" isn't met, say so instead of re-proposing.
