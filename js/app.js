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
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (AppState.shotMode) toggleShotMode(false);
    
    AppState.passMode = !AppState.passMode;
    btn.classList.toggle('recording', AppState.passMode);
    btn.innerHTML = AppState.passMode
      ? '<span class="rdot active"></span>Grabando...'
      : '<span class="rdot"></span>Pase';
    
    const fieldSvg = document.getElementById('field-svg');
    if (fieldSvg) fieldSvg.classList.toggle('pass-mode', AppState.passMode);
    if (!AppState.passMode) cancelPassFlow();
    renderPlayers();
  });
}

// ---- Shot mode toggle ----
function setupShotModeBtn() {
  const btn = document.getElementById('btn-shot-mode');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (AppState.passMode) {
      AppState.passMode = false;
      const passBtn = document.getElementById('btn-pass-mode');
      if (passBtn) {
        passBtn.classList.remove('recording');
        passBtn.innerHTML = '<span class="rdot"></span>Pase';
      }
      cancelPassFlow();
    }

    AppState.shotMode = !AppState.shotMode;
    btn.classList.toggle('recording', AppState.shotMode);
    btn.innerHTML = AppState.shotMode
      ? '<span class="sdot active"></span>Grabando...'
      : '<span class="sdot"></span>Tiro';

    const fieldSvg = document.getElementById('field-svg');
    if (fieldSvg) fieldSvg.classList.toggle('pass-mode', AppState.shotMode);

    if (AppState.shotMode) {
      setShotStatusBar('player');
    } else {
      cancelShotFlow();
    }
    renderPlayers();
  });
}

function toggleShotMode(active) {
  AppState.shotMode = active;
  const btn = document.getElementById('btn-shot-mode');
  if (!btn) return;
  btn.classList.toggle('recording', active);
  btn.innerHTML = active
    ? '<span class="sdot active"></span>Grabando...'
    : '<span class="sdot"></span>Tiro';

  const fieldSvg = document.getElementById('field-svg');
  if (fieldSvg) fieldSvg.classList.toggle('pass-mode', active);

  if (active) {
    setShotStatusBar('player');
  } else {
    cancelShotFlow();
  }
}

// ---- Add screen panel ----
function setupAddPanelBtn() {
  const btn = document.getElementById('btn-add-panel');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (AppState.panels.length >= 4) {
      alert('Se puede trabajar con un máximo de 4 pantallas divididas.');
      return;
    }
    
    // Default to adding a heatmap, or shots map if already present
    const pool = ['heatmap', 'shots-home', 'shots-away', 'main'];
    const nextType = pool.find(type => !AppState.panels.includes(type)) || 'heatmap';
    
    AppState.panels.push(nextType);
    saveState();
    renderPanelsGrid();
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
  const lastPass = AppState.passes[AppState.passes.length - 1];
  const lastShot = AppState.shots[AppState.shots.length - 1];
  let didUndo = false;

  if (lastPass && lastShot) {
    if (lastPass.timestamp > lastShot.timestamp) {
      didUndo = undoLastPass();
    } else {
      didUndo = undoLastShot();
    }
  } else if (lastPass) {
    didUndo = undoLastPass();
  } else if (lastShot) {
    didUndo = undoLastShot();
  }

  if (didUndo) {
    renderPlayers();
    renderPasses();
    updateStats();
    updateRecentPasses();
    renderPanelsGrid();
  }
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
    el.addEventListener('change', () => { 
      AppState.filters[key] = el.checked; 
      renderPasses(); 
      saveState(); 
      renderPanelsGrid(); // update heatmaps and shots maps
    });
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
  document.getElementById('btn-cancel-pass').addEventListener('click', () => {
    cancelPassFlow();
    cancelShotFlow();
  });
}

