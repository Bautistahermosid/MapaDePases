'use strict';

// ============================================================
// APP — Main entry point & event wiring
// ============================================================

function updateHeader() {
  const h = AppState.teams.home;
  const a = AppState.teams.away;

  setText('hdr-home', h.name, h.color);
  setText('hdr-away', a.name, a.color);
  setText('home-formation-label', h.name, h.color);
  setText('away-formation-label', a.name, a.color);
  setText('tact-home-label', h.name, h.color);
  setText('tact-away-label', a.name, a.color);
}

function setText(id, text, color) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  if (color) el.style.color = color;
}

// ---- Pass mode toggle ----
function setupPassModeBtn() {
  const btn = document.getElementById('btn-pass-mode');
  btn.addEventListener('click', () => {
    AppState.passMode = !AppState.passMode;
    btn.classList.toggle('recording', AppState.passMode);
    btn.innerHTML = AppState.passMode
      ? '<span class="rdot active"></span>Grabando...'
      : '<span class="rdot"></span>Registrar Pase';
    document.getElementById('field-svg').classList.toggle('pass-mode', AppState.passMode);
    if (!AppState.passMode) cancelPassFlow();
    renderPlayers();
  });
}

// ---- Formation selects ----
function setupFormationSelects() {
  ['home','away'].forEach(team => {
    const el = document.getElementById(`${team}-formation-select`);
    if (!el) return;
    el.value = AppState.teams[team].formation;
    el.addEventListener('change', () => {
      applyFormation(team, el.value);
      renderPlayers();
      renderPasses();
    });
  });
}

// ---- Pass confirm modal ----
function setupPassModal() {
  document.getElementById('btn-pass-complete').addEventListener('click',     () => confirmPass('complete'));
  document.getElementById('btn-pass-intercepted').addEventListener('click',  () => confirmPass('intercepted'));
  document.getElementById('btn-pass-cancel').addEventListener('click',       cancelPassFlow);
}

// ---- Undo ----
function setupUndo() {
  document.getElementById('btn-undo').addEventListener('click', doUndo);
}
function doUndo() {
  if (undoLastPass()) { renderPasses(); updateStats(); updateRecentPasses(); }
}

// ---- Visualization filters ----
function setupFilters() {
  const map = {
    'chk-home':        'showPassesHome',
    'chk-away':        'showPassesAway',
    'chk-complete':    'showComplete',
    'chk-intercepted': 'showIntercepted'
  };
  Object.entries(map).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.checked = AppState.filters[key] ?? true;
    el.addEventListener('change', () => { AppState.filters[key] = el.checked; renderPasses(); saveState(); });
  });
}

// ---- Stats tabs ----
function setupStatsTabs() {
  document.querySelectorAll('.stats-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.stats-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    });
  });
}

// ---- Player stats filter ----
function setupPlayerFilter() {
  document.querySelectorAll('.pfilt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pfilt-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updatePlayerStats();
    });
  });
}

// ---- Export buttons ----
function setupExport() {
  document.getElementById('btn-export-json').addEventListener('click', exportJSON);
  document.getElementById('btn-export-csv').addEventListener('click',  exportCSV);
  document.getElementById('btn-export-png').addEventListener('click',  exportPNG);
}

// ---- Cancel pass bar button ----
function setupCancelBtn() {
  document.getElementById('btn-cancel-pass').addEventListener('click', cancelPassFlow);
}

// ---- Keyboard shortcuts ----
function setupKeyboard() {
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'Escape') {
      cancelPassFlow();
      if (AppState.passMode) {
        AppState.passMode = false;
        const btn = document.getElementById('btn-pass-mode');
        btn.classList.remove('recording');
        btn.innerHTML = '<span class="rdot"></span>Registrar Pase';
        document.getElementById('field-svg').classList.remove('pass-mode');
        renderPlayers();
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault(); doUndo();
    }
    if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'p') {
      document.getElementById('btn-pass-mode').click();
    }
  });
}

// ============================================================
// BOOT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  // 1. Draw static field
  drawField();

  // 2. Wire all UI
  setupSetupModal();
  setupPassModeBtn();
  setupPassModal();
  setupViewModeButtons();
  setupTacticalFilters();
  setupFormationSelects();
  setupUndo();
  setupFilters();
  setupStatsTabs();
  setupPlayerFilter();
  setupExport();
  setupCancelBtn();
  setupKeyboard();

  // 3. Temp line mouse tracking
  initTempLine(document.getElementById('field-svg'));

  // 4. Load state or show setup
  const hasSave = loadState();
  if (hasSave) {
    hideSetupModal();
    initMainApp();
  } else {
    document.getElementById('setup-modal').classList.add('active');
  }
});
