'use strict';

// ============================================================
// SETUP MODAL — 3-step wizard
// ============================================================
let setupStep = 1;

function showSetupModal() {
  goToStep(1);
  document.getElementById('setup-modal').classList.add('active');
}

function hideSetupModal() {
  document.getElementById('setup-modal').classList.remove('active');
}

function goToStep(n) {
  setupStep = n;
  document.querySelectorAll('.setup-step').forEach(el => el.classList.remove('active'));
  document.getElementById(`ss-${n}`).classList.add('active');
  document.querySelectorAll('.step-indicator').forEach(el => {
    const s = +el.dataset.step;
    el.classList.toggle('active', s === n);
    el.classList.toggle('done',   s < n);
  });
}

// ---- Step 2/3: Generate player input rows ----
function buildPlayerTable(team) {
  const formKey  = document.getElementById(`${team}-formation`).value;
  const formDef  = FORMATION_DEFS[formKey] || FORMATION_DEFS['4-4-2'];
  const existing = AppState.teams[team].players;
  const tbody    = document.getElementById(`${team}-tbody`);

  tbody.innerHTML = formDef.map((pos, i) => {
    const saved = existing[i] || {};
    return `
      <tr>
        <td class="td-pos">${i+1}</td>
        <td><input class="pi" type="number" min="1" max="99"
                   value="${saved.number ?? defaultNum(i)}"
                   data-i="${i}" data-f="number" placeholder="N°"></td>
        <td><input class="pi pi-name" type="text"
                   value="${saved.name ?? ''}"
                   data-i="${i}" data-f="name" placeholder="Nombre del jugador"></td>
        <td class="td-line">${getLineLabel(pos.line)}</td>
      </tr>`;
  }).join('');
}

function defaultNum(i) {
  return [1,2,3,4,5,6,7,8,9,10,11][i] ?? (i+1);
}

function collectPlayers(team) {
  const formKey = document.getElementById(`${team}-formation`).value;
  const formDef = FORMATION_DEFS[formKey];
  return Array.from(document.querySelectorAll(`#${team}-tbody tr`)).map((row, i) => {
    const numEl  = row.querySelector('[data-f="number"]');
    const nameEl = row.querySelector('[data-f="name"]');
    const pos    = formDef[i];
    const coords = relToSVG(pos.relX, pos.relY, team);
    return {
      id:     `${team}-${i}`,
      number: parseInt(numEl?.value) || (i+1),
      name:   nameEl?.value.trim()   || `Jugador ${i+1}`,
      line:   pos.line,
      x:      coords.x,
      y:      coords.y
    };
  });
}

