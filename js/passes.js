'use strict';

// ============================================================
// PASS RECORDING FLOW
// ============================================================
function handlePassClick(team, id) {
  const flow = AppState.passFlow;

  if (flow.state === 'idle') {
    // Select origin
    flow.state = 'from';
    flow.from  = { team, id };
    setStatusBar(`from`, team, id);
    renderPlayers();
    return;
  }

  if (flow.state === 'from') {
    if (flow.from.team === team && flow.from.id === id) {
      cancelPassFlow(); // clicked same player → cancel
      return;
    }
    if (flow.from.team !== team) {
      flashStatusError('Los pases son entre jugadores del mismo equipo');
      return;
    }
    // Valid destination
    flow.state = 'to';
    flow.to    = { team, id };
    showPassConfirmModal(flow.from, flow.to);
  }
}

function setStatusBar(step, team, id) {
  const bar  = document.getElementById('pass-status-bar');
  const text = document.getElementById('pass-status-text');
  bar.classList.remove('hidden');
  text.style.color = '';

  if (step === 'from') {
    const p    = AppState.teams[team].players.find(p => p.id === id);
    const tnam = AppState.teams[team].name;
    text.textContent = `#${p.number} ${p.name} (${tnam}) — seleccioná el receptor del pase`;
  }
}

function flashStatusError(msg) {
  const text = document.getElementById('pass-status-text');
  text.style.color = '#f87171';
  text.textContent = '⚠ ' + msg;
  setTimeout(() => {
    text.style.color = '';
    if (AppState.passFlow.from) {
      setStatusBar('from', AppState.passFlow.from.team, AppState.passFlow.from.id);
    }
  }, 2000);
}

function showPassConfirmModal(from, to) {
  const fp = AppState.teams[from.team].players.find(p => p.id === from.id);
  const tp = AppState.teams[to.team].players.find(p => p.id === to.id);
  const teamColor = AppState.teams[from.team].color;

  document.getElementById('pass-confirm-description').innerHTML = `
    <span class="pc-player" style="color:${teamColor}">#${fp.number} ${fp.name}</span>
    <span class="pc-arrow">→</span>
    <span class="pc-player" style="color:${teamColor}">#${tp.number} ${tp.name}</span>
  `;
  document.getElementById('pass-confirm-modal').classList.add('active');
}

function confirmPass(type) {
  const { from, to } = AppState.passFlow;
  if (!from || !to) return;
  addPass(from.team, from.id, to.team, to.id, type);
  closePassConfirmModal();
  cancelPassFlow();
  renderPasses();
  updateStats();
  updateRecentPasses();
  if (typeof renderPanelsGrid === 'function') renderPanelsGrid();
}

function closePassConfirmModal() {
  document.getElementById('pass-confirm-modal').classList.remove('active');
}

function cancelPassFlow() {
  resetPassFlow();
  closePassConfirmModal();
  document.getElementById('pass-status-bar').classList.add('hidden');
  clearTempLine();
  renderPlayers();
}

// ============================================================
// TEMPORARY LINE (follows mouse while selecting destination)
// ============================================================
function initTempLine(svg) {
  svg.addEventListener('mousemove', e => {
    if (AppState.passFlow.state !== 'from') { clearTempLine(); return; }
    const pt = svgPoint(svg, e);
    const origin = AppState.passFlow.from;
    if (!origin) return;
    const player = AppState.teams[origin.team].players.find(p => p.id === origin.id);
    if (!player) return;
    document.getElementById('layer-temp-line').innerHTML = `
      <line x1="${player.x.toFixed(1)}" y1="${player.y.toFixed(1)}"
            x2="${pt.x.toFixed(1)}" y2="${pt.y.toFixed(1)}"
            stroke="rgba(255,255,255,0.55)" stroke-width="2"
            stroke-dasharray="7,5" marker-end="url(#arrow-temp)"/>`;
  });
}

function clearTempLine() {
  const el = document.getElementById('layer-temp-line');
  if (el) el.innerHTML = '';
}

// ============================================================
// PASS ARROW RENDERING
// ============================================================
function renderPasses() {
  const layer   = document.getElementById('layer-passes');
  if (!layer) return;
  const filters = AppState.filters;
  const vis     = getVisiblePlayers();
  const visIds  = {
    home: new Set(vis.home.map(p => p.id)),
    away: new Set(vis.away.map(p => p.id))
  };

  const filtered = AppState.passes.filter(p => {
    if (!filters.showPassesHome && p.fromTeam === 'home') return false;
    if (!filters.showPassesAway && p.fromTeam === 'away') return false;
    if (!filters.showComplete    && p.type === 'complete')    return false;
    if (!filters.showIntercepted && p.type === 'intercepted') return false;
    if (!visIds[p.fromTeam]?.has(p.fromId)) return false;
    if (!visIds[p.toTeam]?.has(p.toId))     return false;
    return true;
  });

  // Aggregate by (fromTeam, fromId, toTeam, toId, type)
  const groups = {};
  filtered.forEach(p => {
    const key = `${p.fromTeam}:${p.fromId}→${p.toTeam}:${p.toId}:${p.type}`;
    if (!groups[key]) groups[key] = { p, count: 0 };
    groups[key].count++;
  });

  let html = '';
  Object.values(groups).forEach(g => { html += buildArrow(g.p, g.count); });
  layer.innerHTML = html;
}

function buildArrow(pass, count) {
  const fromP = AppState.teams[pass.fromTeam].players.find(p => p.id === pass.fromId);
  const toP   = AppState.teams[pass.toTeam].players.find(p => p.id === pass.toId);
  if (!fromP || !toP) return '';

  const complete = pass.type === 'complete';
  const color    = complete ? '#22c55e' : '#f87171';
  const markerId = complete ? 'arrow-complete' : 'arrow-intercepted';
  const opacity  = Math.min(0.40 + (count - 1) * 0.12, 0.88);
  const sw       = Math.min(1.5  + (count - 1) * 0.6,  5);

  const dx   = toP.x - fromP.x;
  const dy   = toP.y - fromP.y;
  const dist = Math.sqrt(dx*dx + dy*dy);
  if (dist < 1) return '';

  const ux  = dx / dist;
  const uy  = dy / dist;
  const r   = PLAYER_R + 5;
  const x1  = fromP.x + ux * r;
  const y1  = fromP.y + uy * r;
  const x2  = toP.x  - ux * (r + 9);
  const y2  = toP.y  - uy * (r + 9);

  const label = count > 1 ? (() => {
    const mx = (x1 + x2) / 2 - uy * 11;
    const my = (y1 + y2) / 2 + ux * 11;
    return `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}"
              fill="${color}" font-size="10.5" font-family="Inter,sans-serif"
              font-weight="800" text-anchor="middle" dominant-baseline="middle"
              opacity="${Math.min(opacity + 0.3, 1)}"
              style="text-shadow: 0 1px 3px rgba(0,0,0,0.95)">${count}</text>`;
  })() : '';

  return `<g class="pass-arrow">
    <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}"
          x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
          stroke="${color}" stroke-width="${sw.toFixed(1)}"
          opacity="${opacity.toFixed(2)}"
          marker-end="url(#${markerId})"/>
    ${label}
  </g>`;
}