// ---- Keyboard shortcuts ----
function setupKeyboard() {
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    
    // Esc key: Cancel recording flow
    if (e.key === 'Escape') {
      cancelPassFlow();
      cancelShotFlow();
      if (AppState.passMode) {
        AppState.passMode = false;
        const btn = document.getElementById('btn-pass-mode');
        if (btn) {
          btn.classList.remove('recording');
          btn.innerHTML = '<span class="rdot"></span>Pase';
        }
        const fieldSvg = document.getElementById('field-svg');
        if (fieldSvg) fieldSvg.classList.remove('pass-mode');
        renderPlayers();
      }
      if (AppState.shotMode) {
        toggleShotMode(false);
        renderPlayers();
      }
    }
    
    // Undo
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault(); doUndo();
    }
    
    // Shortcuts for toggling modes
    if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'p') {
      const btn = document.getElementById('btn-pass-mode');
      if (btn) btn.click();
    }
    if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 't') {
      const btn = document.getElementById('btn-shot-mode');
      if (btn) btn.click();
    }
  });
}

// ============================================================
// DYNAMIC SPLIT PANELS GRID RENDERER
// ============================================================
function renderPanelsGrid() {
  const grid = document.getElementById('panels-grid');
  if (!grid) return;

  grid.className = `panels-grid panels-${AppState.panels.length}`;
  let html = '';

  AppState.panels.forEach((pType, index) => {
    const selectOptions = [
      { value: 'main', label: 'Pizarra Principal' },
      { value: 'heatmap', label: 'Mapa de Calor (Pases)' },
      { value: 'shots-home', label: 'Mapa de Tiros - Local' },
      { value: 'shots-away', label: 'Mapa de Tiros - Visitante' }
    ].map(opt => `<option value="${opt.value}" ${opt.value === pType ? 'selected' : ''}>${opt.label}</option>`).join('');

    const closeBtn = AppState.panels.length > 1 
      ? `<button class="panel-close-btn" data-index="${index}" title="Cerrar pantalla">✕</button>` 
      : '';

    html += `
      <div class="split-panel" data-type="${pType}" data-index="${index}">
        <div class="panel-header">
          <select class="panel-title-select" data-index="${index}">
            ${selectOptions}
          </select>
          ${closeBtn}
        </div>
        <div class="panel-body" id="panel-body-${index}"></div>
      </div>
    `;
  });

  grid.innerHTML = html;

  // Dropdowns change events
  grid.querySelectorAll('.panel-title-select').forEach(el => {
    el.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index);
      AppState.panels[idx] = e.target.value;
      saveState();
      renderPanelsGrid();
    });
  });

  // Close button events
  grid.querySelectorAll('.panel-close-btn').forEach(el => {
    el.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.index);
      AppState.panels.splice(idx, 1);
      saveState();
      renderPanelsGrid();
    });
  });

  // Inject content for each active panel
  AppState.panels.forEach((pType, index) => {
    const body = document.getElementById(`panel-body-${index}`);
    if (!body) return;

    if (pType === 'main') {
      body.innerHTML = `
        <svg id="field-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 1060"
             preserveAspectRatio="xMidYMid meet">
          <g id="layer-grass"></g>
          <g id="layer-field-lines"></g>
          <g id="layer-passes"></g>
          <g id="layer-temp-line"></g>
          <g id="layer-players"></g>
        </svg>
      `;
      drawField();
      renderPlayers();
      renderPasses();
      
      const fieldSvg = document.getElementById('field-svg');
      initTempLine(fieldSvg);
      
      // Bind field click event for registering shot positioning
      fieldSvg.addEventListener('click', e => {
        if (AppState.shotMode && AppState.shotFlow.state === 'spot') {
          const pt = svgPoint(fieldSvg, e);
          handleFieldClickForShot(pt);
        }
      });
      
      if (AppState.passMode) fieldSvg.classList.add('pass-mode');
      if (AppState.shotMode) fieldSvg.classList.add('pass-mode'); // uses same crosshair cursor
    } 
    else if (pType === 'heatmap') {
      body.innerHTML = generateHeatmapSVG();
    } 
    else if (pType === 'shots-home') {
      body.innerHTML = drawShotsFieldSVG('home');
    } 
    else if (pType === 'shots-away') {
      body.innerHTML = drawShotsFieldSVG('away');
    }
  });
}

// ============================================================
// BOOT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  setupSetupModal();
  setupPassModeBtn();
  setupPassModal();
  setupShotModal();
  setupShotModeBtn();
  setupAddPanelBtn();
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

  // Load state or show setup
  const hasSave = loadState();
  if (hasSave) {
    hideSetupModal();
    initMainApp();
  } else {
    document.getElementById('setup-modal').classList.add('active');
  }
});
