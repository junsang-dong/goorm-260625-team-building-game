const TEAM_THEMES = {
  sailing: ["Discovery", "Explorer", "Voyager", "Navigator", "Odyssey", "Pioneer"],
  space: ["Orion", "Apollo", "Nova", "Galaxy", "Cosmos", "Aurora"],
  forest: ["Oak", "Maple", "Birch", "Cedar", "Willow", "Pine"],
  animal: ["Acorn", "Rabbit", "Fox", "Bear", "Squirrel", "Maple"],
  ai: ["GPT", "Claude", "Gemini", "Nova", "Neuron", "Vector"],
  pirate: ["Black Pearl", "Compass", "Kraken", "Captain", "Treasure", "Corsair"],
  nation: ["Korea", "Japan", "Canada", "Brazil", "Italy", "Australia"],
};

const STORAGE_KEY = "forest-team-shuffle-state-v1";
const CARD_EMOJIS = ["🙂", "🌿", "🍀", "🦊", "🐻", "🐰", "🌼"];

const state = {
  sourceFileName: "",
  names: [],
  duplicates: [],
  groups: [],
  revealMembers: true,
  groupCount: 4,
  themeKey: "sailing",
  running: false,
};

const el = {
  fileInput: document.getElementById("fileInput"),
  groupCount: document.getElementById("groupCount"),
  themeSelect: document.getElementById("themeSelect"),
  buildBtn: document.getElementById("buildTeamsBtn"),
  shuffleAgainBtn: document.getElementById("shuffleAgainBtn"),
  showAllBtn: document.getElementById("showAllBtn"),
  copyBtn: document.getElementById("copyBtn"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  exportMdBtn: document.getElementById("exportMdBtn"),
  resetBtn: document.getElementById("resetBtn"),
  warningBox: document.getElementById("warningBox"),
  buildDate: document.getElementById("buildDate"),
  statusPill: document.getElementById("statusPill"),
  bucketGrid: document.getElementById("bucketGrid"),
  fallingLayer: document.getElementById("fallingLayer"),
  modal: document.getElementById("teamModal"),
  modalTitle: document.getElementById("modalTitle"),
  modalBody: document.getElementById("modalBody"),
  modalCloseBtn: document.getElementById("modalCloseBtn"),
};

init();

function init() {
  updateBuildDate();
  setupThemeOptions();
  restoreState();
  bindEvents();
  renderBuckets();
  updateControls();
}

function updateBuildDate() {
  if (!el.buildDate) return;
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  el.buildDate.textContent = `${year}.${month}`;
}

function bindEvents() {
  el.fileInput.addEventListener("change", onFileSelected);
  el.groupCount.addEventListener("change", (event) => {
    state.groupCount = Number(event.target.value);
    persistState();
    renderBuckets();
    updateControls();
  });
  el.themeSelect.addEventListener("change", (event) => {
    state.themeKey = event.target.value;
    persistState();
    renderBuckets();
    updateControls();
  });

  el.buildBtn.addEventListener("click", () => runTeamBuild(false));
  el.shuffleAgainBtn.addEventListener("click", () => runTeamBuild(true));
  el.showAllBtn.addEventListener("click", openAllTeamsModal);
  el.copyBtn.addEventListener("click", copyTeamsToClipboard);
  el.exportCsvBtn.addEventListener("click", () => exportTeams("csv"));
  el.exportMdBtn.addEventListener("click", () => exportTeams("md"));
  el.resetBtn.addEventListener("click", resetAll);

  el.modal.addEventListener("click", (event) => {
    const target = event.target;
    if (target instanceof HTMLElement && target.dataset.closeModal === "true") {
      closeModal();
    }
  });
  el.modalCloseBtn.addEventListener("click", closeModal);
}

function setupThemeOptions() {
  const entries = [
    ["sailing", "Sailing"],
    ["space", "Space"],
    ["forest", "Forest"],
    ["animal", "Animal Crossing Style"],
    ["ai", "AI"],
    ["pirate", "Pirate"],
    ["nation", "Nations"],
  ];

  for (const [key, label] of entries) {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = label;
    el.themeSelect.append(option);
  }
}

async function onFileSelected(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    state.sourceFileName = file.name;
    applyRawText(file.name, text);
  } catch (_error) {
    showMessage("An error occurred while reading the file.", true);
    el.statusPill.textContent = "File read failed";
  }
}

