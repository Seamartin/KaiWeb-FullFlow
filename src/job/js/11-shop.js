/* ── tasks that still need a product selection ── */
function needsProduct(t){
  // A product belongs to an option, so a task with nothing added isn't
  // waiting on a product yet — the next move there is adding an option.
  // Outside draft optionIsAdded is always true, so this can't suppress
  // the tag anywhere the user has no control to act on it.
  const _opts = Array.isArray(t.options) ? t.options : [];
  if(_opts.length && typeof optionIsAdded === 'function' && !_opts.some(optionIsAdded)) return false;
  if(!t.product) return true;
  return /not selected|pending|tbd|design pending/i.test(t.product);
}
function tasksNeedingProduct(){ return TASKS.filter(needsProduct); }

/* ── PRODUCT CATALOG : per task category, three tiers ── */
function productPool(t){
  // Generic pool sized to the task; in production this is a real catalog query.
  // Tier order: team (template/manager picks) → similar (matches description+budget) → other.
  const base=(t.name||'').toLowerCase();
  const cat=
    /cabinet/.test(base)?'cabinet':
    /counter|quartz/.test(base)?'counter':
    /backsplash|tile/.test(base)?'tile':
    /appliance/.test(base)?'appliance':
    /floor|lvp|carpet|hardwood/.test(base)?'floor':
    /paint/.test(base)?'paint':
    /vanity/.test(base)?'vanity':
    /shower/.test(base)?'shower':
    /toilet/.test(base)?'toilet':
    /\bopener\b/.test(base)?'mech':
    /closet/.test(base)?'storage':
    'generic';
  const POOLS={
    cabinet:[
      {tier:'team',brand:'Diamond NOW',name:'Arcadia White Shaker Stock Cabinet',sku:'1003-432-100',unit:'LF',price:344,stock:'in',tags:['Template pick','Approved finish']},
      {tier:'team',brand:'KraftMaid',name:'Putnam Maple Dove White',sku:'KM-23-PTNDOV',unit:'LF',price:389,stock:'in',tags:['Manager pick']},
      {tier:'similar',brand:'Hampton Bay',name:'Designer Series Melvern White',sku:'1005-201-110',unit:'LF',price:298,stock:'in',tags:['Under budget']},
      {tier:'similar',brand:'Project Source',name:'White Shaker Stock Cabinet 30x12',sku:'PS-WHTSH-3012',unit:'LF',price:262,stock:'low',tags:['Under budget']},
      {tier:'other',brand:'Lifeart',name:'Anchester Shaker White',sku:'LA-AS-SHW',unit:'LF',price:412,stock:'in'},
      {tier:'other',brand:'JK Cabinetry',name:'Mocha Shaker Maple',sku:'JK-MS-MAP',unit:'LF',price:455,stock:'in'},
    ],
    counter:[
      {tier:'team',brand:'Hardwood Reflections',name:'5 ft. Saman Butcher Block with Live Edge & Blue Epoxy River',sku:'1530RIVBLSAM-60',unit:'ea',price:480,listPrice:564,stock:'in',tags:['Recommended','Designer pick'],coveragePerUnit:5,
        image:'butcher_hero.png',
        photos:[
          'butcher_hero.png',
          'butcher_1.jpg',
          'butcher_2.jpg',
          'butcher_3.jpg',
          'butcher_4.jpg',
        ],
        source:'Home Depot',
        sourceUrl:'https://www.homedepot.com/p/HARDWOOD-REFLECTIONS-5-ft-L-x-30-in-D-UV-Finished-Saman-Solid-Wood-Butcher-Block-Desktop-Countertop-with-Live-Edge-and-Blue-Epoxy-River-1530RIVBLSAM-60/313896119',
        about:'Produce a rich accent to your home with this Hardwood Reflections butcher block countertop in UV-finished saman with a live edge and a signature blue epoxy river running through the center. 100% solid saman wood, factory-finished and ready to install as a kitchen countertop, island top, or desktop.',
        highlights:['60 in. L × 30 in. D × 1.5 in. T actual dimensions','100% solid saman hardwood','UV-cured factory finish, no sealing needed on install','Live-edge sides with a hand-poured blue epoxy river','Ships direct — free returns in-store within 90 days'],
        includes:'One 60 in. × 30 in. finished butcher block slab. Install hardware and adhesive sold separately.',
        specs:{'Actual size':'60 × 30 × 1.5 in.','Material':'Saman solid wood','Finish':'UV cured, factory','Edge':'Live edge with blue epoxy river','Model #':'1530RIVBLSAM-60','Internet #':'313896119','Warranty':'Manufacturer 1-year limited'},
      },
      {tier:'team',brand:'MSI',name:'Calacatta Laza Quartz Slab (Polished)',sku:'CALAZA-PRE',unit:'SF',price:74,stock:'in',tags:['Template pick']},
      {tier:'team',brand:'Silestone',name:'Eternal Calacatta Gold',sku:'SI-CALG-PRE',unit:'SF',price:82,stock:'in',tags:['Designer pick']},
      {tier:'similar',brand:'Q Premium',name:'Aurora Quartz',sku:'QP-AUR',unit:'SF',price:68,stock:'in',tags:['Under budget']},
      {tier:'similar',brand:'Stonemark',name:'Frost N Quartz',sku:'SM-FRN',unit:'SF',price:71,stock:'in'},
      {tier:'other',brand:'Caesarstone',name:'Pure White 1141',sku:'CAS-1141',unit:'SF',price:96,stock:'in'},
      {tier:'other',brand:'LG Viatera',name:'Minuet Quartz',sku:'LG-MIN',unit:'SF',price:79,stock:'in'},
    ],
    tile:[
      {tier:'team',brand:'Daltile',name:'Rittenhouse Arctic White 3x6 Matte',sku:'1000-114-029',unit:'SF',price:26,stock:'in',tags:['Template pick']},
      {tier:'team',brand:'MSI',name:'Highland Park Whisper White 3x6',sku:'MS-HPW-WW36',unit:'SF',price:28,stock:'in'},
      {tier:'similar',brand:'Bedrosians',name:'Cloe Glossy White 3x6',sku:'BD-CLOE-W',unit:'SF',price:22,stock:'in',tags:['Under budget']},
      {tier:'similar',brand:'Floor & Decor',name:'White Glossy Subway 3x6',sku:'FD-WGS-36',unit:'SF',price:18,stock:'in',tags:['Under budget']},
      {tier:'other',brand:'American Olean',name:'Bright White 3x6 Glossy',sku:'AO-BW36',unit:'SF',price:24,stock:'in'},
      {tier:'other',brand:'Cancos',name:'Manhattan Bevel White 3x6',sku:'CN-MAN-36',unit:'SF',price:32,stock:'in'},
    ],
    appliance:[
      {tier:'team',brand:'GE Profile',name:'4-Piece Stainless Suite (Range, OTR, DW, Fridge)',sku:'PROFSUITE-SS',unit:'suite',price:3950,stock:'in',tags:['Template pick','Bundle']},
      {tier:'team',brand:'Whirlpool',name:'4-Piece Stainless Suite',sku:'WHP-4SS',unit:'suite',price:3620,stock:'in'},
      {tier:'similar',brand:'Frigidaire',name:'Gallery 4-Piece Stainless Suite',sku:'FG-GALSS',unit:'suite',price:3210,stock:'in',tags:['Under budget']},
      {tier:'similar',brand:'Samsung',name:'Smart Stainless 4-Piece Suite',sku:'SAM-4SS',unit:'suite',price:4180,stock:'low'},
      {tier:'other',brand:'KitchenAid',name:'Pro Stainless 4-Piece Suite',sku:'KA-PR4-SS',unit:'suite',price:5340,stock:'in'},
    ],
    floor:[
      {tier:'team',brand:'Shaw',name:'Paragon Mix Plus LVP, Aluminum 9x59',sku:'SH-PAR-AL',unit:'SF',price:8.60,stock:'in',tags:['Template pick']},
      {tier:'team',brand:'Mohawk',name:'SmartStrand Silk Berber, Cape May',sku:'MH-SS-CM',unit:'SY',price:42,stock:'in'},
      {tier:'similar',brand:'LifeProof',name:'Sterling Oak LVP 7.1in',sku:'LP-STO-71',unit:'SF',price:6.20,stock:'in',tags:['Under budget']},
      {tier:'similar',brand:'CoreLuxe',name:'Calais Oak Engineered LVP',sku:'CL-CAL-LVP',unit:'SF',price:5.80,stock:'low',tags:['Under budget']},
      {tier:'other',brand:'Pergo',name:'Outlast+ Vintage Pewter Oak',sku:'PRG-VPO',unit:'SF',price:9.40,stock:'in'},
    ],
    paint:[
      {tier:'team',brand:'Sherwin-Williams',name:'Agreeable Gray 7029 Satin (Gallon)',sku:'SW-7029-SAT',unit:'gal',price:78,stock:'in',tags:['Template color']},
      {tier:'team',brand:'Sherwin-Williams',name:'Pure White 7005 Satin (Gallon)',sku:'SW-7005-SAT',unit:'gal',price:78,stock:'in',tags:['Template color']},
      {tier:'similar',brand:'Behr',name:'Marquee Ultra Pure White Satin',sku:'BH-MQ-UPW',unit:'gal',price:62,stock:'in',tags:['Under budget']},
      {tier:'similar',brand:'Benjamin Moore',name:'Aura Decorators White Satin',sku:'BM-AURA-DW',unit:'gal',price:84,stock:'in'},
      {tier:'other',brand:'Glidden',name:'Diamond Pure White Satin',sku:'GL-DP-WS',unit:'gal',price:48,stock:'in'},
    ],
    vanity:[
      {tier:'team',brand:'Home Decorators',name:'Sonoma 48" Double Vanity Pebble Grey',sku:'HD-SON48-PG',unit:'ea',price:1620,stock:'in',tags:['Designer pick']},
      {tier:'team',brand:'James Martin',name:'Brookfield 48" Double Vanity Burnished Mahogany',sku:'JM-BRK48-BM',unit:'ea',price:2160,stock:'in'},
      {tier:'similar',brand:'OVE Decors',name:'Edenderry 48" Double Vanity Dove Gray',sku:'OV-ED48-DG',unit:'ea',price:1180,stock:'in',tags:['Under budget']},
      {tier:'other',brand:'Avanity',name:'Loft 48" Double Vanity Dark Walnut',sku:'AV-LOFT48-DW',unit:'ea',price:1840,stock:'in'},
    ],
    shower:[
      {tier:'team',brand:'Daltile',name:'Modern Hex Carbon Black Mosaic Floor',sku:'1002-301-200',unit:'SF',price:28,stock:'in',tags:['Designer pick']},
      {tier:'team',brand:'MSI',name:'Calacatta Gold 12x24 Polished Wall',sku:'MS-CG-1224P',unit:'SF',price:36,stock:'in',tags:['Designer pick']},
      {tier:'similar',brand:'Florida Tile',name:'Pietra Art Carrara 12x24 Honed',sku:'FT-PAC-1224H',unit:'SF',price:24,stock:'in',tags:['Under budget']},
      {tier:'other',brand:'Marazzi',name:'Travisano Bianco 12x24 Polished',sku:'MZ-TV-BL1224',unit:'SF',price:42,stock:'in'},
    ],
    toilet:[
      {tier:'team',brand:'Kohler',name:'Cimarron Comfort Height Elongated',sku:'K-3589-0',unit:'ea',price:540,stock:'in',tags:['Template pick']},
      {tier:'similar',brand:'American Standard',name:'Champion 4 Elongated',sku:'AS-CH4-EL',unit:'ea',price:368,stock:'in',tags:['Under budget']},
      {tier:'other',brand:'TOTO',name:'Drake II Elongated 1.28GPF',sku:'TT-DR2-128',unit:'ea',price:712,stock:'in'},
    ],
    mech:[
      {tier:'team',brand:'Chamberlain',name:'B970T Smart Belt Drive Opener',sku:'CH-B970T',unit:'ea',price:520,stock:'in',tags:['Template pick']},
      {tier:'similar',brand:'LiftMaster',name:'8500W Wall Mount Smart',sku:'LM-8500W',unit:'ea',price:610,stock:'in'},
      {tier:'other',brand:'Genie',name:'StealthDrive Connect Belt Drive',sku:'GN-STDC',unit:'ea',price:380,stock:'in'},
    ],
    storage:[
      {tier:'team',brand:'ClosetMaid',name:'ShelfTrack 5-8 ft Closet Kit, White',sku:'CM-ST-58W',unit:'kit',price:460,stock:'in',tags:['Template pick']},
      {tier:'similar',brand:'Rubbermaid',name:'HomeFree 4-8 ft Closet Kit',sku:'RB-HF-48',unit:'kit',price:320,stock:'in',tags:['Under budget']},
      {tier:'other',brand:'Easy Track',name:'Deluxe Starter Closet White',sku:'ET-DSC-W',unit:'kit',price:620,stock:'in'},
    ],
    generic:[
      {tier:'team',brand:'Vendor A',name:'Template-selected product',sku:'TPL-A-001',unit:t.qty?String(t.qty).replace(/[\d.\s]/g,'').trim()||'ea':'ea',price:Math.round(dollars(t.cost||0)*0.6/Math.max(1,parseFloat(t.qty)||1)),stock:'in',tags:['Template pick']},
      {tier:'similar',brand:'Vendor B',name:'Similar option',sku:'SIM-B-002',unit:'ea',price:Math.round(dollars(t.cost||0)*0.55),stock:'in',tags:['Under budget']},
      {tier:'other',brand:'Vendor C',name:'Other option',sku:'OTH-C-003',unit:'ea',price:Math.round(dollars(t.cost||0)*0.7),stock:'in'},
    ],
  };
  return POOLS[cat]||POOLS.generic;
}

