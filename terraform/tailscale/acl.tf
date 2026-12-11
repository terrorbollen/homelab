resource "tailscale_acl" "policy" {
  acl = <<-EOF
    {
      "tagOwners": {
        // The nodes themselves; see ansible/tailscale.yml
        "tag:node": ["${var.owner}"],
      },

      // Only the owner initiates connections. The tagged nodes get no rules,
      // so a compromised node can't reach the owner's devices.
      "acls": [
        {
          "action": "accept",
          "src":    ["${var.owner}"],
          "dst": [
            // beelink: Traefik, SSH and the Kubernetes API
            "192.168.0.36:80,443,22,6443",
            // cube01 and cube02
            "192.168.0.32:22",
            "192.168.0.2:22",
            // The nodes' own Tailscale addresses
            "tag:node:22",
          ],
        },
      ],

      // Must match the routes in ansible/tailscale.yml
      "autoApprovers": {
        "routes": {
          "192.168.0.36/32": ["tag:node"],
          "192.168.0.32/32": ["tag:node"],
          "192.168.0.2/32":  ["tag:node"],
        },
      },

      "tests": [
        {
          "src": "${var.owner}",
          "accept": [
            "192.168.0.36:80",
            "192.168.0.36:443",
            "192.168.0.36:22",
            "192.168.0.36:6443",
            "192.168.0.32:22",
            "192.168.0.2:22",
            "tag:node:22",
          ],
          "deny": [
            // The router admin page must stay unreachable
            "192.168.0.1:80",
            "192.168.0.1:443",
            "10.42.0.1:80",
            "10.43.0.1:443",
            "192.168.0.32:80",
            "tag:node:80",
          ],
        },
      ],
    }
  EOF
}

resource "tailscale_tailnet_settings" "settings" {
  devices_approval_on = true
}
