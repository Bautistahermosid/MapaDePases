'use strict';

// ============================================================
// GLOBAL APPLICATION STATE
// ============================================================
const AppState = {
  teams: {
    home: { name: 'Local',     color: '#3b82f6', formation: '4-4-2', players: [] },
    away: { name: 'Visitante', color: '#ef4444', formation: '4-4-2', players: [] }
  },
  passes: [],       // [{id, fromTeam, fromId, toTeam, toId, type, timestamp}]
  shots: [],        // [{id, team, playerId, x, y, type, timestamp}]
  viewMode: 'full', // 'full' | 'home' | 'away' | 'tactical'
  tacticalFilter: { home: ['gk','def','mid','fwd'], away: ['gk','def','mid','fwd'] },
  filters: { showPassesHome: true, showPassesAway: true, showComplete: true, showIntercepted: true },
  passFlow: { state: 'idle', from: null }, // state: 'idle' | 'from' | 'to'
  passMode: false,
  shotFlow: { state: 'idle', team: null, playerId: null },
  shotMode: false,
  setupDone: false,
  panels: ['main']  // array of panel types: 'main' | 'heatmap' | 'shots-home' | 'shots-away'
};

// ---- Persistence ----
function saveState() {
  try {
    localStorage.setItem('mapaPases_v1', JSON.stringify({
      teams:          AppState.teams,
      passes:         AppState.passes,
      shots:          AppState.shots,
      viewMode:       AppState.viewMode,
      tacticalFilter: AppState.tacticalFilter,
      filters:        AppState.filters,
      setupDone:      AppState.setupDone,
      panels:         AppState.panels
    }));
  } catch(e) { /* storage full or unavailable */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem('mapaPases_v1');
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (d.teams?.home) Object.assign(AppState.teams.home, d.teams.home);
    if (d.teams?.away) Object.assign(AppState.teams.away, d.teams.away);
    AppState.passes         = d.passes         || [];
    AppState.shots          = d.shots          || [];
    AppState.viewMode       = d.viewMode        || 'full';
    if (d.tacticalFilter)   AppState.tacticalFilter = d.tacticalFilter;
    if (d.filters)          AppState.filters        = d.filters;
    AppState.setupDone      = d.setupDone       || false;
    AppState.panels         = d.panels          || ['main'];
    return AppState.setupDone && AppState.teams.home.players.length > 0;
  } catch(e) { return false; }
}

function clearSavedState() {
  localStorage.removeItem('mapaPases_v1');
}

// ---- Mutations ----
function addPass(fromTeam, fromId, toTeam, toId, type) {
  AppState.passes.push({
    id:        Date.now() + '-' + Math.random().toString(36).slice(2),
    fromTeam, fromId, toTeam, toId,
    type,      // 'complete' | 'intercepted'
    timestamp: Date.now()
  });
  saveState();
}

function undoLastPass() {
  if (!AppState.passes.length) return false;
  AppState.passes.pop();
  saveState();
  return true;
}

function resetPassFlow() {
  AppState.passFlow = { state: 'idle', from: null, to: null };
}

// ---- Utilities ----
function getContrastColor(hex) {
  if (!hex || hex.length < 7) return '#ffffff';
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return (0.299*r + 0.587*g + 0.114*b) / 255 > 0.55 ? '#111111' : '#ffffff';
}