/* ── Cart state : taskId → { product, qty } ── */
const cart = {};   // taskId → { product, qty }
/* legacy alias so older code paths still resolve */
const selectedProduct = new Proxy({}, { get:(_,k)=>cart[k]?cart[k].product:undefined });

function defaultQty(t, p){
  const raw = parseFloat(t.qty) || 1;
  // If the product declares coverage per unit (e.g., a 60"x30" slab covering 12.5 SF, or
  // the user's convention of 5 SF per piece), divide the task quantity by that.
  if(p && p.coveragePerUnit){
    return Math.max(1, Math.ceil(raw / p.coveragePerUnit));
  }
  return raw;
}
function selectProduct(taskId, sku, ev){
  if(ev) ev.stopPropagation();
  const t=TASKS.find(x=>x.id===taskId); if(!t) return;
  let prod=productPool(t).find(p=>p.sku===sku);
  if(!prod){
    for(const otherId in cart){
      if(cart[otherId] && cart[otherId].product.sku===sku){ prod=cart[otherId].product; break; }
    }
  }
  if(!prod) return;
  // toggle: if already selected, remove from cart
  if(cart[taskId] && cart[taskId].product.sku===sku){
    delete cart[taskId];
    t.product=null;
    toast(`${prod.brand} ${prod.name} removed from task`);
  } else {
    // Pick up pending qty + unit from the pre-add inputs — either from the
    // flyout (if it's open on this product) or from the shop-product card
    // (per-card ids so each product's own inputs are used).
    let initQty = defaultQty(t, prod);
    let initUnit = prod.unit;
    // Flyout inputs take precedence when the flyout is anchored to this task.
    if(flyState && flyState.taskId===taskId && flyState.sku===sku){
      const qEl = document.getElementById('flyPendingQty');
      const uEl = document.getElementById('flyPendingUnit');
      if(qEl && qEl.value) initQty = Math.max(0.1, parseFloat(qEl.value)||initQty);
      if(uEl && uEl.value) initUnit = uEl.value.trim() || initUnit;
    } else {
      // Fall back to the per-card pending inputs.
      const cardQ = document.getElementById(`shopPendingQty_${taskId}_${sku}`);
      const cardU = document.getElementById(`shopPendingUnit_${taskId}_${sku}`);
      if(cardQ && cardQ.value) initQty = Math.max(0.1, parseFloat(cardQ.value)||initQty);
      if(cardU && cardU.value) initUnit = cardU.value.trim() || initUnit;
    }
    cart[taskId]={product:prod, qty:initQty, unit:initUnit};
    t.product=prod.brand+' '+prod.name;
    t.flags=(t.flags||[]).filter(f=>f!=='missing');
    toast(`${prod.brand} ${prod.name} added to task`);
  }
  if(flyState && flyState.taskId===taskId) flyState.sku=sku;
  renderAll();
  if(flyState) renderFly();
  if(cartOpen) renderCart();
}

