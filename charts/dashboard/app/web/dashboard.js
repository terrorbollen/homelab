// The start page: service grid, filter, Cmd+K palette and clock.
const lan = (host, path = "/") => `http://${host}.192.168.0.36.nip.io${path}`;
const icon = (name) => `https://cdn.jsdelivr.net/gh/selfhst/icons/svg/${name}.svg`;

const groups = [
  {
    name: "Arr stack",
    accent: "from-sky-400 to-cyan-300",
    services: [
      {
        name: "Seerr",
        desc: "Request movies & shows",
        url: lan("seerr"),
        icon: icon("overseerr"),
      },
      {
        name: "Sonarr",
        desc: "TV series",
        url: lan("media", "/sonarr/"),
        icon: icon("sonarr"),
      },
      {
        name: "Radarr",
        desc: "Movies",
        url: lan("media", "/radarr/"),
        icon: icon("radarr"),
      },
      {
        name: "Prowlarr",
        desc: "Indexers",
        url: lan("media", "/prowlarr/"),
        icon: icon("prowlarr"),
      },
      {
        name: "Bazarr",
        desc: "Subtitles",
        url: lan("media", "/bazarr/"),
        icon: icon("bazarr"),
      },
      {
        name: "Transmission",
        desc: "Downloads over VPN",
        url: lan("media", "/transmission/"),
        icon: icon("transmission"),
      },
    ],
  },
  {
    name: "Media & apps",
    accent: "from-fuchsia-400 to-pink-300",
    services: [
      {
        name: "Emby",
        desc: "Streaming",
        url: lan("media"),
        icon: icon("emby"),
      },
      {
        name: "Jellyfin",
        desc: "Streaming",
        url: lan("media", "/jellyfin/"),
        icon: icon("jellyfin"),
      },
      {
        name: "Immich",
        desc: "Photos",
        url: lan("immich"),
        icon: icon("immich"),
      },
      {
        name: "Obsidian LiveSync",
        desc: "CouchDB admin",
        url: lan("obsidian-livesync", "/_utils/"),
        icon: icon("obsidian"),
      },
      {
        name: "Portfolio",
        desc: "friis-jespersen.dev",
        url: "https://friis-jespersen.dev",
        icon: icon("homepage"),
      },
    ],
  },
  {
    name: "Infrastructure",
    accent: "from-amber-300 to-orange-400",
    services: [
      {
        name: "Argo CD",
        desc: "GitOps",
        url: lan("argocd"),
        icon: icon("argo-cd"),
      },
      {
        name: "Grafana",
        desc: "Metrics & logs",
        url: lan("grafana"),
        icon: icon("grafana"),
      },
      {
        name: "Traefik",
        desc: "Ingress",
        url: lan("traefik", "/dashboard/"),
        icon: icon("traefik"),
      },
    ],
  },
];

const root = document.getElementById("groups");
for (const group of groups) {
  const section = document.createElement("section");
  section.innerHTML = `
  <h2 class="mb-4 flex items-center gap-3 text-sm font-semibold uppercase tracking-widest text-slate-400">
    <span class="h-2 w-2 rounded-full bg-gradient-to-r ${group.accent}"></span>${group.name}
    <span class="h-px flex-1 bg-white/10"></span>
  </h2>
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"></div>`;
  const grid = section.querySelector("div");
  for (const s of group.services) {
    const a = document.createElement("a");
    a.href = s.url;
    a.dataset.search = `${s.name} ${s.desc} ${group.name}`.toLowerCase();
    a.className =
      "group relative flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-sky-400/60";
    a.innerHTML = `
    <div class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/5 ring-1 ring-white/10">
      <img src="${s.icon}" alt="" class="h-8 w-8" onerror="this.replaceWith('${s.name[0]}')">
    </div>
    <div class="min-w-0 flex-1">
      <div class="font-medium">${s.name}</div>
      <div class="truncate text-sm text-slate-400">${s.desc}</div>
    </div>
    <span class="status h-2 w-2 rounded-full bg-slate-600" title="Checking…"></span>`;
    grid.append(a);
    // no-cors yields an opaque response: it can't show HTTP status, only that the host answered.
    const dot = a.querySelector(".status");
    fetch(s.url, { mode: "no-cors", signal: AbortSignal.timeout(5000) })
      .then(() => {
        dot.className = "status h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400";
        dot.title = "Reachable";
      })
      .catch(() => {
        dot.className = "status h-2 w-2 rounded-full bg-rose-500";
        dot.title = "Unreachable";
      });
  }
  root.append(section);
}

const search = document.getElementById("search");
const visible = () => [...root.querySelectorAll("a")].filter((a) => !a.hidden);
search.addEventListener("input", () => {
  const q = search.value.trim().toLowerCase();
  for (const a of root.querySelectorAll("a")) a.hidden = !a.dataset.search.includes(q);
  for (const section of root.children) section.hidden = !section.querySelector("a:not([hidden])");
});
search.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && visible()[0]) location.href = visible()[0].href;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    e.preventDefault();
    search.focus();
  }
  if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    openPalette();
  }
});

