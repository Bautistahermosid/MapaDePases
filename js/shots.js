'use strict';

// ============================================================
// SHOT RECORDING FLOW
// ============================================================

function setupShotModal() {
  document.getElementById('btn-shot-goal').addEventListener('click',   () => confirmShot('goal'));
  document.getElementById('btn-shot-saved').addEventListener('click',  () => confirmShot('saved'));
  document.getElementById('btn-shot-missed').addEventListener('click', () => confirmShot('missed'));
  document.getElementById('btn-shot-cancel').addEventListener('click', cancelShotFlow);
}

function handleShotClick(team, id) {
  const flow = AppState.shotFlow;

  if (flow.state === 'idle') {
    // Select shooter
    flow.state = 'spot';
    flow.team  = team;
    flow.playerId = id;
    setShotStatusBar('spot', team, id);
    renderPlayers();
  }
}

function handleFieldClickForShot(pt) {
  const flow = AppState.shotFlow;
  if (flow.state !== 'spot') return;

  flow.x = pt.x;
  flow.y = pt.y;
  
  showShotConfirmModal(flow);
}

function setShotStatusBar(step, team, id) {
  const bar  = document.getElementById('pass-status-bar');
  const text = document.getElementById('pass-status-text');
  bar.classList.remove('hidden');
  text.style.color = '';

  if (step === 'player') {
    text.textContent = `Modo Tiro: Seleccioná el jugador que remató`;
  } else if (step === 'spot') {
    const p = AppState.teams[team].players.find(p => p.id === id);
    const tnam = AppState.teams[team].name;
    text.textContent = `Modo Tiro: #${p.number} ${p.name} (${tnam}) — haz click en el campo donde remató`;
  }
}

function showShotConfirmModal(flow) {
  const p = AppState.teams[flow.team].players.find(pl => pl.id === flow.playerId);
  const teamColor = AppState.teams[flow.team].color;

  document.getElementById('shot-confirm-description').innerHTML = `
    <span class="pc-player" style="color:${teamColor}">#${p.number} ${p.name}</span>
    <span class="pc-arrow">remató al arco desde la posición indicada</span>
  `;
  document.getElementById('shot-confirm-modal').classList.add('active');
}

function confirmShot(type) {
  const flow = AppState.shotFlow;
  if (!flow.playerId) return;

  AppState.shots.push({
    id: Date.now() + '-' + Math.random().toString(36).slice(2),
    team: flow.team,
    playerId: flow.playerId,
    x: flow.x,
    y: flow.y,
    type, // 'goal' | 'saved' | 'missed'
    timestamp: Date.now()
  });

  closeShotConfirmModal();
  cancelShotFlow();
  saveState();
  
  // Refresh active views
  renderPlayers();
  renderPasses();
  updateStats();
  updateRecentPasses();
  if (typeof renderPanelsGrid === 'function') renderPanelsGrid();
}

function closeShotConfirmModal() {
  document.getElementById('shot-confirm-modal').classList.remove('active');
}

function cancelShotFlow() {
  AppState.shotFlow = { state: 'idle', team: null, playerId: null };
  closeShotConfirmModal();
  if (!AppState.passMode && !AppState.shotMode) {
    document.getElementById('pass-status-bar').classList.add('hidden');
  } else if (AppState.shotMode) {
    setShotStatusBar('player');
  }
  renderPlayers();
}

function undoLastShot() {
  if (!AppState.shots.length) return false;
  AppState.shots.pop();
  saveState();
  return true;
}


// ============================================================
// SHOTS MAP RENDERING (Attacking Third)
// ============================================================

