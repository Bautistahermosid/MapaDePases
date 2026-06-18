'use strict';

// ============================================================
// FIELD CONSTANTS (all in SVG user units)
// Field proportional to real 105m x 68m FIFA pitch
// Scale: 650px / 68m = 9.559 px/m
// ============================================================
const FIELD = {
  svgW: 700, svgH: 1060,
  left: 25, right: 675, top: 25, bottom: 1035,
  midX: 350, midY: 530,
  fieldW: 650, fieldH: 1010, halfH: 505,
  // Derived measurements (in px)
  penAreaHalfW: 193,  // 40.32m/2 * scale
  penAreaH:     158,  // 16.5m   * scale
  goalAreaHalfW: 88,  // 18.32m/2 * scale
  goalAreaH:    53,   // 5.5m    * scale
  penSpotDist:  105,  // 11m     * scale
  centerCircleR: 88,  // 9.15m   * scale
  cornerArcR:   10,   // 1m      * scale
  goalHalfW:    35,   // 7.32m/2 * scale
  goalDepth:    16,   // visual only
};

// ============================================================
// FORMATION DEFINITIONS
// relX: 0=left, 1=right (across field width)
// relY: 0=goal-line, 1=center-line (within a team's half)
// ============================================================
const FORMATION_DEFS = {
  '4-4-2': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.140,relY:0.20},{line:'def',relX:0.375,relY:0.17},{line:'def',relX:0.625,relY:0.17},{line:'def',relX:0.860,relY:0.20},
    {line:'mid',relX:0.140,relY:0.44},{line:'mid',relX:0.375,relY:0.40},{line:'mid',relX:0.625,relY:0.40},{line:'mid',relX:0.860,relY:0.44},
    {line:'fwd',relX:0.360,relY:0.64},{line:'fwd',relX:0.640,relY:0.64},
  ],
  '4-3-3': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.140,relY:0.20},{line:'def',relX:0.375,relY:0.17},{line:'def',relX:0.625,relY:0.17},{line:'def',relX:0.860,relY:0.20},
    {line:'mid',relX:0.280,relY:0.43},{line:'mid',relX:0.500,relY:0.40},{line:'mid',relX:0.720,relY:0.43},
    {line:'fwd',relX:0.170,relY:0.66},{line:'fwd',relX:0.500,relY:0.69},{line:'fwd',relX:0.830,relY:0.66},
  ],
  '4-2-3-1': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.140,relY:0.20},{line:'def',relX:0.375,relY:0.17},{line:'def',relX:0.625,relY:0.17},{line:'def',relX:0.860,relY:0.20},
    {line:'mid',relX:0.350,relY:0.34},{line:'mid',relX:0.650,relY:0.34},
    {line:'mid',relX:0.170,relY:0.52},{line:'mid',relX:0.500,relY:0.54},{line:'mid',relX:0.830,relY:0.52},
    {line:'fwd',relX:0.500,relY:0.70},
  ],
  '3-5-2': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.250,relY:0.20},{line:'def',relX:0.500,relY:0.17},{line:'def',relX:0.750,relY:0.20},
    {line:'mid',relX:0.100,relY:0.44},{line:'mid',relX:0.300,relY:0.40},{line:'mid',relX:0.500,relY:0.38},{line:'mid',relX:0.700,relY:0.40},{line:'mid',relX:0.900,relY:0.44},
    {line:'fwd',relX:0.350,relY:0.66},{line:'fwd',relX:0.650,relY:0.66},
  ],
  '5-3-2': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.100,relY:0.21},{line:'def',relX:0.300,relY:0.18},{line:'def',relX:0.500,relY:0.16},{line:'def',relX:0.700,relY:0.18},{line:'def',relX:0.900,relY:0.21},
    {line:'mid',relX:0.280,relY:0.44},{line:'mid',relX:0.500,relY:0.40},{line:'mid',relX:0.720,relY:0.44},
    {line:'fwd',relX:0.360,relY:0.66},{line:'fwd',relX:0.640,relY:0.66},
  ],
  '3-4-3': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.250,relY:0.20},{line:'def',relX:0.500,relY:0.17},{line:'def',relX:0.750,relY:0.20},
    {line:'mid',relX:0.170,relY:0.42},{line:'mid',relX:0.400,relY:0.39},{line:'mid',relX:0.600,relY:0.39},{line:'mid',relX:0.830,relY:0.42},
    {line:'fwd',relX:0.170,relY:0.66},{line:'fwd',relX:0.500,relY:0.69},{line:'fwd',relX:0.830,relY:0.66},
  ],
  '4-5-1': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.140,relY:0.20},{line:'def',relX:0.375,relY:0.17},{line:'def',relX:0.625,relY:0.17},{line:'def',relX:0.860,relY:0.20},
    {line:'mid',relX:0.100,relY:0.44},{line:'mid',relX:0.300,relY:0.40},{line:'mid',relX:0.500,relY:0.38},{line:'mid',relX:0.700,relY:0.40},{line:'mid',relX:0.900,relY:0.44},
    {line:'fwd',relX:0.500,relY:0.66},
  ],
  '4-1-4-1': [
    {line:'gk', relX:0.500,relY:0.04},
    {line:'def',relX:0.140,relY:0.20},{line:'def',relX:0.375,relY:0.17},{line:'def',relX:0.625,relY:0.17},{line:'def',relX:0.860,relY:0.20},
    {line:'mid',relX:0.500,relY:0.33},
    {line:'mid',relX:0.140,relY:0.50},{line:'mid',relX:0.375,relY:0.47},{line:'mid',relX:0.625,relY:0.47},{line:'mid',relX:0.860,relY:0.50},
    {line:'fwd',relX:0.500,relY:0.68},
  ],
};

// ============================================================
// COORDINATE HELPERS
// ============================================================
function relToSVG(relX, relY, team) {
  return {
    x: FIELD.left + relX * FIELD.fieldW,
    y: team === 'home'
      ? FIELD.bottom - relY * FIELD.halfH   // home: bottom half, y=0 at goal
      : FIELD.top    + relY * FIELD.halfH   // away: top half,    y=0 at goal
  };
}

function applyFormation(team, formKey) {
  const def = FORMATION_DEFS[formKey];
  if (!def) return;
  const players = AppState.teams[team].players;
  def.forEach((pos, i) => {
    if (!players[i]) return;
    const c = relToSVG(pos.relX, pos.relY, team);
    players[i].x    = c.x;
    players[i].y    = c.y;
    players[i].line = pos.line;
  });
  AppState.teams[team].formation = formKey;
  saveState();
}

function getLineLabel(line) {
  return { gk:'Arquero', def:'Defensa', mid:'Mediocampista', fwd:'Delantero' }[line] || line;
}
