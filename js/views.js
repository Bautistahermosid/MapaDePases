'use strict';

// ============================================================
// VIEW MODE MANAGEMENT
// ============================================================

function getVisiblePlayers() {
  const vm = AppState.viewMode;
  const tf = AppState.tacticalFilter;
  const home = AppState.teams.home.players;
  const away = AppState.teams.away.players;

  switch (vm) {
    case 'home':     return { home, away: [] };
    case 'away':     return { home: [], away };
    case 'tactical': return {
      home: home.filter(p => tf.home.includes(p.line)),
      away: away.filter(p => tf.away.includes(p.line))
    };
    default:         return { home, away }; // 'full'
  }
}

function setViewMode(mode) {
  AppState.viewMode = mode;
  updateViewUI();
  renderPlayers();
  renderPasses();
  saveState();
  if (typeof renderPanelsGrid === 'function') renderPanelsGrid();
}

function updateViewUI() {
  document.querySelectorAll('.view-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.view === AppState.viewMode));
  document.getElementById('tactical-filter').style.display =
    AppState.viewMode === 'tactical' ? 'block' : 'none';

  // Sync tactical checkboxes
  document.querySelectorAll('#tactical-filter input[type=checkbox]').forEach(cb => {
    cb.checked = AppState.tacticalFilter[cb.dataset.team]?.includes(cb.dataset.line) ?? true;
  });
}

function setupViewModeButtons() {
  document.querySelectorAll('.view-btn').forEach(btn =>
    btn.addEventListener('click', () => setViewMode(btn.dataset.view)));
}

function setupTacticalFilters() {
  document.querySelectorAll('#tactical-filter input[type=checkbox]').forEach(cb => {
    cb.addEventListener('change', () => {
      const team = cb.dataset.team;
      const line = cb.dataset.line;
      const tf   = AppState.tacticalFilter;
      if (cb.checked) {
        if (!tf[team].includes(line)) tf[team].push(line);
      } else {
        tf[team] = tf[team].filter(l => l !== line);
      }
      renderPlayers();
      renderPasses();
      saveState();
      if (typeof renderPanelsGrid === 'function') renderPanelsGrid();
    });
  });
}
