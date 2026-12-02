/* ══════════════════════════════════════════════════════════════════
   MEASUREMENTS TAB — ported from Kai-Merged.html
   Rooms is the scope-level index plus the Project Measurements rollup;
   Floor plan is the per-room canvas and toolbox. Which room the plan
   shows comes from the left rail, the same as every other panel.
   ══════════════════════════════════════════════════════════════════ */
/* ════════════════════════════════════════════════
   FLOOR PLAN — group/room level (layout + skin only, not wired)
   ════════════════════════════════════════════════ */
/* per-room dimensions (ft). Fallback to a 10×10×9 demo box. */
const ROOM_DIMS = {
  'Kitchen':      {w:14, l:12, h:9},
  'Living Room':  {w:18, l:14, h:9},
  'Primary Bed':  {w:14, l:13, h:9},
  'Bedroom 2':    {w:12, l:11, h:8},
  'Primary Bath': {w:10, l:8,  h:9},
  // Bathroom stays unmeasured on purpose: the room index and the
  // "N of M rooms measured" rollup both need a gap to show.
  'Bathroom':     null,
  'Garage':       {w:20, l:20, h:10},
};
/* Which groups are EXTERIOR. Exterior groups roll up separately from
   interior ones in the measurements table — a garage slab or a facade
   isn't part of interior finished area. */
const EXTERIOR_ROOMS = ['Garage'];
function isExteriorRoom(room){ return EXTERIOR_ROOMS.indexOf(room) !== -1; }

function roomDims(room){ return ROOM_DIMS[room] || {w:10, l:10, h:9}; }

/* ══════════ ROOM INDEX (scope-level floor plan — Variant A) ══════════
   Added from Floorplan.html. Renders when the Floor plan tab is open and
   the scope (not a group/task) is selected in the left panel. Each card
   opens that room's own plan. */
/* ══════════ SCOPE-LEVEL ROLLUPS ══════════
   Aggregates every room's measurements into project totals, plus a
   per-flooring-type breakdown. Modelled on the Project Measurements
   sheet.

   MEASURED-ONLY RULE: unmeasured rooms (fpRoomMeasured() === false) are
   EXCLUDED from every total. roomDims() falls back to a 10x10x9 stub for
   them, so counting them would silently invent square footage. They are
   still listed in the table, with em-dashes, and counted in the
   "N of M rooms measured" line so the gap is visible rather than hidden. */

/* Flooring area per type for one room, keyed by type.
   Placed flooring items carry w/h in feet. */
function roomFlooringByType(room){
  const out = {};
  (floorItems(room) || []).forEach(it => {
    if ((it.cat || 'floor') !== 'floor') return;
    const a = (it.w || 0) * (it.h || 0);
    if (!a) return;
    out[it.type] = (out[it.type] || 0) + a;
  });
  return out;
}

/* Per-room measurement row. Unmeasured rooms return nulls, not zeros —
   the difference matters when the table renders em-dashes. */
function roomMeasurements(room){
  const measured = fpRoomMeasured(room);
  if (!measured) {
    return { room, measured:false, w:null, l:null, h:null,
             area:null, perimeter:null, walls:null, flooring:{} };
  }
  const d = roomDims(room);
  const perimeter = 2 * (d.w + d.l);
  return {
    room, measured:true,
    w:d.w, l:d.l, h:d.h,
    area: netFloorArea(room),
    perimeter,
    walls: perimeter * d.h,
    flooring: roomFlooringByType(room),
  };
}

/* Project-wide totals. Measured rooms only, split interior vs exterior. */
/* Which rooms this tab is about. The rail is the context here as much as
   it is anywhere else: with a group or a task selected, the Floorplan is
   about that room, and summing the whole house under a breadcrumb that
   says KITCHEN is the pane answering a question nobody asked. */
function _fpRooms(){
  const all = Object.keys(ROOM_DIMS);
  const r = (typeof fpRoom === 'function') ? fpRoom() : null;
  return (r && all.indexOf(r) !== -1) ? [r] : all;
}
function scopeMeasurements(){
  const rooms = _fpRooms();
  const rows  = rooms.map(roomMeasurements);

  const sum = list => {
    const flooring = {};
    list.forEach(r => Object.keys(r.flooring).forEach(t => {
      flooring[t] = (flooring[t] || 0) + r.flooring[t];
    }));
    return {
      // "Listed area" = raw w x l before wall/counter deductions.
      // "Measured area" = netFloorArea, which deducts them.
      listedArea: list.reduce((s,r) => s + r.w * r.l, 0),
      area:       list.reduce((s,r) => s + r.area, 0),
      perimeter:  list.reduce((s,r) => s + r.perimeter, 0),
      walls:      list.reduce((s,r) => s + r.walls, 0),
      flooring,
    };
  };

  const interiorRows = rows.filter(r => !isExteriorRoom(r.room));
  const exteriorRows = rows.filter(r =>  isExteriorRoom(r.room));
  const meas   = rows.filter(r => r.measured);
  const intM   = interiorRows.filter(r => r.measured);
  const extM   = exteriorRows.filter(r => r.measured);

  const all = sum(meas);
  return {
    rows, interiorRows, exteriorRows,
    interior: sum(intM),
    exterior: sum(extM),
    roomsTotal: rows.length,
    roomsMeasured: meas.length,
    listedArea: all.listedArea,
    area:       all.area,
    perimeter:  all.perimeter,
    walls:      all.walls,
    flooring:   all.flooring,
  };
}

function fpsNum(v, unit){
  if (v === null || v === undefined || v === 0) return '<span class="fps-dash">\u2014</span>';
  return `${Math.round(v).toLocaleString()}<span class="fps-unit">${unit}</span>`;
}

/* Table-cell number: no unit (the unit lives in the column header, so it
   isn't repeated ~90 times down the table). Keeps the em-dash for empties. */
function fpsCell(v){
  if (v === null || v === undefined || v === 0) return '<span class="fps-dash">\u2014</span>';
  return Math.round(v).toLocaleString();
}

/* Overview strip — the big numbers across the top. */
function fpsOverview(m){
  /* Overview card — three tiers of hierarchy:

       TIER 1  Listed / Measured area  — the headline figures, large
       TIER 2  Perimeter / Walls       — supporting metrics, medium
       TIER 3  Flooring breakdown      — a subdivision of one number,
                                         set quietly under its own label

     The flooring row is visually SUBORDINATE rather than a peer row: it
     is a breakdown of the "Flooring" total, so it sits in an indented
     block with a caption, not as a second rank of equal-weight metrics.
     Labels are regular weight so the figures carry the emphasis. */

  const floorTotal = FLOORING_TYPES.reduce((s,t) => s + (m.flooring[t] || 0), 0);

  const lead = [
    ['Listed area',   fpsNum(m.listedArea, ' sqft')],
    ['Measured area', fpsNum(m.area,       ' sqft')],
  ];
  const support = [
    ['Perimeter', fpsNum(m.perimeter, ' ft')],
    ['Walls',     fpsNum(m.walls,     ' sqft')],
    // Flooring total sits with the other supporting metrics; the chips
    // below break it down by type.
    ['Flooring',  fpsNum(floorTotal,  ' sqft')],
  ];

  const used = FLOORING_TYPES.filter(t => m.flooring[t]);
  const chips = used.length
    ? used.map(t => `<div class="fps-ov-chip">
        <span class="fps-ov-chip-sw">${fpHatchSwatch(t, 'var(--white)')}</span>
        <span class="fps-ov-chip-txt">
          <span class="fps-ov-chip-k">${t}</span>
          <span class="fps-ov-chip-v">${fpsNum(m.flooring[t], ' sqft')}</span>
        </span>
      </div>`).join('')
    : `<div class="fps-ov-chip"><span class="fps-ov-chip-v fps-ov-none">None specified</span></div>`;

  const cell = (k, v, cls) => `<div class="fps-ov-m ${cls}">
      <span class="fps-ov-k">${k}</span>
      <span class="fps-ov-v">${v}</span>
    </div>`;

  /* No title and no description. The tab bar says FLOORPLAN and the
     navigation band says where in the scope you are; a heading under
     both of them named the pane a third time, and the sentence under
     that described what the figures beneath it already show. Table goes
     into the card, on the line it belongs to — it opens these same
     measurements, so it sits at the end of them. */
  return `<div class="fps-ov fps-ov-card">
    <div class="fps-ov-main">
      <div class="fps-ov-lead">
        ${lead.map(([k,v]) => cell(k, v, 'fps-ov-m-lead')).join('')}
      </div>
      <div class="fps-ov-support">
        ${support.map(([k,v]) => cell(k, v, 'fps-ov-m-sup')).join('')}
      </div>
      <button class="art-sec-cta is-ghost fps-ov-table" onclick="openFpsTable()"
        title="Open these measurements as a table">Table</button>
    </div>

    <div class="fps-ov-floorblock">
      <div class="fps-ov-chips">${chips}</div>
    </div>

  </div>`;
}

