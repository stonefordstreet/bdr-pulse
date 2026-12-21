const root = document.querySelector("main"),
  embedded = parent !== window;
const ext = location.protocol === "chrome-extension:";
if (!embedded) document.body.className = "preview";
const names = ["Accounts researched", "Conversations", "Meetings booked"];
const colours = ["#b59afa", "#ff807d", "#54ecc6"];
const paths = [
  "M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16M16 16l6 6",
  "M3 3h18v14H9l-6 5zM7 8h10M7 12h6",
  "M3 5h18v16H3zM3 10h18M8 2v6M16 2v6M8 15l3 3 5-6",
];
let mode = embedded ? "quiet" : "full",
  demo = false,
  week = false,
  settings = false,
  notice = "";
const fresh = () => ({ goals: [20, 5, 1], days: {} });
let live = fresh(),
  sample = fresh();
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((x) => String(x).padStart(2, "0"))
    .join("-");
}
sample.days[day()] = [14, 3, 1, 260, 24, 6];
sample.days[day(1)] = [19, 6, 2, 420, 40, 8];
function totals(db, n) {
  const out = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++)
    (db.days[day(i)] || []).forEach((v, j) => (out[j] += v));
  return out;
}
const money = (c) => "A$" + (c / 100).toFixed(2);
function csv(db) {
  return [
    "Date,Accounts,Conversations,Meetings,AI spend AUD,Calls,Connections",
    ...Object.keys(db.days)
      .sort()
      .map((k) =>
        [
          k,
          ...db.days[k].slice(0, 3),
          (db.days[k][3] / 100).toFixed(2),
          db.days[k][4] || 0,
          db.days[k][5] || 0,
        ].join(","),
      ),
  ].join("\n");
}
let follow = false;
function pace(db, now = new Date()) {
  const [start, end] = db.hours || [9, 17],
    hour = now.getHours() + now.getMinutes() / 60;
  const count = totals(db, 1)[4],
    target = db.target || 40,
    left = Math.max(0, target - count);
  const gap = Math.floor((target * (hour - start)) / (end - start)) - count;
  if (!left) return "Target met";
  if (hour >= end) return left + " short at close";
  return (
    (hour < start
      ? "Before shift"
      : gap > 0
        ? gap + " behind pace"
        : "On pace") +
    " · " +
    left +
    " left · " +
    Math.ceil(left / (end - Math.max(hour, start))) +
    "/h needed"
  );
}
function calls(db, t) {
  return `<div class="call"><small>CALLS · ${t[5]} connected</small>
 <div><strong>${t[4]}</strong> / ${(db.target || 40) * (week ? 7 : 1)} dials · <b>${t[4] ? ((100 * t[5]) / t[4]).toFixed(1) + "%" : "—"}</b></div>
 ${
   week
     ? ""
     : `<small id="pace">${pace(db)}</small>
 <nav><button id="dial">No answer</button><button class="active" id="connect">Connected</button></nav>
 <details><summary>Correct log</summary><nav><button id="missUndo">− Unanswered</button><button id="hitUndo">− Connected</button></nav></details>`
 }</div>`;
}
const escaped = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function reminders(db) {
  return `<form id="task"><label>Alias only · no personal details<input required maxlength="36" placeholder="Account 07"></label><label>Local date and time<input type="datetime-local" required></label><button class="active">Add reminder</button></form>
 ${(db.tasks || []).map((task, i) => `<article><b>${escaped(task.name)}<br><small>${task.at <= Date.now() ? "Due · " : ""}${new Date(task.at).toLocaleString("en-AU")}</small></b><button id="later${i}" title="Snooze 15 minutes">+15</button><button id="done${i}" title="Complete">✓</button></article>`).join("") || "<p>No open reminders.</p>"}`;
}