function setCartQty(taskId, qty){
  if(!cart[taskId]) return;
  qty=Math.max(0.1, parseFloat(qty)||1);
  cart[taskId].qty=qty;
  renderShop();
  if(flyState) renderFly();
  if(cartOpen) renderCart();
}
function setCartUnit(taskId, unit){
  if(!cart[taskId]) return;
  cart[taskId].unit = (unit||'').trim() || cart[taskId].product.unit;
  renderShop();
  if(flyState) renderFly();
  if(cartOpen) renderCart();
}
/* Resolve the effective unit for a cart line : overridden value or the product default */
function cartUnit(taskId){
  const c = cart[taskId];
  if(!c) return '';
  return c.unit || c.product.unit;
}
const UNIT_SUGGESTIONS = ['each','ea','LF','SF','SY','gal','qt','kit','suite','set','box','pack','pallet','hour','day','bag','roll','sheet'];

/* Abbreviations spelled out for the drawer. "LF" is obvious to anyone who
   works in it and opaque to everyone else, and the drawer is where a price
   is being read carefully rather than scanned. Unknown units pass through
   as they are rather than being guessed at. */
const UNIT_NAMES = {
  lf:'linear foot', sf:'square foot', sy:'square yard', ea:'each', each:'each',
  gal:'gallon', qt:'quart', kit:'kit', suite:'suite', set:'set', box:'box',
  pack:'pack', pallet:'pallet', hour:'hour', day:'day', bag:'bag',
  roll:'roll', sheet:'sheet', cy:'cubic yard', lb:'pound', ton:'ton',
};
function unitFullName(u){
  const k = String(u || '').trim().toLowerCase();
  return UNIT_NAMES[k] || u || '';
}

