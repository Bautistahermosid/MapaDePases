'use strict';

const PLAYER_R = 20; // player circle radius in SVG units

// ============================================================
// PLAYER RENDERING
// ============================================================
function renderPlayers() {
  const layer = document.getElementById('layer-players');
  if (!layer) return;
  const { home, away } = getVisiblePlayers();
  let html = '';

  home.forEach(p => { html += buildPlayerSVG(p, 'home'); });
  away.forEach(p => { html += buildPlayerSVG(p, 'away'); });

  layer.innerHTML = html;
  setupPlayerEvents();
}

function buildPlayerSVG(p, team) {
  const color    = AppState.teams[team].color;
  const textClr  = getContrastColor(color);
  const isOrigin = AppState.passFlow.state === 'from' &&
                   AppState.passFlow.from?.team === team &&
                   AppState.passFlow.from?.id   === p.id;
  const isPotentialTarget = AppState.passFlow.state === 'from' &&
                            AppState.passFlow.from?.team === team &&
                            AppState.passFlow.from?.id   !== p.id;

  const ringEl = isOrigin ? `
    <circle class="player-ring" cx="0" cy="0" r="${PLAYER_R + 9}"
            fill="none" stroke="${color}" stroke-width="2.5" opacity="0.75"/>` : '';

  const glowFilter = isOrigin ? ` filter="url(#glow-filter)"` : '';
  const highlightStroke = isPotentialTarget && AppState.passMode
    ? `stroke="rgba(255,255,255,0.9)" stroke-width="3"`
    : `stroke="rgba(255,255,255,0.25)" stroke-width="1.5"`;

  const cursor = AppState.passMode ? 'pointer' : 'grab';
  const name   = p.name.length > 9 ? p.name.substring(0, 8) + '…' : p.name;

  return `
    <g class="player-group" id="pg-${team}-${p.id}"
       data-team="${team}" data-id="${p.id}"
       transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"
       style="cursor:${cursor}">
      ${ringEl}
      <circle class="player-bg" cx="0" cy="0" r="${PLAYER_R}"
              fill="${color}" ${highlightStroke}${glowFilter}/>
      <text x="0" y="1" fill="${textClr}" font-size="11"
            font-family="Inter,sans-serif" font-weight="700"
            text-anchor="middle" dominant-baseline="middle"
            pointer-events="none">${p.number}</text>
      <text x="0" y="${PLAYER_R + 13}" fill="rgba(255,255,255,0.95)" font-size="9.5"
            font-family="Inter,sans-serif" font-weight="600"
            text-anchor="middle" pointer-events="none"
            style="text-shadow: 0 1px 3px rgba(0,0,0,0.95)">${name}</text>
    </g>`;
}

// ============================================================
// DRAG & DROP
// ============================================================
let drag = null;

function setupPlayerEvents() {
  document.querySelectorAll('.player-group').forEach(el => {
    el.addEventListener('mousedown',  onPlayerMouseDown, { passive: false });
    el.addEventListener('mouseenter', onPlayerEnter);
    el.addEventListener('mouseleave', onPlayerLeave);
  });
}

function onPlayerMouseDown(e) {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();

  const team = e.currentTarget.dataset.team;
  const id   = e.currentTarget.dataset.id;

  if (AppState.passMode) {
    handlePassClick(team, id);
    return;
  }

  if (AppState.shotMode) {
    handleShotClick(team, id);
    return;
  }

  // --- Drag setup ---
  const svg  = document.getElementById('field-svg');
  const pt   = svgPoint(svg, e);
  const player = AppState.teams[team].players.find(p => p.id === id);
  if (!player) return;

  drag = { team, id, player, el: e.currentTarget,
           startX: player.x, startY: player.y,
           msx: pt.x, msy: pt.y, moved: false };

  e.currentTarget.style.cursor = 'grabbing';
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup',   onDragEnd);
}