function render() {
  const scroll = root.querySelector?.("section")?.scrollTop || 0;
  const db = demo ? sample : live,
    n = week ? 7 : 1,
    t = totals(db, n);
  if (embedded) parent.postMessage(mode, "*");
  if (mode === "quiet") {
    root.innerHTML =
      '<button class="handle" id="rail" aria-label="Open Pulse">●</button>';
    return;
  }
  const rings = names
    .map((name, i) => {
      const pc = Math.round((100 * t[i]) / (db.goals[i] * n));
      return `<button id="ring${i}" title="${name} · ${t[i]} of ${db.goals[i] * n}" aria-label="${name} ${pc}%"><i style="--c:${colours[i]};--p:${Math.min(pc, 100)}%"><svg viewBox="0 0 24 24"><path d="${paths[i]}"/></svg></i>${pc}%</button>`;
    })
    .join("");
  const rail = `<aside><button id="quiet" aria-label="Hide rings">${demo ? "DEMO" : "›"}</button>${rings}<button id="settings" aria-label="Daily targets" style="font-size:21px">⚙</button></aside>`;
  if (mode === "rail") {
    root.innerHTML = rail;
    return;
  }
  const due = (db.tasks || []).filter((x) => x.at <= Date.now()).length;
  const body = follow
    ? reminders(db)
    : settings
      ? `<p>Daily targets · seven-day targets use seven calendar days.</p><form id="goals">${names.map((x, i) => `<label>${x}<input required type="number" min="1" max="9999" value="${db.goals[i]}"></label>`).join("")}<label>Daily calls<input required type="number" min="1" max="999" value="${db.target || 40}"></label>
 <label>Start hour (0–23)<input required type="number" min="0" max="23" value="${db.hours?.[0] ?? 9}"></label>
 <label>Finish hour (1–24)<input required type="number" min="1" max="24" value="${db.hours?.[1] ?? 17}"></label><button class="active">Save targets</button></form>`
      : `<nav><button id="today" class="${week ? "" : "active"}">Today</button><button id="week" class="${week ? "active" : ""}">Last 7 days</button></nav>${calls(db, t)}
 ${names.map((x, i) => `<article><b><small style="color:${colours[i]}">${x}</small><br>${t[i]} / ${db.goals[i] * n}</b>${week ? "" : `<button id="sub${i}" aria-label="Subtract ${x}">−</button><button id="add${i}" aria-label="Add ${x}">+</button>`}</article>`).join("")}
 <p>AI research spend per meeting booked</p><strong>${t[2] ? money(t[3] / t[2]) : "—"}</strong><p>${money(t[3])} logged · ${t[2]} booked</p>
 ${week ? "" : `<form id="cost"><label>Today's total AI spend (AUD)<input type="number" step=".01" min="0" max="99999" required value="${(t[3] / 100).toFixed(2)}"></label><button>Set daily total</button></form>`}`;
  root.innerHTML =
    `<section><header><div><span>∿</span> BDR Pulse</div><button id="rail" aria-label="Collapse">›</button></header><small>${demo ? "DEMO · Fictional data" : "My log · " + day()}</small><button id="follow">${follow ? "Back" : "Follow-ups"} · ${due} due</button><footer role="status">${notice}</footer>${body}<nav><button id="demo">${demo ? "Return to my log" : "Try demo"}</button><button id="csv">Export CSV</button></nav></section>` +
    rail;
  const panel = root.querySelector?.("section");
  if (panel) panel.scrollTop = scroll;
}
let date = day();
async function read() {
  try {
    live =
      (ext
        ? (await chrome.storage.local.get("pulse")).pulse
        : JSON.parse(localStorage.getItem("pulse"))) || fresh();
  } catch {
    notice = "Storage unavailable. Export before closing.";
  }
  for (const r of Object.values(live.days)) while (r.length < 6) r.push(0);
  render();
}
async function save() {
  if (!demo)
    try {
      if (ext) await chrome.storage.local.set({ pulse: live });
      else localStorage.setItem("pulse", JSON.stringify(live));
      notice = "Saved locally";
    } catch {
      notice = "Save failed. Export before closing.";
    }
  render();
}
function row() {
  return ((demo ? sample : live).days[day()] ??= [0, 0, 0, 0, 0, 0]);
}
root.onclick = (e) => {
  const id = e.target.closest("button")?.id;
  if (!id) return;
  notice = "";
  const db = demo ? sample : live;
  if (id === "follow") {
    follow = !follow;
    settings = false;
  }
  if (["settings", "demo"].includes(id) || id.startsWith("ring"))
    follow = false;
  if (["dial", "connect", "missUndo", "hitUndo"].includes(id)) {
    const r = row();
    if (id === "dial") r[4]++;
    if (id === "connect") {
      r[4]++;
      r[5]++;
    }
    if (id === "missUndo" && r[4] > r[5]) r[4]--;
    if (id === "hitUndo" && r[5]) {
      r[4]--;
      r[5]--;
    }
    return save();
  }
  if (/^(done|later)\d+$/.test(id)) {
    const i = Number(id.match(/\d+/)[0]);
    if (id.startsWith("done")) db.tasks.splice(i, 1);
    else db.tasks[i].at = Date.now() + 900000;
    db.tasks.sort((a, b) => a.at - b.at);
    return save();
  }
  if (["rail", "quiet"].includes(id)) mode = id;
  if (id.startsWith("ring")) {
    mode = "full";
    settings = false;
  }
  if (id === "settings") {
    settings = !settings || mode !== "full";
    mode = "full";
  }
  if (id === "demo") {
    demo = !demo;
    settings = false;
  }
  if (id === "today" || id === "week") week = id === "week";
  if (/^(add|sub)[012]$/.test(id)) {
    const i = +id[3],
      r = row();
    r[i] = Math.max(0, r[i] + (id.startsWith("add") ? 1 : -1));
    return save();
  }
  if (id === "csv") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv(demo ? sample : live)], { type: "text/csv" }),
    );
    a.download = "pulse-" + (demo ? "demo-" : "") + day() + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return;
  }
  render();
};
root.onsubmit = (e) => {
  e.preventDefault();
  if (day() !== date) {
    date = day();
    notice = "New day. Re-enter your figures.";
    render();
    return;
  }
  const db = demo ? sample : live;
  if (e.target.id === "task") {
    const [alias, time] = e.target.querySelectorAll("input");
    if (!alias.value.trim() || !Number.isFinite(Date.parse(time.value))) return;
    (db.tasks ??= []).push({
      name: alias.value.trim(),
      at: Date.parse(time.value),
    });
    db.tasks.sort((a, b) => a.at - b.at);
    return save();
  }
  const values = Array.from(
    e.target.querySelectorAll("input"),
    (x) => x.valueAsNumber,
  );
  if (e.target.id === "goals") {
    if (values[4] >= values[5]) {
      notice = "Finish must be after start";
      render();
      return;
    }
    db.goals = values.slice(0, 3);
    db.target = values[3];
    db.hours = values.slice(4);
    settings = false;
  } else row()[3] = Math.round(values[0] * 100);
  return save();
};
setInterval(() => {
  const db = demo ? sample : live;
  const label = root.querySelector("#pace");
  if (label) label.textContent = pace(db);
  const button = root.querySelector("#follow");
  if (button)
    button.textContent =
      (follow ? "Back" : "Follow-ups") +
      " · " +
      (db.tasks || []).filter((x) => x.at <= Date.now()).length +
      " due";
  if (date !== day()) {
    date = day();
    notice = "";
    render();
  }
}, 15000);
if (ext)
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.pulse) {
      live = changes.pulse.newValue || fresh();
      if (!demo && !document.activeElement?.matches("input")) render();
    }
  });
read();