/* Adjust the pre-add qty input in the flyaway footer */
function adjPending(delta){
  const el = document.getElementById('flyPendingQty');
  if(!el) return;
  const v = Math.max(0.1, (parseFloat(el.value)||1) + delta);
  el.value = v;
}
/* Adjust a per-card pending qty input in the shop grid (each product card has
   its own pre-add inputs so the user can review qty/unit before Add to task). */
function bumpPendingQty(inputId, delta){
  const el = document.getElementById(inputId);
  if(!el) return;
  const v = Math.max(0.1, (parseFloat(el.value)||1) + delta);
  el.value = v;
}
function bumpCartQty(taskId, delta){
  if(!cart[taskId]) return;
  setCartQty(taskId, (cart[taskId].qty||1)+delta);
}
function removeFromCart(taskId){
  if(!cart[taskId]) return;
  const t=TASKS.find(x=>x.id===taskId);
  delete cart[taskId];
  if(t) t.product=null;
  toast('Removed from task');
  renderAll();
  if(cartOpen) renderCart();
  if(flyState) renderFly();
}

/* ── Over budget detection : line total vs task budget ── */
function lineTotalForTask(taskId){
  const c=cart[taskId]; if(!c) return 0;
  return c.product.price * (c.qty||defaultQty(TASKS.find(x=>x.id===taskId)));
}
function isOverBudget(t, product, qty){
  const budget=dollars(t.cost||0);
  if(!budget) return false;
  const lineQty=qty!=null?qty:(cart[t.id]?cart[t.id].qty:defaultQty(t, product));
  return (product.price * lineQty) > budget;
}