function onDragMove(e) {
  if (!drag) return;
  const svg = document.getElementById('field-svg');
  const pt  = svgPoint(svg, e);
  const dx  = pt.x - drag.msx;
  const dy  = pt.y - drag.msy;

  if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true;
  if (!drag.moved) return;

  const F = FIELD;
  const newX = clamp(drag.startX + dx, F.left + PLAYER_R, F.right  - PLAYER_R);
  const newY = clamp(drag.startY + dy, F.top  + PLAYER_R, F.bottom - PLAYER_R);

  drag.player.x = newX;
  drag.player.y = newY;

  // Move element directly — no full re-render needed
  drag.el.setAttribute('transform', `translate(${newX.toFixed(1)},${newY.toFixed(1)})`);
  renderPasses(); // update arrow positions
}

function onDragEnd() {
  if (!drag) return;
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup',   onDragEnd);
  if (drag.moved) saveState();
  drag.el.style.cursor = 'grab';
  drag = null;
}

// ============================================================
// TOOLTIP
// ============================================================
function onPlayerEnter(e) {
  const team = e.currentTarget.dataset.team;
  const id   = e.currentTarget.dataset.id;

  if (AppState.passMode && AppState.passFlow.state === 'from') {
    if (AppState.passFlow.from.team === team && AppState.passFlow.from.id !== id) {
      // Highlight potential target
      const bg = e.currentTarget.querySelector('.player-bg');
      if (bg) { bg.setAttribute('stroke','rgba(255,255,255,0.9)'); bg.setAttribute('stroke-width','3'); }
    }
    return;
  }
  if (!AppState.passMode) showTooltip(e, team, id);
}

function onPlayerLeave(e) {
  hideTooltip();
  const bg = e.currentTarget.querySelector('.player-bg');
  if (bg) { bg.setAttribute('stroke','rgba(255,255,255,0.25)'); bg.setAttribute('stroke-width','1.5'); }
}

function showTooltip(e, team, id) {
  const player = AppState.teams[team].players.find(p => p.id === id);
  if (!player) return;
  const s     = getPlayerStats(team, id);
  const color = AppState.teams[team].color;
  const tip   = document.getElementById('player-tooltip');

  tip.innerHTML = `
    <div class="tip-header">
      <span class="tip-num" style="background:${color};color:${getContrastColor(color)}">${player.number}</span>
      <span class="tip-name">${player.name}</span>
    </div>
    <div class="tip-pos">${getLineLabel(player.line)}</div>
    <div class="tip-grid">
      <div class="tip-stat"><div class="ts-val">${s.total}</div><div class="ts-lbl">Pases</div></div>
      <div class="tip-stat"><div class="ts-val green">${s.complete}</div><div class="ts-lbl">✓</div></div>
      <div class="tip-stat"><div class="ts-val red">${s.intercepted}</div><div class="ts-lbl">✗</div></div>
      <div class="tip-stat"><div class="ts-val">${s.accuracy}%</div><div class="ts-lbl">Prec.</div></div>
    </div>
    ${s.topTargets.length ? `<div class="tip-targets">→ ${s.topTargets.join(' · ')}</div>` : ''}
  `;
  tip.classList.add('visible');
  positionTooltip(e, tip);
}

function positionTooltip(e, tip) {
  const tw = tip.offsetWidth;
  let x = e.clientX + 14;
  let y = e.clientY - 8;
  if (x + tw > window.innerWidth - 8) x = e.clientX - tw - 14;
  if (y + tip.offsetHeight > window.innerHeight - 8) y = window.innerHeight - tip.offsetHeight - 8;
  tip.style.left = x + 'px';
  tip.style.top  = y + 'px';
}

function hideTooltip() {
  document.getElementById('player-tooltip').classList.remove('visible');
}

// ============================================================
// UTILITIES
// ============================================================
function svgPoint(svg, e) {
  const rect   = svg.getBoundingClientRect();
  const scaleX = svg.viewBox.baseVal.width  / rect.width;
  const scaleY = svg.viewBox.baseVal.height / rect.height;
  return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