/* Per-room table — OPTION 3: the room thumbnail lives inline in the
   dimension cell, so this single view does the job cards were doing
   (visual room recognition) while staying scannable for review.

   Rows are grouped into EXTERIOR and INTERIOR sections, each led by its
   own rollup row, matching the Project Measurements sheet. Every flooring
   type gets a FIXED column whether or not it has area assigned, so the
   table shape stays stable and columns don't shift as flooring is
   specified. Empty cells render an em-dash. */
/* Short codes for the flooring column headers — the full names
   (Hardwood, Laminate, Concrete) were the widest thing in the table.
   A legend under the table maps code -> name. */
const FLOOR_ABBR = {
  'Tile':'Tile', 'Hardwood':'Wood', 'Carpet':'Carp', 'Vinyl':'Vinyl',
  'Laminate':'Lam', 'Stone':'Stone', 'Concrete':'Conc',
};

/* Full measurements table in a centred modal — real width, so the table
   is the FULL version (no abbreviations, units on every cell). Dismiss via
   the close button, the backdrop, or Escape (wired in the shell). */
function fpsTableModal(m){
  return `<div class="fps-modal-backdrop" onclick="closeFpsTable()">
    <div class="fps-modal" role="dialog" aria-modal="true" aria-label="Project measurements"
         onclick="event.stopPropagation()">
      <div class="fps-modal-head">
        <span class="fps-modal-title">Project Measurements</span>
        <button class="fps-modal-x" onclick="closeFpsTable()" aria-label="Close">\u00d7</button>
      </div>
      <div class="fps-modal-body">${fpsTable(m)}</div>
    </div>
  </div>`;
}

function fpsTable(m){
  const types = FLOORING_TYPES;

  const head = `<tr>
    <th class="fps-th-name">Group Name</th>
    <th class="fps-th-dim">Width \u00d7 Length \u00d7 Height</th>
    <th>Area</th><th>Perimeter</th><th>Walls</th>
    ${types.map(t => `<th>${t}</th>`).join('')}
  </tr>`;

  const totalRow = (label, tot, any) => `<tr class="fps-tr-total">
    <td class="fps-td-name">${label}</td>
    <td class="fps-td-dim"></td>
    <td>${any ? fpsNum(tot.area, ' sqft')      : '<span class="fps-dash">\u2014</span>'}</td>
    <td>${any ? fpsNum(tot.perimeter, ' ft')   : '<span class="fps-dash">\u2014</span>'}</td>
    <td>${any ? fpsNum(tot.walls, ' sqft')     : '<span class="fps-dash">\u2014</span>'}</td>
    ${types.map(t => `<td>${any ? fpsNum(tot.flooring[t], ' sqft') : '<span class="fps-dash">\u2014</span>'}</td>`).join('')}
  </tr>`;

  const bodyRow = r => {
    const dims = r.measured
      ? `<span class="fps-dimtxt">${r.w}\u2032 \u00d7 ${r.l}\u2032 \u00d7 ${r.h}\u2032</span>`
      : `<span class="fps-dimtxt fps-dash">Not measured</span>`;
    return `<tr class="fps-tr${r.measured ? '' : ' fps-tr-unmeasured'}"
              onclick="openRoomFromScopePlan('${r.room.replace(/'/g, "\\'")}')"
              tabindex="0" role="button">
      <td class="fps-td-name">${r.room}</td>
      <td class="fps-td-dim">${dims}</td>
      <td>${fpsNum(r.area, ' sqft')}</td>
      <td>${fpsNum(r.perimeter, ' ft')}</td>
      <td>${fpsNum(r.walls, ' sqft')}</td>
      ${types.map(t => `<td>${fpsNum(r.flooring[t], ' sqft')}</td>`).join('')}
    </tr>`;
  };

  const extAny = m.exteriorRows.some(r => r.measured);
  const intAny = m.interiorRows.some(r => r.measured);

  const sections =
      totalRow('Exterior Groups (totals)', m.exterior, extAny)
    + m.exteriorRows.map(bodyRow).join('')
    + totalRow('Interior Groups (totals)', m.interior, intAny)
    + m.interiorRows.map(bodyRow).join('');

  return `<table class="fps-tbl">${head}${sections}</table>`;
}

/* ══════════ SCOPE-LEVEL FLOOR PLAN ══════════
   The scope view now leads with the Rooms cards. The full measurements
   table lives in a modal, opened from a link in the overview card — this
   frees the table from the panel's width (it was the only reason the
   table needed compacting) and makes the spatial Rooms view the default. */
let fpsTableModalOpen = false;
function openFpsTable(){ fpsTableModalOpen = true;  renderWork(); }
function closeFpsTable(){ fpsTableModalOpen = false; renderWork(); }

/* ── ROOMS VIEW ────────────────────────────────────────────────────
   One card per room. Cards are uniform size; the mini plan inside is
   drawn to the room's own proportions and SPLIT by material when a room
   carries more than one — a real scope often mixes materials in a single
   room (tile at a wet zone, hardwood through the rest), so the card has
   to show that rather than assuming one floor per room.

   Each material gets its own row in the card's rollup: swatch, name and
   area. Unmeasured rooms keep the dashed empty outline. */

let _hmId = 0;

/* Mini plan — a plain proportional outline of the room. The material
   split used to be drawn as hatch bands inside this shape, but the bands
   implied a spatial arrangement we don't actually know (we know Kitchen
   is 40% tile, not WHERE the tile is). The swatch rollup below the plan
   carries the material story instead. */
function fpsMiniSplit(d, mats){
  const W=84, H=58, pad=3;
  const sc=Math.min((W-pad*2)/d.w,(H-pad*2)/d.l);
  const w=d.w*sc, l=d.l*sc, x=(W-w)/2, y=(H-l)/2;
  return `<svg class="fps-mini" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${l.toFixed(1)}"
      fill="var(--white)" stroke="var(--ink)" stroke-width="1.25"/></svg>`;
}

function fpsMiniEmptyLg(){
  const W=84, H=58;
  return `<svg class="fps-mini" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
    <rect x="4" y="8" width="${W-8}" height="${H-16}" fill="none" stroke="var(--stroke)"
      stroke-width="1.25" stroke-dasharray="3 3"/></svg>`;
}

/* Materials in a room, largest first, with their areas. */
function roomMaterials(room){
  const by = roomFlooringByType(room);
  return Object.keys(by)
    .map(t => ({ type:t, area:by[t] }))
    .sort((a,b) => b.area - a.area);
}