// ---- Wire up the modal ----
function setupSetupModal() {
  // ---- Step 1 → 2 ----
  document.getElementById('btn-next-1').addEventListener('click', () => {
    const homeName = document.getElementById('home-name').value.trim() || 'Local';
    const awayName = document.getElementById('away-name').value.trim() || 'Visitante';
    AppState.teams.home.name      = homeName;
    AppState.teams.home.color     = document.getElementById('home-color').value;
    AppState.teams.home.formation = document.getElementById('home-formation').value;
    AppState.teams.away.name      = awayName;
    AppState.teams.away.color     = document.getElementById('away-color').value;
    AppState.teams.away.formation = document.getElementById('away-formation').value;

    document.getElementById('step2-title').textContent = homeName;
    document.getElementById('step2-title').style.color = AppState.teams.home.color;
    buildPlayerTable('home');
    goToStep(2);
  });

  // ---- Step 2 → 3 ----
  document.getElementById('btn-next-2').addEventListener('click', () => {
    document.getElementById('step3-title').textContent = AppState.teams.away.name;
    document.getElementById('step3-title').style.color = AppState.teams.away.color;
    buildPlayerTable('away');
    goToStep(3);
  });

  // ---- Step 3 → Finish ----
  document.getElementById('btn-finish').addEventListener('click', () => {
    AppState.teams.home.players = collectPlayers('home');
    AppState.teams.away.players = collectPlayers('away');
    AppState.setupDone = true;
    hideSetupModal();
    initMainApp();
    saveState();
  });

  // ---- Back buttons ----
  document.getElementById('btn-back-2').addEventListener('click', () => goToStep(1));
  document.getElementById('btn-back-3').addEventListener('click', () => goToStep(2));

  // ---- Color presets ----
  document.querySelectorAll('.color-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById(`${btn.dataset.team}-color`).value = btn.dataset.color;
    });
  });

  // ---- Re-open via gear button ----
  document.getElementById('btn-setup').addEventListener('click', () => {
    document.getElementById('home-name').value      = AppState.teams.home.name;
    document.getElementById('home-color').value     = AppState.teams.home.color;
    document.getElementById('home-formation').value = AppState.teams.home.formation;
    document.getElementById('away-name').value      = AppState.teams.away.name;
    document.getElementById('away-color').value     = AppState.teams.away.color;
    document.getElementById('away-formation').value = AppState.teams.away.formation;
    showSetupModal();
  });

  // ---- Nuevo partido (reset completo) ----
  document.getElementById('btn-reset-match').addEventListener('click', () => {
    const hasData = AppState.passes.length > 0 ||
                    AppState.teams.home.players.length > 0 ||
                    AppState.teams.away.players.length > 0;
    if (!hasData || confirm('¿Comenzar un nuevo partido? Se borrarán los jugadores y todos los pases.')) {
      // Resetear estado completo
      AppState.passes = [];
      AppState.shots  = [];
      AppState.teams.home = { name: 'Local',     color: '#3b82f6', formation: '4-4-2', players: [] };
      AppState.teams.away = { name: 'Visitante', color: '#ef4444', formation: '4-4-2', players: [] };
      AppState.passMode   = false;
      AppState.passFlow   = { state: 'idle', from: null };
      AppState.shotMode   = false;
      AppState.shotFlow   = { state: 'idle', team: null, playerId: null };
      AppState.setupDone  = false;
      AppState.filters    = { showPassesHome: true, showPassesAway: true, showComplete: true, showIntercepted: true };
      AppState.viewMode   = 'full';
      AppState.panels     = ['main'];

      // Cancelar flujo de pase activo
      cancelPassFlow();

      // Limpiar estado guardado
      clearSavedState();

      // Restaurar inputs del modal a valores por defecto
      document.getElementById('home-name').value      = 'Local';
      document.getElementById('home-color').value     = '#3b82f6';
      document.getElementById('home-formation').value = '4-4-2';
      document.getElementById('away-name').value      = 'Visitante';
      document.getElementById('away-color').value     = '#ef4444';
      document.getElementById('away-formation').value = '4-4-2';

      // Desactivar modo grabación si estaba activo
      const passBtn = document.getElementById('btn-pass-mode');
      passBtn.classList.remove('recording');
      passBtn.innerHTML = '<span class="rdot"></span>Registrar Pase';
      document.getElementById('field-svg').classList.remove('pass-mode');

      // Limpiar campo y stats
      renderPlayers();
      renderPasses();
      updateStats();
      updateRecentPasses();

      // Abrir wizard desde paso 1
      showSetupModal();
    }
  });
}

// ---- After setup/load: initialize main app ----
function initMainApp() {
  updateHeader();
  updateFieldLabels();

  const hf = document.getElementById('home-formation-select');
  const af = document.getElementById('away-formation-select');
  if (hf) hf.value = AppState.teams.home.formation;
  if (af) af.value = AppState.teams.away.formation;

  if (typeof renderPanelsGrid === 'function') {
    renderPanelsGrid();
  } else {
    renderPlayers();
    renderPasses();
  }
  updateStats();
  updateRecentPasses();
  updateViewUI();
}