/* ── category mapping (so we can find "same kind of task") ── */
function categoryOf(t){
  const base=(t.name||'').toLowerCase();
  if(/cabinet/.test(base)) return 'cabinet';
  if(/counter|quartz/.test(base)) return 'counter';
  if(/backsplash|tile/.test(base) && !/floor/.test(base)) return 'tile';
  if(/appliance/.test(base)) return 'appliance';
  if(/floor|lvp|carpet|hardwood/.test(base)) return 'floor';
  if(/paint/.test(base)) return 'paint';
  if(/vanity/.test(base)) return 'vanity';
  if(/shower/.test(base)) return 'shower';
  if(/toilet/.test(base)) return 'toilet';
  if(/\bopener\b/.test(base)) return 'mech';
  if(/closet/.test(base)) return 'storage';
  return 'generic';
}
/* products selected for sibling tasks in the same category */
/* ── Kai prefill: auto-select the team-recommended product for each task that needs one ── */
function kaiPrefillAll(){
  const need = tasksNeedingProduct();
  if(!need.length) return;
  if(!confirm(`Let Kai prefill ${need.length} ${need.length===1?'task':'tasks'} with the team-recommended product? You can still change any selection afterwards.`)) return;
  let count = 0;
  need.forEach(t=>{
    const pool = productPool(t);
    // Prefer team-recommended tier, fall back to similar, then any
    const pick = pool.find(p=>p.tier==='team') || pool.find(p=>p.tier==='similar') || pool[0];
    if(!pick) return;
    cart[t.id] = { product: pick, qty: defaultQty(t, pick) };
    t.product = pick.brand + ' ' + pick.name;
    t.flags = (t.flags||[]).filter(f=>f!=='missing');
    count++;
  });
  toast(`Kai prefilled ${count} ${count===1?'task':'tasks'} with recommended products`);
  renderAll();
}