function fpsHomePlan(){
  const cards = _fpRooms().map(r => {
    const measured = fpRoomMeasured(r);
    const d = roomDims(r);
    const mats = measured ? roomMaterials(r) : [];
    const totalFloor = mats.reduce((s,m) => s + m.area, 0);

    const rollup = mats.length
      ? mats.map(m => `<div class="fps-mrow">
          <span class="fps-mrow-sw">${fpHatchSwatch(m.type, 'var(--white)')}</span>
          <span class="fps-mrow-k">${m.type}</span>
          <span class="fps-mrow-v">${Math.round(m.area).toLocaleString()}<span class="fps-unit"> sqft</span></span>
        </div>`).join('')
      : `<div class="fps-mrow fps-mrow-none"><span class="fps-mrow-k">No flooring specified</span></div>`;

    return `<button class="fps-card${measured ? '' : ' unmeasured'}" data-fgrp="${esc(String(r))}"
              onclick="openRoomFromScopePlan('${r.replace(/'/g, "\\'")}')">
      <div class="fps-card-top">
        <span class="fps-name">${r}</span>
        <span class="fps-dims${measured ? '' : ' none'}">${measured ? `${d.w}\u2032 \u00d7 ${d.l}\u2032 \u00d7 ${d.h}\u2032` : 'Not measured'}</span>
      </div>
      ${measured ? fpsMiniSplit(d, mats) : fpsMiniEmptyLg()}
      <div class="fps-foot">
        <span class="fps-foot-k">Total sqft</span>
        <span class="fps-area${measured ? '' : ' none'}">${measured ? `${(d.w * d.l).toLocaleString()}<span class="fps-unit"> sqft</span>` : '\u2014'}</span>
      </div>
      <div class="fps-mats">
        ${rollup}
        ${mats.length > 1 ? `<div class="fps-mrow fps-mrow-total">
          <span class="fps-mrow-k">Flooring total</span>
          <span class="fps-mrow-v">${Math.round(totalFloor).toLocaleString()}<span class="fps-unit"> sqft</span></span>
        </div>` : ''}
      </div>
    </button>`;
  }).join('');

  return `<div class="fpsh-wrap"><div class="fps-grid">${cards}</div></div>`;
}


function fpsRoomIndex(){
  const rooms=_fpRooms();
  const cards=rooms.map(r=>{
    const m=fpRoomMeasured(r);
    const d=roomDims(r);
    return `<button class="fps-card${m?'':' unmeasured'}" data-fgrp="${esc(String(r))}" onclick="openRoomFromScopePlan('${r.replace(/'/g,"\\'")}')">
      <div class="fps-card-top">
        <span class="fps-name">${r}</span>
      </div>
      ${m?fpsMini(d):fpsMiniEmpty()}
      <div class="fps-foot">
        <span class="fps-dims${m?'':' none'}">${m?`${d.w}′ × ${d.l}′`:'Not measured'}</span>
        <span class="fps-area">${m?`${d.w*d.l} sqft`:''}</span>
      </div>
    </button>`;
  }).join('');
  // OPTION 3: the table carries the room thumbnail inline, so the separate
  // card grid is redundant and no longer rendered. `cards` is left computed
  // above so restoring a card view (or a Table/Cards toggle) stays a
  // one-line change.
  void cards;
  const m = scopeMeasurements();
  // Overview card (with the "View measurements" link) + Rooms cards as the
  // default surface. The full table is a modal, rendered only when open.
  return `${fpsOverview(m)}${fpsHomePlan()}${fpsTableModalOpen ? fpsTableModal(m) : ''}`;
}

/* Small room thumbnail for the table's dimension cell. Proportional to the
   room, so a long thin hallway reads differently from a square bedroom. */
function fpsThumb(d){
  const S=18, pad=2.5;
  if(!d) return `<span class="fps-thumb-wrap"><svg class="fps-thumb" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" fill="none">
    <rect x="${pad}" y="${pad}" width="${S-pad*2}" height="${S-pad*2}" fill="none" stroke="var(--stroke)" stroke-width="1" stroke-dasharray="2 2"/></svg></span>`;
  const sc=Math.min((S-pad*2)/d.w,(S-pad*2)/d.l);
  const w=d.w*sc, l=d.l*sc, x=(S-w)/2, y=(S-l)/2;
  return `<span class="fps-thumb-wrap"><svg class="fps-thumb" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" fill="none">
    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${l.toFixed(1)}"
      fill="none" stroke="var(--ink)" stroke-width="1.25"/></svg></span>`;
}
function fpsMini(d){
  const W=64,H=44,pad=3;
  const sc=Math.min((W-pad*2)/d.w,(H-pad*2)/d.l);
  const w=d.w*sc,l=d.l*sc,x=(W-w)/2,y=(H-l)/2;
  return `<svg class="fps-mini" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${l.toFixed(1)}"
      fill="none" stroke="var(--ink)" stroke-width="1.25"/></svg>`;
}
function fpsMiniEmpty(){
  return `<svg class="fps-mini" width="64" height="44" viewBox="0 0 64 44" fill="none">
    <rect x="3" y="6" width="58" height="32" fill="none" stroke="var(--stroke)"
      stroke-width="1.25" stroke-dasharray="3 3"/></svg>`;
}
function openRoomFromScopePlan(room){
  /* The tools no longer ride in with the room. Opening a group is a
     request to look at the plan; editing it is a second decision, and
     the Tools toggle in the tab bar is where that lives. */
  /* Select the group on the rail — every panel here takes its context
     from the rail — then switch this tab from the index to the plan. */
  if(typeof selectGroup === 'function') selectGroup(room);
  if(typeof setMeasView === 'function') setMeasView('plan');
}
function fpRoomMeasured(room){ return !!ROOM_DIMS[room]; }
function fpStat(label,val,unit){
  return `<div class="fp-stat">
    <span class="fp-stat-label">${label}</span>
    <span class="fp-stat-val">${val}<span class="fp-stat-unit">${unit}</span></span>
  </div>`;
}
/* SVG floor plan — reproduces the reference outline, rotated to a vertical orientation.
   Coordinate space 0..600 (w) x 0..900 (h); the plan sits inset with dimension chains. */
