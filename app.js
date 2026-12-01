let episodeData = null;
let selectedSegment = null;
let selectedCategory = "ALL";
let searchQuery = "";

async function init() {
  try {
    const response = await fetch("data/up-first-nov-20.json");
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }
    episodeData = await response.json();
    renderHeader();
    renderStats();
    renderSegments();
    renderEntities();
    renderQuotes();
    setupEventListeners();
  } catch (err) {
    document.getElementById("program-title").textContent = "Error loading transcript JSON";
    document.getElementById("episode-meta").textContent = err.message;
  }
}

function renderHeader() {
  const meta = episodeData.episode_metadata;
  document.getElementById("program-title").textContent = `${meta.program} — Structured Transcript Explorer`;
  document.getElementById("episode-meta").textContent = `${meta.date} • Hosts: ${meta.hosts.join(" & ")}`;
  document.getElementById("source-note").textContent = meta.source_note;
}

function renderStats() {
  document.getElementById("stat-segments").textContent = episodeData.topic_segments.length;
  document.getElementById("stat-sources").textContent = episodeData.sources_and_entities.length;
  document.getElementById("stat-quotes").textContent = episodeData.notable_quotes.length;
}

function renderSegments() {
  const container = document.getElementById("segments-container");
  container.innerHTML = "";

  episodeData.topic_segments.forEach((seg) => {
    const card = document.createElement("article");
    card.className = "segment-card" + (selectedSegment === seg.segment_order ? " active" : "");
    card.innerHTML = `
      <span class="segment-badge">Segment ${seg.segment_order}</span>
      <h3>${seg.title}</h3>
      <div class="segment-correspondent">${seg.correspondent}</div>
      <p class="segment-summary">${seg.summary}</p>
    `;

    card.addEventListener("click", () => {
      selectedSegment = selectedSegment === seg.segment_order ? null : seg.segment_order;
      updateRawComparisonBox();
      renderSegments();
      renderEntities();
      renderQuotes();
    });

    container.appendChild(card);
  });
}

function updateRawComparisonBox() {
  const box = document.getElementById("raw-compare-box");
  if (!selectedSegment) {
    box.classList.add("hidden");
    return;
  }
  const seg = episodeData.topic_segments.find((s) => s.segment_order === selectedSegment);
  if (!seg) return;

  document.getElementById("compare-cue").textContent = `Opening cue: "${seg.opening_cue}"`;
  document.getElementById("compare-raw-text").textContent = seg.raw_excerpt;
  box.classList.remove("hidden");
}

function renderEntities() {
  const tbody = document.getElementById("entities-tbody");
  tbody.innerHTML = "";

  const filtered = episodeData.sources_and_entities.filter((item) => {
    const matchesSegment = selectedSegment === null || item.segment === selectedSegment;
    const matchesCategory = selectedCategory === "ALL" || item.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.role.toLowerCase().includes(q) ||
      item.context.toLowerCase().includes(q);
    return matchesSegment && matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5">No matching entities for the current filter.</td></tr>`;
    return;
  }

  filtered.forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${item.name}</strong></td>
      <td><span class="cat-tag">${item.category}</span></td>
      <td>${item.role}</td>
      <td>Segment ${item.segment}</td>
      <td>${item.context}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderQuotes() {
  const container = document.getElementById("quotes-container");
  container.innerHTML = "";

  const filtered = episodeData.notable_quotes.filter(
    (q) => selectedSegment === null || q.segment === selectedSegment
  );

  if (filtered.length === 0) {
    container.innerHTML = `<p>No standalone quotes isolated for Segment ${selectedSegment}.</p>`;
    return;
  }

  filtered.forEach((q) => {
    const card = document.createElement("div");
    card.className = "quote-card";
    card.innerHTML = `
      <blockquote>"${q.quote}"</blockquote>
      <div class="quote-footer">
        <span><strong>${q.speaker}</strong> — ${q.role} (Segment ${q.segment})</span>
        <button class="btn-secondary copy-btn" type="button">Copy Quote</button>
      </div>
    `;

    card.querySelector(".copy-btn").addEventListener("click", (e) => {
      navigator.clipboard.writeText(`"${q.quote}" — ${q.speaker} (${q.role})`);
      e.target.textContent = "Copied!";
      setTimeout(() => (e.target.textContent = "Copy Quote"), 1500);
    });

    container.appendChild(card);
  });
}

function setupEventListeners() {
  document.getElementById("reset-segment-btn").addEventListener("click", () => {
    selectedSegment = null;
    updateRawComparisonBox();
    renderSegments();
    renderEntities();
    renderQuotes();
  });

  document.querySelectorAll("#category-filters .pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#category-filters .pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedCategory = btn.dataset.category;
      renderEntities();
    });
  });

  document.getElementById("entity-search").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderEntities();
  });
}

init();
