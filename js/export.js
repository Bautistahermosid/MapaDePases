'use strict';

// ============================================================
// DATA EXPORT
// ============================================================

function exportJSON() {
  const data = {
    meta:  { exportDate: new Date().toISOString(), version: '1.0', app: 'Mapa de Pases' },
    teams: AppState.teams,
    passes: AppState.passes,
    stats: {
      home: getTeamStats('home'),
      away: getTeamStats('away'),
      players: {
        home: AppState.teams.home.players.map(p => ({...p, stats: getPlayerStats('home', p.id)})),
        away: AppState.teams.away.players.map(p => ({...p, stats: getPlayerStats('away', p.id)}))
      }
    }
  };
  download(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}),
    `mapa-pases-${datestamp()}.json`);
}

function exportCSV() {
  const rows = [
    ['Equipo','Desde_Num','Desde_Nombre','Desde_Posicion','Hacia_Num','Hacia_Nombre','Tipo','Timestamp']
  ];
  AppState.passes.forEach(p => {
    const fp = AppState.teams[p.fromTeam].players.find(pl => pl.id === p.fromId);
    const tp = AppState.teams[p.toTeam].players.find(pl => pl.id === p.toId);
    rows.push([
      AppState.teams[p.fromTeam].name,
      fp?.number ?? '',
      fp?.name ?? '',
      getLineLabel(fp?.line ?? ''),
      tp?.number ?? '',
      tp?.name ?? '',
      p.type === 'complete' ? 'Completado' : 'Interceptado',
      new Date(p.timestamp).toISOString()
    ]);
  });
  const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');
  download(new Blob([csv], {type:'text/csv;charset=utf-8'}),
    `mapa-pases-${datestamp()}.csv`);
}

function exportPNG() {
  const svg     = document.getElementById('field-svg');
  const svgData = new XMLSerializer().serializeToString(svg);
  const canvas  = document.createElement('canvas');
  const rect    = svg.getBoundingClientRect();
  const scale   = 2;
  canvas.width  = rect.width  * scale;
  canvas.height = rect.height * scale;
  const ctx     = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const blob = new Blob([svgData], {type:'image/svg+xml;charset=utf-8'});
  const url  = URL.createObjectURL(blob);
  const img  = new Image();

  img.onload = () => {
    ctx.fillStyle = '#0c1820';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, rect.width, rect.height);
    URL.revokeObjectURL(url);
    canvas.toBlob(b => download(b, `mapa-pases-${datestamp()}.png`), 'image/png');
  };
  img.onerror = () => { URL.revokeObjectURL(url); alert('Error al exportar. Probá con JSON o CSV.'); };
  img.src = url;
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a   = Object.assign(document.createElement('a'), {href:url, download:filename});
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function datestamp() {
  return new Date().toISOString().slice(0,10);
}