function applyRawText(fileName, text) {
  const extension = fileName.split(".").pop()?.toLowerCase() || "";
  let candidates = [];

  if (extension === "csv") {
    candidates = parseCsv(text);
  } else if (extension === "md" || extension === "markdown") {
    candidates = parseMarkdown(text);
  } else {
    candidates = parsePlainText(text);
  }

  const { cleaned, duplicates } = cleanNames(candidates);
  state.names = cleaned;
  state.duplicates = duplicates;
  state.groups = [];
  state.revealMembers = true;

  validateNames();
  renderBuckets();
  persistState();
}

function parsePlainText(text) {
  return text.split(/\r?\n/);
}

function parseCsv(text) {
  const result = Papa.parse(text, { header: true, skipEmptyLines: true });
  if (result.meta.fields?.length) {
    const firstField = result.meta.fields[0];
    return result.data.map((row) => row[firstField]);
  }

  const fallback = Papa.parse(text, { header: false, skipEmptyLines: true });
  return fallback.data.map((row) => row[0]);
}

function parseMarkdown(text) {
  const tokens = marked.lexer(text);
  const extracted = [];
  tokens.forEach((token) => {
    if (token.type === "list") {
      token.items.forEach((item) => extracted.push(item.text));
    } else if (token.type === "paragraph") {
      extracted.push(token.text);
    }
  });
  return extracted.length ? extracted : text.split(/\r?\n/);
}

function cleanNames(candidates) {
  const duplicates = [];
  const seen = new Set();
  const cleaned = [];

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const oneLine = raw.replace(/\s+/g, " ").trim();
    if (!oneLine || oneLine.toLowerCase() === "name") continue;
    if (seen.has(oneLine)) {
      duplicates.push(oneLine);
      continue;
    }
    seen.add(oneLine);
    cleaned.push(oneLine);
  }

  return { cleaned, duplicates: [...new Set(duplicates)] };
}

function validateNames() {
  const messages = [];
  const count = state.names.length;

  if (state.duplicates.length) {
    messages.push(`Duplicate names removed automatically: ${state.duplicates.join(", ")}`);
  }
  if (count < 20) {
    messages.push(`At least 20 names are required. Current: ${count}.`);
    showMessage(messages.join("\n"), true);
    el.statusPill.textContent = "Not enough names";
    updateControls();
    return false;
  }
  if (count > 30) {
    messages.push(`Up to 30 names are allowed. Current: ${count}.`);
    showMessage(messages.join("\n"), true);
    el.statusPill.textContent = "Too many names";
    updateControls();
    return false;
  }

  messages.push(`${count} names are ready.`);
  showMessage(messages.join("\n"), false);
  el.statusPill.textContent = `${state.sourceFileName || "Roster"} · ${count} ready`;
  updateControls();
  return true;
}

function runTeamBuild(isShuffleAgain) {
  if (state.running) return;
  if (!state.names.length) {
    showMessage("Please upload a roster file first.", true);
    return;
  }
  if (!validateNames()) return;

  const randomized = fisherYates([...state.names]);
  const teamNames = TEAM_THEMES[state.themeKey].slice(0, state.groupCount);
  const groups = distributeBalanced(randomized, teamNames);
  state.groups = groups;
  state.revealMembers = false;
  state.running = true;
  updateControls();
  el.statusPill.textContent = isShuffleAgain ? "Shuffling again..." : "Cards are falling...";
  renderBuckets();
  persistState();

  animateFallingCards(groups)
    .then(() => {
      state.running = false;
      state.revealMembers = true;
      renderBuckets();
      updateControls();
      showMessage("Team building complete!", false, true);
      el.statusPill.textContent = "Done! Click a bucket to view members.";
      persistState();
    })
    .catch(() => {
      state.running = false;
      updateControls();
      showMessage("An issue occurred during animation.", true);
    });
}