function drawShotsFieldSVG(team) {
  const F = FIELD;
  const lw = 1.5;
  const lc = 'rgba(255, 255, 255, 0.35)';
  
  // We want to show only the attacking third.
  // Home attacks top: y from F.top to F.top + F.fieldH/3
  // Away attacks bottom: y from F.bottom - F.fieldH/3 to F.bottom
  
  const isHome = team === 'home';
  const viewBox = isHome 
    ? `${F.left - 20} ${F.top - 20} ${F.fieldW + 40} ${F.fieldH / 3 + 40}`
    : `${F.left - 20} ${F.bottom - F.fieldH / 3 - 20} ${F.fieldW + 40} ${F.fieldH / 3 + 40}`;

  const penL  = F.midX - F.penAreaHalfW;
  const gaL   = F.midX - F.goalAreaHalfW;
  const glL   = F.midX - F.goalHalfW;
  const r     = F.cornerArcR;

  // Penalty-arc calculations
  const d          = F.penAreaH - F.penSpotDist;
  const arcOffset  = Math.sqrt(F.centerCircleR**2 - d**2);
  const arcX1      = F.midX - arcOffset;
  const arcX2      = F.midX + arcOffset;

  let lines = '';
  if (isHome) {
    // Top Goal area & Penalty box
    lines = `
      <!-- Boundary Top -->
      <path d="M ${F.left} ${F.top + F.fieldH/3} L ${F.left} ${F.top} L ${F.right} ${F.top} L ${F.right} ${F.top + F.fieldH/3}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Penalty area -->
      <rect x="${penL}" y="${F.top}" width="${F.penAreaHalfW*2}" height="${F.penAreaH}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Goal area -->
      <rect x="${gaL}" y="${F.top}" width="${F.goalAreaHalfW*2}" height="${F.goalAreaH}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Penalty spot -->
      <circle cx="${F.midX}" cy="${F.top + F.penSpotDist}" r="3" fill="${lc}"/>
      <!-- Penalty arc (D) -->
      <path d="M ${arcX1} ${F.top + F.penAreaH} A ${F.centerCircleR} ${F.centerCircleR} 0 0 1 ${arcX2} ${F.top + F.penAreaH}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Goal -->
      <rect x="${glL}" y="${F.top - F.goalDepth}" width="${F.goalHalfW*2}" height="${F.goalDepth}"
            fill="rgba(255,255,255,0.02)" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Corner arcs -->
      <path d="M ${F.left+r} ${F.top} A ${r} ${r} 0 0 1 ${F.left} ${F.top+r}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <path d="M ${F.right-r} ${F.top} A ${r} ${r} 0 0 0 ${F.right} ${F.top+r}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
    `;
  } else {
    // Bottom Goal area & Penalty box (Away attacks here)
    lines = `
      <!-- Boundary Bottom -->
      <path d="M ${F.left} ${F.bottom - F.fieldH/3} L ${F.left} ${F.bottom} L ${F.right} ${F.bottom} L ${F.right} ${F.bottom - F.fieldH/3}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Penalty area -->
      <rect x="${penL}" y="${F.bottom - F.penAreaH}" width="${F.penAreaHalfW*2}" height="${F.penAreaH}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Goal area -->
      <rect x="${gaL}" y="${F.bottom - F.goalAreaH}" width="${F.goalAreaHalfW*2}" height="${F.goalAreaH}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Penalty spot -->
      <circle cx="${F.midX}" cy="${F.bottom - F.penSpotDist}" r="3" fill="${lc}"/>
      <!-- Penalty arc (D) -->
      <path d="M ${arcX1} ${F.bottom - F.penAreaH} A ${F.centerCircleR} ${F.centerCircleR} 0 0 0 ${arcX2} ${F.bottom - F.penAreaH}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Goal -->
      <rect x="${glL}" y="${F.bottom}" width="${F.goalHalfW*2}" height="${F.goalDepth}"
            fill="rgba(255,255,255,0.02)" stroke="${lc}" stroke-width="${lw}"/>
      <!-- Corner arcs -->
      <path d="M ${F.right-r} ${F.bottom} A ${r} ${r} 0 0 1 ${F.right} ${F.bottom-r}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
      <path d="M ${F.left+r} ${F.bottom} A ${r} ${r} 0 0 0 ${F.left} ${F.bottom-r}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>
    `;
  }

  // Draw shots
  const teamShots = AppState.shots.filter(s => s.team === team);
  let markers = '';
  
  teamShots.forEach(s => {
    let color = '#f43f5e'; // missed
    if (s.type === 'goal') { color = '#10b981'; }
    else if (s.type === 'saved') { color = '#f59e0b'; }

    const p = AppState.teams[team].players.find(pl => pl.id === s.playerId);
    const num = p ? p.number : '';

    // If rotated, we want the text to display correctly, but since we'll wrap Away in rotate(180),
    // we can add a counter-rotation transform inside this shot element!
    const rotateAttr = !isHome ? 'transform="rotate(180)"' : '';

    markers += `
      <g class="shot-marker" transform="translate(${s.x.toFixed(1)},${s.y.toFixed(1)})">
        <circle cx="0" cy="0" r="14" fill="${color}" fill-opacity="0.2" stroke="${color}" stroke-width="2"/>
        <circle cx="0" cy="0" r="10" fill="${color}" fill-opacity="0.8"/>
        <g ${rotateAttr}>
          <text x="0" y="1" fill="#fff" font-size="8.5" font-family="Inter,sans-serif"
                font-weight="800" text-anchor="middle" dominant-baseline="middle"
                style="text-shadow: 0 1px 2px rgba(0,0,0,0.8)">${num}</text>
        </g>
      </g>
    `;
  });

  const tname = AppState.teams[team].name;
  const tcolor = AppState.teams[team].color;
  const labelY = isHome ? F.top + F.fieldH/3 - 20 : F.bottom - F.fieldH/3 + 30;

  const titleTransform = !isHome ? `transform="rotate(180, 350, ${labelY})"` : '';

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet">
      <!-- Attacking third rotation for Away so it attacks upwards -->
      <g ${!isHome ? `transform="rotate(180, 350, ${690 + 370/2})"` : ''}>
        <!-- Field Grass background -->
        <rect x="${F.left}" y="${isHome ? F.top : F.bottom - F.fieldH/3}"
              width="${F.fieldW}" height="${F.fieldH / 3}" fill="url(#grass-stripes)"/>
        <rect x="${F.left}" y="${isHome ? F.top : F.bottom - F.fieldH/3}"
              width="${F.fieldW}" height="${F.fieldH / 3}" fill="url(#field-vignette)" opacity="0.6"/>
        
        <!-- Lines -->
        ${lines}
        
        <!-- Markers -->
        ${markers}
      </g>

      <!-- Label attacking team -->
      <g ${titleTransform}>
        <text x="${F.midX}" y="${labelY}" fill="rgba(255,255,255,0.25)"
              font-size="13" font-family="Inter,sans-serif" font-weight="800"
              text-anchor="middle" letter-spacing="2">
          ARCO RIVAL - ATAQUE DE <tspan fill="${tcolor}">${tname.toUpperCase()}</tspan>
        </text>
      </g>
    </svg>
  `;
}