// fzf-style: the query's letters must appear in order; runs of consecutive
// letters and matches at word starts score higher. Returns null on no match.
const fuzzy = (query, text) => {
  const t = text.toLowerCase();
  const hits = [];
  let score = 0,
    from = 0;
  for (const ch of query.toLowerCase()) {
    const i = t.indexOf(ch, from);
    if (i < 0) return null;
    score += 1 + (i === from && hits.length ? 3 : 0) + (i === 0 || t[i - 1] === " " ? 2 : 0);
    hits.push(i);
    from = i + 1;
  }
  return { score: score - (hits[0] ?? 0) * 0.1, hits };
};

const services = groups.flatMap((g) => g.services.map((s) => ({ ...s, group: g.name })));
const palette = document.getElementById("palette");
const paletteInput = document.getElementById("palette-input");
const paletteResults = document.getElementById("palette-results");
let results = [],
  selected = 0;

const renderPalette = () => {
  results = services
    .map((s) => ({
      s,
      m: fuzzy(paletteInput.value, `${s.name} ${s.desc} ${s.group}`),
    }))
    .filter((r) => r.m)
    .sort((a, b) => b.m.score - a.m.score);
  selected = Math.min(selected, Math.max(results.length - 1, 0));
  paletteResults.innerHTML = results.length
    ? ""
    : `<li class="px-3 py-6 text-center text-sm text-slate-500">No matches</li>`;
  results.forEach(({ s, m }, i) => {
    const name = [...s.name]
      .map((c, j) => (m.hits.includes(j) ? `<span class="text-sky-400">${c}</span>` : c))
      .join("");
    const li = document.createElement("li");
    li.className = `flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === selected ? "bg-white/10" : ""}`;
    li.innerHTML = `
    <img src="${s.icon}" alt="" class="h-6 w-6">
    <span class="flex-1 font-medium">${name}</span>
    <span class="text-xs text-slate-500">${s.group}</span>`;
    li.addEventListener("click", () => (location.href = s.url));
    li.addEventListener("mousemove", () => {
      if (selected !== i) {
        selected = i;
        renderPalette();
      }
    });
    paletteResults.append(li);
  });
  paletteResults.children[selected]?.scrollIntoView({ block: "nearest" });
};

const openPalette = () => {
  paletteInput.value = "";
  selected = 0;
  renderPalette();
  palette.showModal();
};

paletteInput.addEventListener("input", () => {
  selected = 0;
  renderPalette();
});
paletteInput.addEventListener("keydown", (e) => {
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length) {
    e.preventDefault();
    selected = (selected + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
    renderPalette();
  }
  if (e.key === "Enter" && results[selected]) location.href = results[selected].s.url;
});
palette.addEventListener("click", (e) => {
  if (e.target === palette) palette.close();
});

const tick = () => {
  const now = new Date();
  const h = now.getHours();
  document.getElementById("greeting").textContent =
    h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  document.getElementById("clock").textContent = now.toLocaleString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
};
tick();
setInterval(tick, 10000);

// Nothing alerts on a failed backup, so this line is where one shows up.
const backup = document.getElementById("backup");
backup.href = lan("argocd", "/applications/argocd/backup");
const tones = {
  ok: ["text-slate-400", "bg-emerald-400"],
  running: ["text-slate-400", "bg-sky-400 animate-pulse"],
  bad: ["text-rose-400", "bg-rose-500 shadow-[0_0_8px] shadow-rose-500"],
  unknown: ["text-amber-300", "bg-amber-400"],
};
const ago = (iso) => {
  const h = (Date.now() - Date.parse(iso)) / 3600000;
  return h < 1 ? `${Math.round(h * 60)} min ago` : h < 48 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} days ago`;
};
const size = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`);
// R2's free storage; past it, storage is billed.
const R2_FREE_GB = 10;
const showBackup = (tone, text, title) => {
  const [textClass, dotClass] = tones[tone];
  backup.classList.remove(...Object.values(tones).map(([t]) => t));
  backup.classList.add(textClass);
  backup.querySelector(".dot").className = `dot h-2 w-2 rounded-full ${dotClass}`;
  backup.querySelector(".text").textContent = text;
  backup.title = title;
  backup.hidden = false;
};
const loadBackup = () =>
  fetch("/api/backup", { signal: AbortSignal.timeout(10000) })
    .then(async (res) => {
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      return body;
    })
    .then(({ lastSuccess, latest, stale }) => {
      let good = lastSuccess ? `last good ${ago(lastSuccess.finishedAt)}` : "no good backup yet";
      if (lastSuccess?.uploadBytes != null)
        good += ` · ${size(lastSuccess.uploadBytes)} · R2 ${(lastSuccess.bucketBytes / 1e9).toFixed(1)} of ${R2_FREE_GB} GB`;
      const status = latest?.status;
      const text =
        status === "failed"
          ? `Last backup failed · ${good}`
          : status === "running"
            ? `Backup running · ${good}`
            : stale
              ? `Backup overdue · ${good}`
              : `Backup ok · ${good}`;
      const tone = stale || status === "failed" ? "bad" : status === "running" ? "running" : "ok";
      showBackup(tone, text, latest ? `Latest run started ${new Date(latest.startedAt).toLocaleString()}` : "");
    })
    .catch((e) => showBackup("unknown", "Backup status unavailable", e.message));
loadBackup();
setInterval(loadBackup, 5 * 60000);