function fisherYates(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function distributeBalanced(names, teamNames) {
  const buckets = teamNames.map((name) => ({ name, members: [] }));
  names.forEach((person, index) => {
    buckets[index % buckets.length].members.push(person);
  });
  return buckets;
}

function renderBuckets() {
  el.bucketGrid.innerHTML = "";
  const fallbackTeamNames = TEAM_THEMES[state.themeKey].slice(0, state.groupCount);
  const groups = state.groups.length
    ? state.groups
    : fallbackTeamNames.map((name) => ({ name, members: [] }));

  groups.forEach((group, idx) => {
    const visibleMembers = state.revealMembers ? group.members : [];
    const card = document.createElement("article");
    card.className = "bucket-card";
    card.dataset.groupIndex = String(idx);
    card.innerHTML = `
      <h3 class="bucket-title">🌲 ${group.name}</h3>
      <p class="bucket-count">${group.members.length} members</p>
      <ol class="bucket-list">
        ${visibleMembers.slice(0, 8).map((member) => `<li>${escapeHtml(member)}</li>`).join("")}
      </ol>
    `;
    card.addEventListener("click", () => openTeamModal(idx));
    el.bucketGrid.append(card);
  });
}

function animateFallingCards(groups) {
  el.fallingLayer.innerHTML = "";
  const queue = [];

  groups.forEach((group, groupIndex) => {
    group.members.forEach((member) => {
      queue.push({ member, groupIndex });
    });
  });

  const shuffledQueue = fisherYates(queue);
  const timelines = shuffledQueue.map((entry, idx) => createCardDrop(entry, idx));
  return Promise.all(timelines);
}

function createCardDrop(entry, index) {
  return new Promise((resolve) => {
    const card = document.createElement("div");
    card.className = "fall-card";
    card.innerHTML = `<span class="emoji">${CARD_EMOJIS[index % CARD_EMOJIS.length]}</span>${escapeHtml(entry.member)}`;
    el.fallingLayer.append(card);

    const layerRect = el.fallingLayer.getBoundingClientRect();
    const targetBucket = el.bucketGrid.children[entry.groupIndex];
    const bucketRect = targetBucket.getBoundingClientRect();

    const startX = 18 + Math.random() * Math.max(30, layerRect.width - 170);
    const startY = -70 - Math.random() * 70;
    const endX = bucketRect.left - layerRect.left + 20 + Math.random() * 40;
    const endY = bucketRect.top - layerRect.top + 44 + Math.random() * 32;
    const duration = 0.6 + Math.random() * 1.2;
    const wobble = (Math.random() * 30 - 15).toFixed(2);

    gsap.set(card, { x: startX, y: startY, rotate: -12, opacity: 0.98 });

    gsap.to(card, {
      delay: index * 0.06,
      duration,
      x: endX,
      y: endY,
      rotate: Number(wobble),
      ease: "power2.in",
    });

    gsap.to(card, {
      delay: index * 0.06 + duration,
      duration: 0.25,
      scale: 1.06,
      yoyo: true,
      repeat: 1,
      ease: "bounce.out",
      onComplete: () => {
        card.remove();
        resolve();
      },
    });
  });
}

function openTeamModal(groupIndex) {
  if (!state.groups.length) return;
  if (!state.revealMembers) {
    showMessage("You can view members after the animation ends.", true);
    return;
  }
  const group = state.groups[groupIndex];
  if (!group) return;

  el.modalTitle.textContent = `${group.name} (${group.members.length} members)`;
  el.modalBody.innerHTML = `<ul>${group.members.map((name) => `<li>${escapeHtml(name)}</li>`).join("")}</ul>`;
  el.modal.classList.remove("hidden");
  el.modal.setAttribute("aria-hidden", "false");
}

function openAllTeamsModal() {
  if (!state.groups.length) {
    showMessage("Please complete team building first.", true);
    return;
  }
  if (!state.revealMembers) {
    showMessage("View All is available after animation ends.", true);
    return;
  }
  el.modalTitle.textContent = "All Teams";
  el.modalBody.innerHTML = state.groups
    .map(
      (group) =>
        `<section><h3>${escapeHtml(group.name)} (${group.members.length} members)</h3><ul>${group.members
          .map((member) => `<li>${escapeHtml(member)}</li>`)
          .join("")}</ul></section>`
    )
    .join("");
  el.modal.classList.remove("hidden");
  el.modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  el.modal.classList.add("hidden");
  el.modal.setAttribute("aria-hidden", "true");
}

async function copyTeamsToClipboard() {
  if (!state.groups.length) {
    showMessage("There are no team results to copy.", true);
    return;
  }
  const text = toTextFormat();
  try {
    await navigator.clipboard.writeText(text);
    showMessage("Team results copied to clipboard.", false, true);
  } catch (_error) {
    showMessage("Clipboard permission is unavailable.", true);
  }
}

function exportTeams(type) {
  if (!state.groups.length) {
    showMessage("There are no team results to export.", true);
    return;
  }
  let content = "";
  let fileName = "";
  let mime = "";

  if (type === "csv") {
    content = toCsvFormat();
    fileName = "forest-team-shuffle.csv";
    mime = "text/csv;charset=utf-8";
  } else {
    content = toMarkdownFormat();
    fileName = "forest-team-shuffle.md";
    mime = "text/markdown;charset=utf-8";
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
  showMessage(`${fileName} has been downloaded.`, false, true);
}

function toTextFormat() {
  return state.groups
    .map((group) => `${group.name}\n${group.members.map((member) => `- ${member}`).join("\n")}`)
    .join("\n\n");
}

function toCsvFormat() {
  const rows = [["team", "name"]];
  state.groups.forEach((group) => {
    group.members.forEach((member) => rows.push([group.name, member]));
  });
  return Papa.unparse(rows);
}

function toMarkdownFormat() {
  return state.groups
    .map((group) => `## ${group.name}\n${group.members.map((member) => `- ${member}`).join("\n")}`)
    .join("\n\n");
}

function resetAll() {
  state.sourceFileName = "";
  state.names = [];
  state.duplicates = [];
  state.groups = [];
  state.revealMembers = true;
  state.running = false;
  el.fileInput.value = "";
  localStorage.removeItem(STORAGE_KEY);
  showMessage("State has been reset. Upload a new roster file.", false);
  el.statusPill.textContent = "Reset complete";
  renderBuckets();
  updateControls();
}

function updateControls() {
  const hasValidCount = state.names.length >= 20 && state.names.length <= 30;
  const hasResult = state.groups.length > 0;
  const disabled = state.running;

  el.buildBtn.disabled = disabled || !hasValidCount;
  el.shuffleAgainBtn.disabled = disabled || !hasResult;
  el.showAllBtn.disabled = disabled || !hasResult;
  el.copyBtn.disabled = disabled || !hasResult;
  el.exportCsvBtn.disabled = disabled || !hasResult;
  el.exportMdBtn.disabled = disabled || !hasResult;
}

function showMessage(message, isError = false, isOk = false) {
  el.warningBox.classList.remove("error", "ok");
  if (isError) el.warningBox.classList.add("error");
  if (!isError && isOk) el.warningBox.classList.add("ok");
  el.warningBox.textContent = message;
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function persistState() {
  const snapshot = {
    sourceFileName: state.sourceFileName,
    names: state.names,
    duplicates: state.duplicates,
    groupCount: state.groupCount,
    themeKey: state.themeKey,
    groups: state.groups,
    revealMembers: state.revealMembers,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

function restoreState() {
  el.groupCount.value = String(state.groupCount);
  el.themeSelect.value = state.themeKey;

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    state.sourceFileName = parsed.sourceFileName || "";
    state.names = Array.isArray(parsed.names) ? parsed.names : [];
    state.duplicates = Array.isArray(parsed.duplicates) ? parsed.duplicates : [];
    state.groupCount = [4, 5, 6].includes(parsed.groupCount) ? parsed.groupCount : 4;
    state.themeKey = TEAM_THEMES[parsed.themeKey] ? parsed.themeKey : "sailing";
    state.groups = Array.isArray(parsed.groups) ? parsed.groups : [];
    state.revealMembers = parsed.revealMembers !== false;

    el.groupCount.value = String(state.groupCount);
    el.themeSelect.value = state.themeKey;

    if (state.names.length) {
      validateNames();
    }
  } catch (_error) {
    localStorage.removeItem(STORAGE_KEY);
  }
}
