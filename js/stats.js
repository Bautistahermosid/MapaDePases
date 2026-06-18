'use strict';

// ============================================================
// STATISTICS CALCULATION
// ============================================================
function getPlayerStats(team, id) {
  const passes = AppState.passes.filter(p => p.fromTeam === team && p.fromId === id);
  const total       = passes.length;
  const complete    = passes.filter(p => p.type === 'complete').length;
  const intercepted = total - complete;
  const accuracy    = total > 0 ? Math.round(complete / total * 100) : 0;

  // Top 2 targets
  const tc = {};
  passes.forEach(p => { const k = `${p.toTeam}|${p.toId}`; tc[k] = (tc[k]||0)+1; });
  const topTargets = Object.entries(tc).sort((a,b) => b[1]-a[1]).slice(0,2).map(([k]) => {
    const [t, pid] = k.split('|');
    const pl = AppState.teams[t].players.find(p => p.id === pid);
    return pl ? `#${pl.number} ${pl.name.split(' ')[0]}` : '?';
  });

  return { total, complete, intercepted, accuracy, topTargets };
}

function getTeamStats(team) {
  const passes      = AppState.passes.filter(p => p.fromTeam === team);
  const total       = passes.length;
  const complete    = passes.filter(p => p.type === 'complete').length;
  const intercepted = total - complete;
  const accuracy    = total > 0 ? Math.round(complete / total * 100) : 0;
  return { total, complete, intercepted, accuracy };
}

// ============================================================
// STATS PANEL RENDERING
// ============================================================
function updateStats() {
  updateTeamStats();
  updatePlayerStats();
  updateConnectionsStats();
}

function updateTeamStats() {
  const hs  = getTeamStats('home');
  const as_ = getTeamStats('away');
  const h   = AppState.teams.home;
  const a   = AppState.teams.away;

  const barHtml = (stats, team) => `
    <div class="ts-card">
      <div class="ts-header">
        <span class="ts-dot" style="background:${team.color}"></span>
        <span class="ts-name">${team.name}</span>
        <span class="ts-total">${stats.total} pases</span>
      </div>
      <div class="ts-bar-row">
        <span class="ts-acc">${stats.accuracy}%</span>
        <div class="ts-bar"><div class="ts-fill" style="width:${stats.accuracy}%;background:${team.color}"></div></div>
      </div>
      <div class="ts-pills">
        <span class="pill complete">✓ ${stats.complete}</span>
        <span class="pill intercepted">✗ ${stats.intercepted}</span>
      </div>
    </div>`;

  const totalPasses = hs.total + as_.total || 1;
  const hPct = Math.round(hs.total / totalPasses * 100);
  const aPct = 100 - hPct;

  document.getElementById('tab-team').innerHTML = `
    ${barHtml(hs, h)}
    ${barHtml(as_, a)}
    <div class="comparison-block">
      <div class="comp-label">Posesión de pases</div>
      <div class="comp-bar">
        <div class="comp-seg" style="flex:${hs.total||1};background:${h.color}">${hs.total>0 ? hPct+'%' : ''}</div>
        <div class="comp-seg" style="flex:${as_.total||1};background:${a.color}">${as_.total>0 ? aPct+'%' : ''}</div>
      </div>
      <div class="comp-names">
        <span style="color:${h.color}">${h.name}</span>
        <span style="color:${a.color}">${a.name}</span>
      </div>
    </div>`;
}

function updatePlayerStats() {
  const activeFlt = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
  const teams     = activeFlt === 'all' ? ['home','away'] : [activeFlt];
  let html        = '';

  teams.forEach(team => {
    const t       = AppState.teams[team];
    const sorted  = [...t.players].sort((a,b) => {
      const sa = getPlayerStats(team, a.id);
      const sb = getPlayerStats(team, b.id);
      return sb.total - sa.total;
    });
    sorted.forEach(p => {
      const s  = getPlayerStats(team, p.id);
      const tc = getContrastColor(t.color);
      html += `
        <div class="ps-row">
          <div class="ps-badge" style="background:${t.color};color:${tc}">${p.number}</div>
          <div class="ps-info">
            <div class="ps-name">${p.name}</div>
            <div class="ps-line">${getLineLabel(p.line)}</div>
          </div>
          <div class="ps-data">
            <div class="ps-acc">${s.accuracy}%</div>
            <div class="ps-counts">${s.complete}✓ ${s.intercepted}✗</div>
          </div>
          <div class="ps-minibar">
            <div class="ps-minifill" style="width:${s.accuracy}%;background:${t.color}"></div>
          </div>
          ${s.topTargets.length ? `<div class="ps-targets">→ ${s.topTargets.join(', ')}</div>` : ''}
        </div>`;
    });
  });

  document.getElementById('player-stats-content').innerHTML =
    html || '<p class="empty-state">Sin datos aún</p>';
}

function updateConnectionsStats() {
  const conns = {};
  AppState.passes.forEach(p => {
    const key = `${p.fromTeam}:${p.fromId}→${p.toTeam}:${p.toId}`;
    if (!conns[key]) conns[key] = { fromTeam:p.fromTeam, fromId:p.fromId, toTeam:p.toTeam, toId:p.toId, total:0, complete:0 };
    conns[key].total++;
    if (p.type === 'complete') conns[key].complete++;
  });

  const sorted = Object.values(conns).sort((a,b) => b.total - a.total).slice(0,12);
  let html = '';

  sorted.forEach(c => {
    const fp  = AppState.teams[c.fromTeam].players.find(p => p.id === c.fromId);
    const tp  = AppState.teams[c.toTeam].players.find(p => p.id === c.toId);
    if (!fp || !tp) return;
    const acc   = Math.round(c.complete / c.total * 100);
    const color = AppState.teams[c.fromTeam].color;
    html += `
      <div class="conn-row">
        <div class="conn-names">
          <span style="color:${color}">#${fp.number} ${fp.name.split(' ')[0]}</span>
          <span class="conn-arr">→</span>
          <span style="color:${color}">#${tp.number} ${tp.name.split(' ')[0]}</span>
        </div>
        <div class="conn-bar"><div class="conn-fill" style="width:${acc}%;background:${color}"></div></div>
        <div class="conn-meta"><span class="cn-total">${c.total}p</span><span class="cn-acc">${acc}%</span></div>
      </div>`;
  });

  document.getElementById('connections-content').innerHTML =
    html || '<p class="empty-state">Sin pases registrados</p>';
}

function updateRecentPasses() {
  const recent = AppState.passes.slice(-6).reverse();
  const el     = document.getElementById('recent-passes');
  if (recent.length === 0) {
    el.innerHTML = '<p class="empty-state">Sin pases aún</p>';
    return;
  }
  el.innerHTML = recent.map(p => {
    const fp = AppState.teams[p.fromTeam].players.find(pl => pl.id === p.fromId);
    const tp = AppState.teams[p.toTeam].players.find(pl => pl.id === p.toId);
    if (!fp || !tp) return '';
    const color = AppState.teams[p.fromTeam].color;
    const cls   = p.type === 'complete' ? 'rp-ok' : 'rp-err';
    const icon  = p.type === 'complete' ? '✓' : '✗';
    return `<div class="rp-item ${cls}">
      <span class="rp-icon">${icon}</span>
      <span class="rp-text" style="color:${color}">#${fp.number}→#${tp.number}</span>
      <span class="rp-names">${fp.name.split(' ')[0]} → ${tp.name.split(' ')[0]}</span>
    </div>`;
  }).join('');
}