// Flatten the sidebar's grouped task order into a single list — exact
// order the sidebar renders in, so Prev / Next in the Editor tab and
// the sidebar always agree.
function shopNavOrderedTasks(){
  const groups = groupTasks(visibleTasks());
  const out = [];
  groups.forEach(g => g.items.forEach(t => out.push(t)));
  return out;
}
/* ── Editor tab Prev / Next: walk the sidebar in order ─────────────── */
function shopNav(dir){
  const list = shopNavOrderedTasks();
  if(!list.length) return;
  let idx = list.findIndex(t => t.id === selId);
  // Fresh session with no selection: Next → first task, Prev → last.
  if(idx < 0) idx = dir > 0 ? -1 : list.length;
  const nextIdx = idx + dir;
  // Clamp at the ends instead of wrapping — matches the disabled state
  // the buttons show at first / last position, so behaviour agrees with
  // the affordance the user sees.
  if(nextIdx < 0 || nextIdx >= list.length) return;
  const next = list[nextIdx];
  if(!next) return;
  selId = next.id;
  openIds = new Set([next.id]);
  // Auto-expand the group holding the newly-selected task so the row is
  // actually visible in the sidebar (otherwise a collapsed group swallows
  // the highlight — that's the "left panel not highlighting" symptom).
  if(typeof collapsedGrps !== 'undefined' && collapsedGrps){
    const groups = groupTasks(visibleTasks());
    const grp = groups.find(g => g.items.some(t => t.id === next.id));
    if(grp) collapsedGrps.delete(grp.key);
  }
  if(typeof renderAll === 'function') renderAll();
  else { renderSidebar(); renderWork(); }
  // Scroll the sidebar row into view. rAF so the DOM's had a paint tick.
  requestAnimationFrame(() => {
    const row = document.querySelector(`[data-tid="${next.id}"]`);
    if(row) row.scrollIntoView({block:'center', behavior:'smooth'});
  });
}
// True if there's a task before / after selId in the sidebar's flat order.
// Drives the Prev / Next button disabled state so the affordance matches
// the ends of the list instead of gating on tasksNeedingProduct.
function shopNavHasPrev(){
  const list = shopNavOrderedTasks();
  const idx = list.findIndex(t => t.id === selId);
  return idx > 0;
}
function shopNavHasNext(){
  const list = shopNavOrderedTasks();
  const idx = list.findIndex(t => t.id === selId);
  return idx >= 0 && idx < list.length - 1;
}