function fpPlanSVG(d, room){
  const ink='var(--ink)', paper='var(--paper)', win='#A9D3E8', stroke='var(--stroke)';
  const W=2.5; // wall stroke
  /* Portrait plan. Reference rotated 90° CW:
       ref top wall (18ft, window)  → RIGHT edge (vertical), window on it
       ref left wall (alcove)       → TOP edge, alcove jogs up
       ref bottom wall (door)       → LEFT edge, door on it
       ref right wall (chamfer+win) → BOTTOM edge, chamfer + window
     Body box: x 150..450, y 95..735  */
  const L=150, R=450, T=95, B=735;
  // outline, clockwise from top-left. Comments track each feature.
  const wall=[
    `M${L},${T}`,
    // TOP edge (was left wall): rectangular alcove jutting UP
    `L210,${T}`, `L210,${T-42}`, `L300,${T-42}`, `L300,${T}`,   // alcove up
    `L${R},${T}`,
    // RIGHT edge (was top wall, holds the 18ft window) — straight down
    `L${R},${B}`,
    // BOTTOM edge (was right wall): chamfered corners + straight run
    `L370,${B}`, `L340,${B+34}`,           // chamfer in
    `L250,${B+34}`, `L220,${B}`,           // chamfer out
    `L${L},${B}`,
    // LEFT edge (was bottom wall) back up to start
    `Z`
  ].join(' ');
  // corner ticks — small right-angle brackets sitting inside each square corner
  const ct=(x,y,sx,sy)=>`<path d="M${x},${y+sy*18} L${x},${y} L${x+sx*18},${y}" fill="none" stroke="${ink}" stroke-width="2"/>`;
  const corners = ct(L,T,1,1)+ct(R,T,-1,1)+ct(L,B,1,-1)+ct(R,B,-1,-1);
  // WINDOW 1 — on the RIGHT edge (the 18ft wall), clearly a blue segment with black jambs
  const win1=`
    <rect x="${R-3.5}" y="300" width="7" height="120" fill="${win}"/>
    <rect x="${R-6}" y="294" width="12" height="10" fill="${ink}"/>
    <rect x="${R-6}" y="416" width="12" height="10" fill="${ink}"/>`;
  // WINDOW 2 — on the BOTTOM edge chamfer straight (short wall)
  const win2=`
    <rect x="270" y="${B+34-3.5}" width="70" height="7" fill="${win}"/>
    <rect x="266" y="${B+34-6}" width="10" height="12" fill="${ink}"/>
    <rect x="336" y="${B+34-6}" width="10" height="12" fill="${ink}"/>`;
  // DOOR — on the LEFT edge: opening cut white, leaf line + quarter-circle swing arc
  const doorTop=340, doorBot=440;
  const door=`
    <rect x="${L-4}" y="${doorTop}" width="8" height="${doorBot-doorTop}" fill="${paper}"/>
    <line x1="${L}" y1="${doorTop}" x2="${L+100}" y2="${doorTop}" stroke="${ink}" stroke-width="2"/>
    <path d="M${L+100},${doorTop} A100,100 0 0,1 ${L},${doorBot}" fill="none" stroke="${ink}" stroke-width="1.6"/>
    <path d="M${L},${doorTop} l6,-6 M${L},${doorTop} l6,6" stroke="${ink}" stroke-width="1.5" fill="none"/>`;
  // center fixture
  const fixture=`<rect x="277" y="392" width="46" height="46" fill="${paper}" stroke="${ink}" stroke-width="2"/>`;
  // ── PLACED FLOORING ITEMS ── map ft-units to plan coords (body L..R × T..B)
  const bodyL=150, bodyR=450, bodyT=95, bodyB=735;
  const sx=(bodyR-bodyL)/d.w, sy=(bodyB-bodyT)/d.l;
  const items = room ? floorItems(room) : [];
  let defs='', shapes='';
  // grid pattern for wall voids (matches the canvas 24px grid feel, scaled into plan units)
  defs+=`<pattern id="fp-voidgrid" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${paper}"/><path d="M24 0V24M0 24H24" stroke="rgba(26,26,26,.10)" stroke-width="1"/></pattern>`;
  // Draw flooring FIRST so counters / walls / objects always land on top,
  // regardless of the order the user placed them in. Without this, a
  // flooring module added after a counter would cover it.
  const _catRank = it => ((it.cat||'floor')==='floor' ? 0 : 1);
  const _ordered = items.slice().sort((a,b)=>_catRank(a)-_catRank(b));
  _ordered.forEach(it=>{
    const sel = it.id===fpSelId;
    const cat = it.cat||'floor';
    const isWall = cat==='wall';
    const px=bodyL+it.x*sx, py=bodyT+it.y*sy, pw=it.w*sx, ph=it.h*sy;
    const cx=px+pw/2, cy=py+ph/2;
    const rot = it.rot ? ` transform="rotate(${it.rot} ${cx} ${cy})"` : '';
    let fill, stkW, label;
    if(isWall){
      // void: grid shows through; outline matches room walls (weight W). Selected → light-yellow fill.
      fill = sel ? '#FBFCC9' : 'url(#fp-voidgrid)';
      stkW = W;               // same thickness as room perimeter walls
      label = '';             // walls too thin for a centered label
    } else if(cat==='object'){
      // solid midtone fill, white label showing the object's name (or its type)
      fill = sel ? '#FBFCC9' : '#7D7469';
      stkW = sel?3:1.5;
      label = `<text x="${cx}" y="${cy+4}" text-anchor="middle" class="fp-item-label" fill="#FFFFFF">${objectLabel(it)}</text>`;
    } else if(cat==='counter'){
      // solid light-tan fill, ink label
      fill = sel ? '#FBFCC9' : '#DDD6C8';
      stkW = sel?3:1.5;
      label = `<text x="${cx}" y="${cy+4}" text-anchor="middle" class="fp-item-label">Counter</text>`;
    } else {
      const pid='fi-'+it.id;
      defs+=fpHatchPattern(it.type,pid, sel?'rgba(251,252,201,0.55)':null);
      fill = 'url(#'+pid+')';
      stkW = sel?3:1.5;
      label = `<text x="${cx}" y="${cy+4}" text-anchor="middle" class="fp-item-label">${it.type}</text>`;
    }
    // hide the label when selected (the trash replaces it); show it otherwise
    const showLabel = sel ? '' : label;
    let overlay='';
    if(sel){
      const tri=11;  // triangles sit INSIDE each corner, pointed tip aimed at the corner
      const corner=(ax,ay,dx,dy)=>`<path class="fp-corner-tri" d="M${ax},${ay} L${ax+dx*tri},${ay+dy*tri*0.35} L${ax+dx*tri*0.35},${ay+dy*tri} Z"/>`;
      const corners=
        corner(px,py,1,1)+corner(px+pw,py,-1,1)+corner(px,py+ph,1,-1)+corner(px+pw,py+ph,-1,-1);
      // side resize handles (midpoints) — functional
      const side=(hx,hy,mode,cur)=>`<rect class="fp-side-h" x="${hx-5}" y="${hy-5}" width="10" height="10" style="cursor:${cur}"
            onmousedown="fpItemDown(event,'${room}',${it.id},'${mode}')"/>`;
      const sides=
        side(px+pw,cy,'resize-e','ew-resize')+side(px,cy,'resize-w','ew-resize')+
        side(cx,py+ph,'resize-s','ns-resize')+side(cx,py,'resize-n','ns-resize');
      // rotate handle on a stalk off the right side — visual only, larger
      const rknob=13, stalkX=px+pw+34;
      const rotate=`<line class="fp-rot-stalk" x1="${px+pw}" y1="${cy}" x2="${stalkX-rknob}" y2="${cy}"/>
        <circle class="fp-rot-knob" cx="${stalkX}" cy="${cy}" r="${rknob}"/>
        <path class="fp-rot-ico" d="M${stalkX+5},${cy-4} a6,6 0 1 0 1.5,4" fill="none"/>
        <path class="fp-rot-ico" d="M${stalkX+5},${cy-6.5} l0,3 l-3,0" fill="none"/>`;
      // centered red trash box — deletes, larger
      const ts=34;
      const trash=`<g class="fp-trash" onmousedown="event.stopPropagation();removeFloorItem('${room}',${it.id})" style="cursor:pointer">
        <rect x="${cx-ts/2}" y="${cy-ts/2}" width="${ts}" height="${ts}" fill="var(--error)"/>
        <path d="M${cx-8},${cy-6} h16 M${cx-5},${cy-6} v11 M${cx},${cy-6} v11 M${cx+5},${cy-6} v11 M${cx-6},${cy-6} l1,-3 h10 l1,3" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`;
      overlay = corners + sides + rotate + trash;
    }
    shapes+=`<g class="fp-item${sel?' selected':''}" data-room="${room}" data-id="${it.id}"${rot}>
      <rect class="fp-item-rect" x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${fill}" stroke="${ink}" stroke-width="${stkW}"
            onmousedown="fpItemDown(event,'${room}',${it.id},'move')"/>
      ${showLabel}
      ${overlay}
    </g>`;
  });
  // ── DIMENSION CHAINS ──
  // LEFT: long axis, split 2.5 / 18 / 3.5 to echo the reference (ticks at breaks)
  const lx=95;
  const seg=(y1,y2,label)=>`
    <line x1="${lx-6}" y1="${y1}" x2="${lx+6}" y2="${y1}" stroke="${ink}" stroke-width="1"/>
    <line x1="${lx-6}" y1="${y2}" x2="${lx+6}" y2="${y2}" stroke="${ink}" stroke-width="1"/>
    <g transform="translate(${lx},${(y1+y2)/2})"><rect x="-24" y="-12" width="48" height="24" fill="${paper}" stroke="${stroke}"/><text x="0" y="5" text-anchor="middle" class="fp-svgtag">${label}</text></g>`;
  const y0=T, y1=T+90, y2=B-90, y3=B;
  const dimLeft=`<line x1="${lx}" y1="${y0}" x2="${lx}" y2="${y3}" stroke="${ink}" stroke-width="1"/>${seg(y0,y1,'2.5 ft')}${seg(y1,y2,d.l+' ft')}${seg(y2,y3,'3.5 ft')}`;
  // TOP: short axis (single span across the body width)
  const ty=28;
  const dimTop=`
    <line x1="${L}" y1="${ty}" x2="${R}" y2="${ty}" stroke="${ink}" stroke-width="1"/>
    <line x1="${L}" y1="${ty-6}" x2="${L}" y2="${ty+6}" stroke="${ink}" stroke-width="1"/>
    <line x1="${R}" y1="${ty-6}" x2="${R}" y2="${ty+6}" stroke="${ink}" stroke-width="1"/>
    <g transform="translate(${(L+R)/2},${ty})"><rect x="-24" y="-12" width="48" height="24" fill="${paper}" stroke="${stroke}"/><text x="0" y="5" text-anchor="middle" class="fp-svgtag">${d.w} ft</text></g>`;
  return `<svg class="fp-svg" id="fpSvg" data-sx="${sx}" data-sy="${sy}" data-bl="${bodyL}" data-bt="${bodyT}" viewBox="40 5 470 790" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <defs>${defs}</defs>
    <path d="${wall}" fill="var(--white)" stroke="${ink}" stroke-width="${W}" stroke-linejoin="miter"/>
    ${win1}${win2}${door}${fixture}
    ${shapes}
    ${corners}
    ${dimLeft}${dimTop}
  </svg>`;
}
function fpDim(label,val,unit){
  return `<div class="fp-dimrow">
    <span class="fp-dim-label">${label}</span>
    <button class="fp-dim-ctrl" tabindex="-1" title="Click to edit">
      <span class="fp-dim-val">${val}</span>
      <span class="fp-dim-unit">${unit||'ft'}</span>
    </button>
  </div>`;
}
function fpCaretUp(){ return `<svg viewBox="0 0 10 6" fill="none"><path d="M1 5l4-4 4 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function fpCaretDn(){ return `<svg viewBox="0 0 10 6" fill="none"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function fpAddBtn(label,cls){ return `<button class="fp-add${cls?' '+cls:''}" tabindex="-1">${plusSVG()} ${label}</button>`; }
function fpSelCaret(){ return `<svg class="fp-if-caret" viewBox="0 0 10 6" fill="none"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function fpCaretSm(){ return `<svg viewBox="0 0 10 6" fill="none" style="margin-left:2px"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }

/* ── architectural material hatches (real drafting conventions), ink-on-white ── */
const FLOORING_TYPES = ['Tile','Hardwood','Carpet','Vinyl','Laminate','Stone','Concrete'];
/* returns SVG <pattern> defs (unique id per type) — ink hatch on a bg (white or accent when selected) */
function fpHatchPattern(type,id,bg){
  // Flooring modules must read as a MATERIAL LAYER, not an opaque tile:
  // counters, walls and objects sit on top of the floor and have to stay
  // visible through it. The backing rect used to be solid #fff, which
  // hid anything beneath. It's now translucent — the hatch lines stay
  // full strength so the material is still legible. `bg` is passed as a
  // solid colour on selection; honour that, but soften it too.
  const ink='#1A1A1A';
  const back = bg ? bg : 'rgba(255,255,255,0.35)';
  const P=(body,size)=>`<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" fill="${back}"/>${body}</pattern>`;
  switch(type){
    case 'Tile':      // square grid
      return P(`<path d="M0 0H10M0 0V10" stroke="${ink}" stroke-width="0.6"/>`,10);
    case 'Hardwood':  // long parallel plank lines (one direction)
      return P(`<line x1="0" y1="0.5" x2="14" y2="0.5" stroke="${ink}" stroke-width="0.6"/>`,6);
    case 'Carpet':    // dense stipple
      return P(`<circle cx="1.5" cy="1.5" r="0.5" fill="${ink}"/><circle cx="4.5" cy="3.5" r="0.5" fill="${ink}"/><circle cx="2.5" cy="5" r="0.5" fill="${ink}"/>`,6);
    case 'Vinyl':     // fine close diagonal
      return P(`<path d="M0 5L5 0" stroke="${ink}" stroke-width="0.5"/>`,5);
    case 'Laminate':  // staggered planks (brick-like breaks)
      return P(`<line x1="0" y1="0.5" x2="16" y2="0.5" stroke="${ink}" stroke-width="0.6"/><line x1="8" y1="0.5" x2="8" y2="4" stroke="${ink}" stroke-width="0.6"/><line x1="0" y1="4" x2="16" y2="4" stroke="${ink}" stroke-width="0.6"/><line x1="12" y1="4" x2="12" y2="8" stroke="${ink}" stroke-width="0.6"/>`,8);
    case 'Stone':     // irregular ashlar blocks
      return P(`<path d="M0 7H18M9 0V7M4 7V14M13 7V14" stroke="${ink}" stroke-width="0.6"/>`,14);
    case 'Concrete':  // classic dots + tick speckle
      return P(`<circle cx="4" cy="5" r="0.7" fill="${ink}"/><circle cx="11" cy="10" r="0.7" fill="${ink}"/><path d="M9 3l1.5 1.5M4 11l1.5 1.5" stroke="${ink}" stroke-width="0.5"/>`,16);
    default:
      return P('',10);
  }
}
/* a small square swatch filled with the material's hatch (unique id per call) */
let _swId=0;
function fpHatchSwatch(type,bg){
  const id='sw'+(++_swId);
  return `<svg viewBox="0 0 22 22" width="22" height="22"><defs>${fpHatchPattern(type,id,bg)}</defs><rect x="0.5" y="0.5" width="21" height="21" fill="url(#${id})" stroke="var(--stroke)"/></svg>`;
}
let flooringMenuOpen=false;
/* per-room placed flooring items: { id, type, x, y, w, h } in plan units (ft-ish on the SVG) */
let FLOOR_ITEMS = {};   // keyed by room name
let _fiId = 1;
let fpSelId = null;   // currently selected flooring item id
let fpView = '2d';    // canvas view: '2d' | '3d'
function setFpView(v){ fpView=v; if(typeof renderWorkHdr === 'function') renderWorkHdr(); renderWork(); }
function floorItems(room){ return FLOOR_ITEMS[room] || (FLOOR_ITEMS[room]=[]); }

/* DEMO SEED: pre-assign flooring to several rooms so the scope-level
   rollups render populated rather than all em-dashes on first load.
   Sizes are in feet and sit inside each room's footprint. Remove this
   (and its call in __kwgBoot) when real flooring data is wired up. */
function seedFlooring(){
  // Several rooms carry MORE THAN ONE material — a real scope often
  // splits a room (tile at an entry, hardwood through the rest), and the
  // UI needs to show that rather than assuming one floor per room.
  const plan = {
    // 3 materials — main field plus a tiled wet zone and a laminate pantry
    'Kitchen':     [['Tile',       8,  6], ['Hardwood', 10,  6], ['Laminate', 4, 3]],
    // 2 materials — hardwood field with a stone hearth area
    'Living Room': [['Hardwood',  14, 11], ['Stone',     5,  4]],
    'Primary Bed': [['Carpet',    12, 11]],
    // 2 materials — carpet with a vinyl closet
    'Bedroom 2':   [['Carpet',    10,  8], ['Vinyl',     4,  3]],
    // 2 materials — tile field with a stone shower pan
    'Primary Bath':[['Tile',       6,  5], ['Stone',     3,  3]],
    // Bathroom is the unmeasured room, so it carries no flooring either.
    // Garage is exterior — a concrete slab rather than a finish material.
    'Garage':      [['Concrete',  18, 18]],
  };
  Object.keys(plan).forEach(room => {
    const items = floorItems(room);
    if (items.length) return;                  // never double-seed
    plan[room].forEach(([type, w, h]) => {
      items.push({ id:_fiId++, cat:'floor', type, x:1, y:1, w, h, rot:0 });
    });
  });
}
function itemArea(it){ return Math.round(it.w * it.h); }          // sqft (plan units chosen ≈ ft)
/* The source file seeded this from its own boot; ours runs it here so
   the rollups and the per-room breakdowns have something to show. */
if(typeof seedFlooring === 'function') seedFlooring();
function itemsByCat(room,cat){ return floorItems(room).filter(it=>(it.cat||'floor')===cat); }
/* flooring placed (material coverage) */
function assignedArea(room){ return itemsByCat(room,'floor').reduce((s,it)=>s+itemArea(it),0); }
/* wall footprint reduces net floorable area */
function wallFootprint(room){ return itemsByCat(room,'wall').reduce((s,it)=>s+itemArea(it),0); }
function counterFootprint(room){ return itemsByCat(room,'counter').reduce((s,it)=>s+itemArea(it),0); }
/* net floorable = gross room area − walls − counters (flooring removed under both) */
function netFloorArea(room){ const d=roomDims(room); return Math.max(0, d.w*d.l - wallFootprint(room) - counterFootprint(room)); }
function toggleFlooringMenu(e){ if(e) e.stopPropagation(); flooringMenuOpen=!flooringMenuOpen; renderWork(); }
function pickFlooring(type){
  flooringMenuOpen=false;
  const room=fpRoom(); if(!room) return;
  const items=floorItems(room); const n=items.length;
  const it={id:_fiId++, cat:'floor', type, x:5+ (n*1.5)%8, y:5+ (n*1.5)%8, w:4, h:4, rot:0};
  items.push(it); fpSelId=it.id;
  renderWork(); toast(type+' added');
}
function addWall(){
  const room=fpRoom(); if(!room) return;
  const items=floorItems(room); const n=items.length;
  // thin long rectangle — reads as a partition wall
  const it={id:_fiId++, cat:'wall', type:'Wall', x:6+(n*1.2)%6, y:6+(n*1.2)%6, w:8, h:0.5, wh:8, rot:0};
  items.push(it); fpSelId=it.id;
  renderWork(); toast('Wall added');
}
function fpRoom(){
  /* The rail is the context: a selected task names its room, a selected
     group is one, and at scope level there is no single room. */
  if(typeof selId !== 'undefined' && selId){
    const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === selId) : null;
    if(t) return t.room;
  }
  return (typeof selGroupKey !== 'undefined' && selGroupKey) ? selGroupKey : null;
}
function addCounter(){
  const room=fpRoom(); if(!room) return;
  const items=floorItems(room); const n=items.length;
  const it={id:_fiId++, cat:'counter', type:'Counter', x:5+(n*1.4)%7, y:5+(n*1.4)%7, w:6, h:2, elev:3, rot:0};
  items.push(it); fpSelId=it.id;
  renderWork(); toast('Counter added');
}
const OBJECT_TYPES = ['Cabinets','Furniture','Appliance','Bathtub','Shower','Toilet','Sink','Electronics'];
function addObject(){
  const room=fpRoom(); if(!room) return;
  const items=floorItems(room); const n=items.length;
  const it={id:_fiId++, cat:'object', type:'Furniture', name:'', x:6+(n*1.3)%7, y:6+(n*1.3)%7, w:4, h:3, wh:3, elev:0, rot:0};
  items.push(it); fpSelId=it.id;
  renderWork(); toast('Object added');
}
function objectLabel(it){ return (it.name&&it.name.trim()) ? it.name.trim() : it.type; }
function setObjName(room,id,val){ const it=floorItems(room).find(x=>x.id===id); if(it){ it.name=val; const holder=document.querySelector('.fp-room'); const d=roomDims(room); if(holder) holder.innerHTML=fpPlanSVG(d,room); } }
function setObjType(room,id,val){ const it=floorItems(room).find(x=>x.id===id); if(it){ it.type=val; objTypeMenuOpen=false; renderWork(); } }
let objTypeMenuOpen=false;
function toggleObjTypeMenu(e){ if(e) e.stopPropagation(); objTypeMenuOpen=!objTypeMenuOpen; renderWork(); }
function selectFloorItem(room,id){ fpSelId = (fpSelId===id ? null : id); renderWork(); }
function deselectFloor(){ if(fpSelId!==null){ fpSelId=null; renderWork(); } }
function removeFloorItem(room,id){
  FLOOR_ITEMS[room]=floorItems(room).filter(it=>it.id!==id);
  renderWork();
}
/* drag to move / resize placed flooring items. Converts pointer → SVG units → ft. */
let _fpDrag=null;
function fpItemDown(e, room, id, mode){
  e.preventDefault(); e.stopPropagation();
  fpSelId=id;   // selecting via the plan
  const svg=document.getElementById('fpSvg'); if(!svg) return;
  const it=floorItems(room).find(x=>x.id===id); if(!it) return;
  const sx=+svg.dataset.sx, sy=+svg.dataset.sy;
  _fpDrag={room, id, mode, sx, sy, startX:e.clientX, startY:e.clientY, ox:it.x, oy:it.y, ow:it.w, oh:it.h, svg};
  window.addEventListener('mousemove', fpItemMove);
  window.addEventListener('mouseup', fpItemUp);
  renderWork();   // reflect selection immediately
}
function _fpUnitsPerPixel(svg){
  // how many SVG user-units per screen pixel (uniform, since preserveAspectRatio=meet)
  const ctm=svg.getScreenCTM();
  return ctm ? 1/ctm.a : 1;
}
function fpItemMove(e){
  if(!_fpDrag) return;
  const {room,id,mode,sx,sy,startX,startY,ox,oy,ow,oh,svg}=_fpDrag;
  const upp=_fpUnitsPerPixel(svg);
  const dUnitsX=(e.clientX-startX)*upp, dUnitsY=(e.clientY-startY)*upp;
  const dFtX=dUnitsX/sx, dFtY=dUnitsY/sy;
  const it=floorItems(room).find(x=>x.id===id); if(!it) return;
  if(mode==='move'){ it.x=Math.max(0, ox+dFtX); it.y=Math.max(0, oy+dFtY); }
  else if(mode==='resize-e'){ it.w=Math.max(1, ow+dFtX); }
  else if(mode==='resize-w'){ const nw=Math.max(1, ow-dFtX); it.x=ox+(ow-nw); it.w=nw; }
  else if(mode==='resize-s'){ it.h=Math.max(1, oh+dFtY); }
  else if(mode==='resize-n'){ const nh=Math.max(1, oh-dFtY); it.y=oy+(oh-nh); it.h=nh; }
  else { it.w=Math.max(1, ow+dFtX); it.h=Math.max(1, oh+dFtY); }  // legacy corner
  renderFloorLive(room);
}
function fpItemUp(){
  window.removeEventListener('mousemove', fpItemMove);
  window.removeEventListener('mouseup', fpItemUp);
  _fpDrag=null;
  renderWork(); // final clean re-render
}
/* lightweight live update during drag — re-render just the plan + flooring list */
function renderFloorLive(room){
  const holder=document.querySelector('.fp-room');
  const d=roomDims(room);
  if(holder) holder.innerHTML=fpPlanSVG(d, room);
  const list=document.getElementById('fpFloorList');
  if(list) list.innerHTML=floorListRows(room, netFloorArea(room));
  const flist=document.getElementById('fpFeatureList');
  if(flist) flist.innerHTML=featureListRows(room);
}
/* the flooring list: one row per placed item + an Unspecified remainder row.
   Selected item's row highlights and expands to X / Y / Width / Length / Rotation. */
