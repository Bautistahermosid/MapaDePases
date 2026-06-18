'use strict';

// ============================================================
// FIELD DRAWING (SVG)
// ============================================================
function drawField() {
  const grassEl = document.getElementById('layer-grass');
  const linesEl = document.getElementById('layer-field-lines');
  if (!grassEl || !linesEl) return;

  const F   = FIELD;
  const lw  = 1.5;
  const lc  = 'rgba(255,255,255,0.35)';

  // --- Grass ---
  grassEl.innerHTML = `
    <rect x="0" y="0" width="${F.svgW}" height="${F.svgH}" fill="#080d14"/>
    <rect x="${F.left}" y="${F.top}" width="${F.fieldW}" height="${F.fieldH}" fill="url(#grass-stripes)"/>
    <rect x="${F.left}" y="${F.top}" width="${F.fieldW}" height="${F.fieldH}" fill="url(#field-vignette)" opacity="0.6"/>
  `;

  const penL  = F.midX - F.penAreaHalfW;
  const gaL   = F.midX - F.goalAreaHalfW;
  const glL   = F.midX - F.goalHalfW;
  const r     = F.cornerArcR;

  // Penalty-arc chord calculation
  const d          = F.penAreaH - F.penSpotDist;           // 53
  const arcOffset  = Math.sqrt(F.centerCircleR**2 - d**2); // ~70.25
  const arcX1      = F.midX - arcOffset;
  const arcX2      = F.midX + arcOffset;

  const lines = `
    <!-- Boundary -->
    <rect x="${F.left}" y="${F.top}" width="${F.fieldW}" height="${F.fieldH}"
          fill="none" stroke="${lc}" stroke-width="${lw}"/>

    <!-- Center line -->
    <line x1="${F.left}" y1="${F.midY}" x2="${F.right}" y2="${F.midY}"
          stroke="${lc}" stroke-width="${lw}"/>

    <!-- Center circle -->
    <circle cx="${F.midX}" cy="${F.midY}" r="${F.centerCircleR}"
            fill="none" stroke="${lc}" stroke-width="${lw}"/>

    <!-- Center spot -->
    <circle cx="${F.midX}" cy="${F.midY}" r="3.5" fill="${lc}"/>

    <!-- ─── TOP (Away) ─── -->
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

    <!-- ─── BOTTOM (Home) ─── -->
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

    <!-- Corner arcs (curves INTO the field) -->
    <path d="M ${F.left+r} ${F.top} A ${r} ${r} 0 0 1 ${F.left} ${F.top+r}"
          fill="none" stroke="${lc}" stroke-width="${lw}"/>
    <path d="M ${F.right-r} ${F.top} A ${r} ${r} 0 0 0 ${F.right} ${F.top+r}"
          fill="none" stroke="${lc}" stroke-width="${lw}"/>
    <path d="M ${F.right-r} ${F.bottom} A ${r} ${r} 0 0 1 ${F.right} ${F.bottom-r}"
          fill="none" stroke="${lc}" stroke-width="${lw}"/>
    <path d="M ${F.left+r} ${F.bottom} A ${r} ${r} 0 0 0 ${F.left} ${F.bottom-r}"
          fill="none" stroke="${lc}" stroke-width="${lw}"/>

    <!-- Team name watermarks -->
    <text id="field-away-label" x="${F.midX}" y="${F.midY - 12}"
          fill="rgba(255,255,255,0.12)" font-size="14" font-family="Inter,sans-serif"
          font-weight="800" text-anchor="middle" letter-spacing="3"></text>
    <text id="field-home-label" x="${F.midX}" y="${F.midY + 26}"
          fill="rgba(255,255,255,0.12)" font-size="14" font-family="Inter,sans-serif"
          font-weight="800" text-anchor="middle" letter-spacing="3"></text>
  `;

  linesEl.innerHTML = lines;
  updateFieldLabels();
}

function updateFieldLabels() {
  const hl = document.getElementById('field-home-label');
  const al = document.getElementById('field-away-label');
  if (hl) hl.textContent = AppState.teams.home.name.toUpperCase();
  if (al) al.textContent = AppState.teams.away.name.toUpperCase();
}
