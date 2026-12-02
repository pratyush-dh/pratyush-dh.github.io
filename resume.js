// Resume panel: job, project and research details open on request. Education stays open.
// The text stays in index.html; without this script the full resume still shows.
(() => {
  const panel = document.getElementById("resume-panel");
  if (!panel) return;
  panel.classList.add("js-resume");
  const cards = [];

  // Experience as a timeline: the dates move out of the details line into their own column
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const monthIndex = (text) => {
    const m = text.trim().match(/^([A-Za-z]+)\s+(\d{4})$/);
    return m ? Number(m[2]) * 12 + MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) : null;
  };
  const length = (n) => {
    const years = Math.floor(n / 12), months = n % 12, say = (v, unit) => `${v} ${unit}${v === 1 ? "" : "s"}`;
    return [years && say(years, "year"), months && say(months, "month")].filter(Boolean).join(" ");
  };
  panel.querySelectorAll("ol.timeline[data-timeline] > .timeline-item").forEach((item) => {
    const meta = item.querySelector(":scope > .timeline-meta");
    if (!meta) return;
    const parts = meta.textContent.split("\u00b7").map((s) => s.trim());
    const range = parts.pop();
    const [from, to] = range.split("\u2013").map((s) => s.trim());
    const a = monthIndex(from || ""), b = monthIndex(to || "");
    if (a === null || b === null) return;
    meta.textContent = parts.join(" \u00b7 ");
    const short = (n) => `${MONTHS[n % 12][0].toUpperCase()}${MONTHS[n % 12].slice(1)} ${Math.floor(n / 12)}`;
    const when = document.createElement("div");
    when.className = "rs-when";
    when.innerHTML = `<b>${short(a)} \u2013 ${short(b)}</b><span>${length(b - a + 1)}</span>`;
    item.prepend(when);
  });

  panel.querySelectorAll("ol.timeline[data-collapse]").forEach((list) => {
    const mine = [...list.querySelectorAll(":scope > .timeline-item")].map((item) => {
      const card = document.createElement("div");
      card.className = "rs-card";
      const title = item.querySelector("h4");
      const when = item.querySelector(":scope > .rs-when");
      const meta = item.querySelector(":scope > .timeline-meta");
      const body = document.createElement("div");
      body.className = "rs-body";
      [...item.children].filter((el) => el !== title && el !== meta && el !== when).forEach((el) => body.appendChild(el));
      card.append(title);
      if (meta) {
        card.append(meta);
      } else {
        // entries without a role and date line get one line saying what they are
        const preview = document.createElement("p");
        preview.className = "rs-preview";
        preview.textContent = (body.querySelector("li, p")?.textContent || "").replace(/\s+/g, " ").trim();
        card.append(preview);
      }
      card.append(body);
      item.appendChild(card);
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-expanded", "false");
      return card;
    });
    cards.push(...mine);

    // "Expand all" beside the section heading
    const heading = list.previousElementSibling;
    const row = document.createElement("div");
    row.className = "rs-head";
    const all = document.createElement("button");
    all.type = "button";
    all.className = "rs-all";
    heading.before(row);
    row.append(heading, all);
    const label = () => { all.textContent = mine.every((c) => c.classList.contains("open")) ? "Collapse all" : "Expand all"; };
    all.addEventListener("click", () => {
      const open = !mine.every((c) => c.classList.contains("open"));
      mine.forEach((c) => setOpen(c, open));
      label();
    });
    list.addEventListener("click", label);
    list.addEventListener("keyup", label);
    label();
  });

  function setOpen(card, open) {
    card.classList.toggle("open", open);
    card.setAttribute("aria-expanded", open);
  }
  cards.forEach((card) => {
    card.addEventListener("click", (e) => {
      if (!e.target.closest("a, .rs-body")) setOpen(card, !card.classList.contains("open"));
    });
    card.addEventListener("keydown", (e) => {
      if (e.target === card && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        setOpen(card, !card.classList.contains("open"));
      }
    });
  });

  // Printing should show everything
  window.addEventListener("beforeprint", () => cards.forEach((c) => setOpen(c, true)));
})();

// Training and certification as survey benchmark discs joined by a traverse line
(() => {
  const list = document.querySelector("#resume-panel ul[data-benchmarks]");
  if (!list) return;
  const NS = "http://www.w3.org/2000/svg";
  const wrap = document.createElement("div");
  wrap.className = "bm";
  const line = document.createElementNS(NS, "svg");
  line.setAttribute("class", "bm-traverse");
  line.setAttribute("aria-hidden", "true");
  line.appendChild(document.createElementNS(NS, "polyline"));
  const plate = document.createElement("div");
  plate.className = "bm-plate";
  plate.setAttribute("aria-live", "polite");
  list.before(wrap);
  wrap.append(line, list);
  wrap.after(plate);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const discs = [...list.children].map((li, i) => {
    const d = li.dataset;
    const full = li.textContent.replace(/\s+/g, " ").trim();
    const title = full.split("\u2014")[0].replace(/\(.*?\)/g, "").trim();
    const year = (d.date || "").match(/\d{4}$/)?.[0] || "";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bm-disc" + (d.url ? " proof" : "");
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", full);
    b.innerHTML = `<svg viewBox="-60 -60 120 120" aria-hidden="true">
      <circle class="plate" r="57"/><circle class="rim" r="40"/>
      <path id="bm-top-${i}" d="M -46 0 A 46 46 0 0 1 46 0" fill="none"/>
      <path id="bm-low-${i}" d="M -52 0 A 52 52 0 0 0 52 0" fill="none"/>
      <text class="ring"><textPath href="#bm-top-${i}" startOffset="50%">${esc(d.issuer.split(" \u00b7 ")[0].toUpperCase())}</textPath></text>
      <text class="ring"><textPath href="#bm-low-${i}" startOffset="50%">${esc(d.kind.toUpperCase())}</textPath></text>
      <path class="station" d="M0 -29 L7 -17 L-7 -17 Z"/><circle class="station" cy="-21" r="1.4"/>
      <text class="code" y="9">${esc(d.code)}</text><text class="year" y="26">${esc(year)}</text>
    </svg><span>${esc(title)}</span>`;
    li.textContent = "";
    li.appendChild(b);
    b.addEventListener("click", () => select(i));
    return { b, title, full, d };
  });

  function select(i) {
    discs.forEach((x, k) => x.b.setAttribute("aria-pressed", k === i));
    const { title, d } = discs[i];
    plate.innerHTML = `<div><strong>${esc(title)}</strong><p>${esc([d.issuer, d.kind, d.date].filter(Boolean).join(" \u00b7 "))}</p></div>`
      + `<span class="bm-links">`
      + (d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">View certificate</a>` : "")
      + (d.verify ? `<a class="alt" href="${esc(d.verify)}" target="_blank" rel="noopener">Verify on Coursera</a>` : "")
      + `</span>`;
  }

  function traverse() {
    const base = wrap.getBoundingClientRect();
    if (!base.width) return;
    const points = discs.map(({ b }) => {
      const r = b.querySelector("svg").getBoundingClientRect();
      return `${r.left - base.left + r.width / 2},${r.top - base.top + r.height / 2}`;
    });
    line.firstChild.setAttribute("points", points.join(" "));
  }
  new ResizeObserver(traverse).observe(wrap);
  document.querySelectorAll('[data-open="resume-panel"]').forEach((a) => a.addEventListener("click", () => setTimeout(traverse, 450)));
  select(Math.max(0, discs.map((x) => Boolean(x.d.url)).lastIndexOf(true)));
})();