function floorListRows(room, floorArea){
  const items=itemsByCat(room,'floor');
  let rows=items.map(it=>floorItemRow(room,it)).join('');
  const remaining=Math.max(0, floorArea - assignedArea(room));
  rows+=`<div class="fp-floor-item">
    <div class="fp-floor-item-hd">
      <span class="fp-floor-swatch fp-floor-swatch-empty">
        <svg viewBox="0 0 22 22" width="22" height="22"><rect x="1" y="1" width="20" height="20" fill="none" stroke="var(--stroke)" stroke-width="1" stroke-dasharray="2.5 2.5"/></svg>
      </span>
      <span class="fp-floor-name fp-floor-unset">Unspecified</span>
      <span class="fp-floor-area" id="fpRemain">${remaining} sqft</span>
    </div>
  </div>`;
  return rows;
}
/* Features list — walls (and later counters/objects) */
function featureListRows(room){
  const items=floorItems(room).filter(it=>{const c=it.cat||'floor';return c==='wall'||c==='object'||c==='counter';});
  if(!items.length) return '';
  return items.map(it=>floorItemRow(room,it)).join('');
}
/* one item row (works for flooring or feature) with selected-state expanded fields */
function floorItemRow(room,it){
  const sel=it.id===fpSelId;
  const cat=it.cat||'floor';
  const isWall=cat==='wall';
  const isObject=cat==='object';
  const isCounter=cat==='counter';
  const swatch = isWall
    ? `<span class="fp-floor-swatch fp-wall-swatch"></span>`
    : isObject
      ? `<span class="fp-floor-swatch fp-obj-swatch"></span>`
      : isCounter
        ? `<span class="fp-floor-swatch fp-counter-swatch"></span>`
        : `<span class="fp-floor-swatch">${fpHatchSwatch(it.type)}</span>`;
  const rowName = isObject ? objectLabel(it) : it.type;
  let fields='';
  if(sel){
    if(isObject){
      fields=`<div class="fp-item-fields fp-item-fields-obj">
        <label class="fp-if fp-if-wide">
          <span class="fp-if-label">Name</span>
          <span class="fp-if-box"><input class="fp-if-input fp-if-text" type="text" value="${(it.name||'').replace(/"/g,'&quot;')}" placeholder="Optional" oninput="setObjName('${room}',${it.id},this.value)"/></span>
        </label>
        <label class="fp-if fp-if-wide">
          <span class="fp-if-label">Type</span>
          <div class="fp-typedd">
            <button class="fp-if-box fp-type-btn" onclick="toggleObjTypeMenu(event)">
              <span class="fp-type-val">${it.type}</span>${fpSelCaret()}
            </button>
            <div class="fp-type-menu${objTypeMenuOpen?' open':''}">
              ${OBJECT_TYPES.map(t=>`<button class="fp-type-opt${it.type===t?' active':''}" onclick="setObjType('${room}',${it.id},'${t}')">${t}</button>`).join('')}
            </div>
          </div>
        </label>
        ${fpItemField(room,it.id,'x','X',it.x,'ft')}
        ${fpItemField(room,it.id,'y','Y',it.y,'ft')}
        ${fpItemField(room,it.id,'rot','Rotation',it.rot||0,'°')}
        ${fpItemField(room,it.id,'elev','Elev.',it.elev||0,'ft')}
        ${fpItemField(room,it.id,'w','Width',it.w,'ft')}
        ${fpItemField(room,it.id,'h','Length',it.h,'ft')}
        ${fpItemField(room,it.id,'wh','Height',it.wh||3,'ft')}
      </div>`;
    } else if(isCounter){
      fields=`<div class="fp-item-fields">
        ${fpItemField(room,it.id,'x','X',it.x,'ft')}
        ${fpItemField(room,it.id,'y','Y',it.y,'ft')}
        ${fpItemField(room,it.id,'rot','Rotation',it.rot||0,'°')}
        ${fpItemField(room,it.id,'w','Width',it.w,'ft')}
        ${fpItemField(room,it.id,'h','Height',it.h,'ft')}
        ${fpItemField(room,it.id,'elev','Elev.',it.elev||0,'ft')}
      </div>`;
    } else {
      fields=`<div class="fp-item-fields">
        ${fpItemField(room,it.id,'x','X',it.x,'ft')}
        ${fpItemField(room,it.id,'y','Y',it.y,'ft')}
        ${fpItemField(room,it.id,'rot','Rotation',it.rot||0,'°')}
        ${fpItemField(room,it.id,'w','Width',it.w,'ft')}
        ${fpItemField(room,it.id,'h','Length',it.h,'ft')}
        ${isWall?fpItemField(room,it.id,'wh','Height',it.wh||8,'ft'):''}
      </div>`;
    }
  }
  return `<div class="fp-floor-item${sel?' selected':''}">
    <div class="fp-floor-item-hd" onclick="selectFloorItem('${room}',${it.id})">
      ${swatch}
      <span class="fp-floor-name">${rowName}</span>
      <span class="fp-floor-area" data-area-for="${it.id}">${itemArea(it)} sqft</span>
      <button class="fp-floor-del" onclick="event.stopPropagation();removeFloorItem('${room}',${it.id})" title="Remove" aria-label="Remove">${fpClose()}</button>
    </div>
    ${fields}
  </div>`;
}
/* one editable numeric field for a placed item (updates live) */
function fpItemField(room,id,prop,label,val,unit){
  return `<label class="fp-if">
    <span class="fp-if-label">${label}</span>
    <span class="fp-if-box"><input class="fp-if-input" type="number" value="${Math.round(val)}" onchange="setFloorProp('${room}',${id},'${prop}',this.value)" oninput="setFloorProp('${room}',${id},'${prop}',this.value)"/><span class="fp-if-unit">${unit}</span></span>
  </label>`;
}
function setFloorProp(room,id,prop,value){
  const it=floorItems(room).find(x=>x.id===id); if(!it) return;
  let v=parseFloat(value); if(isNaN(v)) return;
  if(prop==='w'||prop==='h'||prop==='wh') v=Math.max(1,v);
  else if(prop==='x'||prop==='y'||prop==='elev') v=Math.max(0,v);
  else if(prop==='rot') v=((v%360)+360)%360;
  it[prop]=v;
  // live plan update
  const holder=document.querySelector('.fp-room'); const d=roomDims(room);
  if(holder) holder.innerHTML=fpPlanSVG(d, room);
  // live area figures (this item's sqft + the Unspecified remainder), without re-rendering inputs
  const areaSpan=document.querySelector(`[data-area-for="${id}"]`);
  if(areaSpan) areaSpan.textContent=itemArea(it)+' sqft';
  const remain=document.getElementById('fpRemain');
  if(remain) remain.textContent=Math.max(0, netFloorArea(room) - assignedArea(room))+' sqft';
  // if a wall changed, the net Floor Area stat also moves — refresh the stat value
  const statVal=document.querySelector('.fp-stats-3 .fp-stat .fp-stat-val');
  if(statVal){ statVal.childNodes[0].nodeValue=netFloorArea(room); }
}
document.addEventListener('click',e=>{ if(flooringMenuOpen && !e.target.closest('.fp-flooring-dd')){ flooringMenuOpen=false; const m=document.querySelector('.fp-flooring-menu'); if(m) m.classList.remove('open'); } });
document.addEventListener('click',e=>{ if(objTypeMenuOpen && !e.target.closest('.fp-typedd')){ objTypeMenuOpen=false; const m=document.querySelector('.fp-type-menu'); if(m) m.classList.remove('open'); } });