/* ── photo placeholder svg (reused for shop + drawer) ── */
/* "No product image" — distinct from svgPhoto(), which is the generic photo
   placeholder used by the gallery, cart and artifact thumbs. Those mean "a
   photo goes here"; this means "this product has no picture", which is a
   different statement and now looks like one.

   Vector rather than the source file's embedded bitmap, so it inherits
   currentColor and scales from the 21px thumb to the drawer's hero. */
/* The hero's "there is no picture" state. Products carry image paths that
   don't resolve in a single-file prototype, so the tray was rendering a
   broken <img> and showing its alt text — the product name in the middle of
   an empty frame, which reads as a caption for an image that's loading.
   Same markup whether the path is missing or fails, so both look deliberate. */
/* "No product image" rather than "No image found". Found is about the
   search that just failed, which is the system's problem; the reader's
   question is what's missing and what it belongs to. Three words, shorter
   than "Product image unavailable" and it names the thing. */
function flyNoImageHtml(){
  return `<div class="fly-noimg">${svgNoPhoto()}<span>No product image</span></div>`;
}
/* Swaps a failed image for that state. Bound per element rather than checked
   up front — a 404 only announces itself after the request. */
function flyImgFail(el){
  const host = el && el.parentElement;
  if(!host) return;
  host.style.padding = '';
  host.style.overflow = '';
  host.innerHTML = flyNoImageHtml();
}
function flyThumbFail(el){
  const b = el && el.parentElement;
  if(!b) return;
  b.classList.add('is-noimg');
  b.innerHTML = svgNoPhoto();
}

function svgNoPhoto(){
  return `<svg class="prod-nophoto" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 9.5h5l1.6-2.5h7.8L19 9.5h5v13H3z"/>
    <circle cx="13.5" cy="16" r="3.6"/>
    <path d="M3.2 3.2 26.8 26.8" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

function svgPhoto(){
  return `<svg viewBox="0 0 24 24" fill="none"><path d="M22.4286 1.4H1.4286V22.4H22.4286V1.4Z" stroke="currentColor" stroke-miterlimit="10"/><path d="M10.2707 9.4132L8.0602 10.7947L5.8497 9.4132V7.2026L8.0602 5.821L10.2707 7.2026V9.4132Z" stroke="currentColor" stroke-miterlimit="10"/><path d="M15.2444 9.1368L11.9286 14.6632L9.1654 13.5579L6.9549 16.8737H18.0075L15.2444 9.1368Z" stroke="currentColor" stroke-miterlimit="10"/></svg>`;
}
function svgChevL(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M7.5 3L4.5 6l3 3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function svgChevR(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M4.5 3l3 3-3 3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }

/* ── render Shop right panel ── */