function floorplanContent(ctx){
  const d=roomDims(ctx.room);
  const floorArea=d.w*d.l;
  const perimeter=2*(d.w+d.l);
  const wallArea=perimeter*d.h;
  const open = fpPanelOpen;
  // canvas: room rectangle centered, dimension lines + corner ticks
  const canvas=`<div class="fp-canvas" onmousedown="deselectFloor()">
    <div class="fp-room">
      ${fpView==='2d' ? fpPlanSVG(d, ctx.room) : `<div class="fp-3d-ph"><span class="fp-3d-ph-title">3D View</span><span class="fp-3d-ph-sub">3D room view — coming soon</span></div>`}
    </div>
  </div>`;
  // toolbox panel (right)
  const panel=`<aside class="fp-panel${open?'':' collapsed'}"${
    open ? ` style="width:${FP_PANEL_W}px"` : ''}>
    <div class="fp-panel-inner">
      <div class="fp-panel-hd">
        <span class="fp-panel-title">Measurements</span>
        <button class="fp-close" onclick="toggleFpPanel()" title="Close panel" aria-label="Close panel">${fpClose()}</button>
      </div>
      <div class="fp-stats fp-stats-3">
        ${fpStat('Floor Area', netFloorArea(ctx.room), 'sqft')}
        ${fpStat('Perimeter', perimeter, 'ft')}
        ${fpStat('Wall Area', wallArea, 'sqft')}
      </div>
      <div class="fp-rule"></div>
      <div class="fp-flooring-hd">Room Dimensions</div>
      ${fpDim('Width', d.w, 'ft')}
      ${fpDim('Length', d.l, 'ft')}
      ${fpDim('Ceiling', d.h, 'ft')}
      <div class="fp-rule"></div>
      <div class="fp-flooring-hd">Flooring</div>
      <div class="fp-floor-controls">
        <div class="fp-flooring-dd">
          <button class="fp-add" onclick="toggleFlooringMenu(event)">${plusSVG()} Flooring ${fpCaretSm()}</button>
          <div class="fp-flooring-menu${flooringMenuOpen?' open':''}">
            ${FLOORING_TYPES.map(t=>`<button class="fp-floor-opt" onclick="pickFlooring('${t}')">
              <span class="fp-floor-swatch">${fpHatchSwatch(t)}</span>
              <span class="fp-floor-opt-name">${t}</span>
            </button>`).join('')}
          </div>
        </div>
        <label class="fp-check"><span class="fp-check-box checked">${fpCheck()}</span> Show Regions</label>
      </div>
      <div id="fpFloorList">${floorListRows(ctx.room, netFloorArea(ctx.room))}</div>
      <div class="fp-rule"></div>
      <div class="fp-flooring-hd">Features</div>
      <div class="fp-addgrid fp-addgrid-3">
        <button class="fp-add" onclick="addCounter()">${plusSVG()} Counter</button><button class="fp-add" onclick="addWall()">${plusSVG()} Wall</button><button class="fp-add" onclick="addObject()">${plusSVG()} Object</button>
      </div>
      <div id="fpFeatureList">${featureListRows(ctx.room)}</div>
    </div>
  </aside>`;
  return `<div class="fp-wrap${open?'':' panel-collapsed'}">
    ${canvas}
    <div class="fp-handle" role="button" tabindex="0" aria-expanded="${open}"
      aria-label="${open ? 'Resize measurements panel' : 'Show measurements panel'}"
      title="${open ? 'Drag to resize · click to hide' : 'Show measurements'}"
      onmousedown="fpHandleDown(event)" onkeydown="fpHandleKey(event)"
      ><span class="grip">${open ? fpChevRight() : fpChevLeft()}</span></div>
    ${panel}
  </div>`;
}
function fpClose(){ return `<svg viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`; }
function fpPanelIcon(){ return `<svg viewBox="0 0 16 16" fill="none"><rect x="1.5" y="2.5" width="13" height="11" stroke="currentColor" stroke-width="1.3"/><line x1="10" y1="2.5" x2="10" y2="13.5" stroke="currentColor" stroke-width="1.3"/></svg>`; }
function fpChevRight(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M4.5 2.5l3.5 3.5-3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function fpChevLeft(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M7.5 2.5L4 6l3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function fpCheck(){ return `<svg viewBox="0 0 14 14" fill="none"><path d="M2.5 7.5l3 3 6-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
let fpPanelOpen = false;
function toggleFpPanel(){ fpPanelOpen=!fpPanelOpen; if(typeof renderWorkHdr === 'function') renderWorkHdr(); renderWork(); }
/* The measurements panel gets the rail's behaviour: drag the divider to
   resize, click it to open or close. Bounded at both ends — 340px is as
   wide as it has ever been and there is nothing in it that wants more
   room, and below 280 the three-up stats and the three-up button grid
   start breaking onto second lines. */
const FP_W_MIN = 280, FP_W_MAX = 340;
let FP_PANEL_W = FP_W_MAX;
function fpHandleDown(e){
  e.preventDefault();
  const wrap = e.currentTarget.closest('.fp-wrap');
  const panel = wrap && wrap.querySelector('.fp-panel');
  const startX = e.clientX;
  const startW = (fpPanelOpen && panel) ? panel.getBoundingClientRect().width : 0;
  let moved = 0;
  const move = ev => {
    moved = Math.max(moved, Math.abs(ev.clientX - startX));
    if(!fpPanelOpen || !panel) return;
    const w = Math.min(FP_W_MAX, Math.max(FP_W_MIN, startW - (ev.clientX - startX)));
    FP_PANEL_W = w;
    panel.style.width = w + 'px';
  };
  const up = () => {
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
    document.body.classList.remove('col-resizing');
    /* Under a few pixels of travel it was a click, not a drag. */
    if(moved < 4) toggleFpPanel();
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
  document.body.classList.add('col-resizing');
}
function fpHandleKey(e){
  if(e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'){ e.preventDefault(); toggleFpPanel(); }
}


let MEAS_VIEW = 'rooms';          // 'rooms' | 'plan'
function setMeasView(v){
  MEAS_VIEW = (v === 'plan') ? 'plan' : 'rooms';
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
  if(typeof renderWork === 'function') renderWork();
}
function renderMeasurements(){
  const body = document.getElementById('workBody');
  if(!body) return;
  const room = (typeof fpRoom === 'function') ? fpRoom() : null;
  /* Floor plan needs a room. At scope level there isn't one, so the
     view says so rather than picking a room on the reader's behalf. */
  if(MEAS_VIEW === 'plan'){
    body.innerHTML = room
      ? `<div class="meas-host is-plan">${floorplanContent({level:'group', room})}</div>`
      : `<div class="meas-host"><div class="fps-center">
           <div class="fps-c-title">Floor plans are drawn per room</div>
           <p class="fps-c-sub">Pick a group or a task on the left to open its plan, or switch to Rooms for the index.</p>
         </div></div>`;
    return;
  }
  body.innerHTML = `<div class="meas-host"><div class="fps-wrap">${fpsRoomIndex()}</div></div>`;
}
function renderPano(){
  const host = document.getElementById('workBody');
  if(!host) return;
  /* No title. The tab bar above says MEDIA and the navigation band says
     where in the scope you are — a heading under both of them named the
     pane a third time. The pane is pictures; it opens on them. */
  host.innerHTML = `<div class="media">
    <div class="media-body${MEDIA_VIEW === 'gallery' ? ' is-gallery' : ''}" id="mediaBody"></div>
  </div>`;
  const slot = document.getElementById('mediaBody');
  if(MEDIA_VIEW === 'timeline'){
    /* The timeline writes to #workBody like every other renderer, so the
       slot wears the id for the length of its own render — the same
       trick the split panes use. */
    const prev = host.id, slotId = slot.id;   // put both names back after
    host.removeAttribute('id');
    slot.id = 'workBody';
    try { _renderMediaTimeline(); }
    finally { slot.id = slotId; host.id = prev; }
    return;
  }
  _pmSyncFromRail();
  renderPhotoManager(slot);
}
/* Gallery scope follows the rail, which is how every other panel in the
   app already works: whatever is selected on the left is what the right
   shows. The crumbs inside the gallery stay as a second way in for when
   the rail is folded away in a split. */
/* A gallery scope set deliberately, rather than inherited from the rail.
   The photo counts point the media pane at a task or a group WITHOUT
   moving the editor: following the rail is the right default, but it made
   "show me this task's photos" and "take me to this task" the same action,
   so counting a row's pictures navigated away from the table you were
   counting them in. The pin releases the moment the user selects anything
   themselves — then the gallery goes back to following. */
let PM_PIN = null;
function pmPin(ctx){ PM_PIN = ctx || null; }
function pmUnpin(){ PM_PIN = null; }
function _pmSyncFromRail(){
  if(PM_PIN){ _pmSetCtx(PM_PIN); return; }
  if(typeof selId !== 'undefined' && selId){
    const t = TASKS.find(x => x.id === selId);
    if(t){ _pmSetCtx({scope:'task', taskId: t.id}); return; }
  }
  if(typeof selGroupKey !== 'undefined' && selGroupKey){
    _pmSetCtx({scope:'group', room: selGroupKey}); return;
  }
  _pmSetCtx({scope:'scope'});
}
function _pmSetCtx(next){
  const same = pmCtx && pmCtx.scope === next.scope
    && pmCtx.taskId === next.taskId && pmCtx.room === next.room;
  if(same) return;
  pmCtx = next;
  pmSel = new Set();
  pmPhoto = null;
  pmMenuOpen = false;
  pmDeleteConfirm = false;
}
