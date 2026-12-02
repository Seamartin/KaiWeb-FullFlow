/* ══════════════════════════════════════════════════════════════════
   VIDEO TO SCOPE · in the editor
   Kai runs twice. The first pass, on upload, stitches the uploads into
   one linear video and splits it against the group list that already
   exists from the template — it organises, it does not scope. The second
   pass runs per group, on demand, once the manager is happy with that
   group's audio, and writes real tasks into TASKS so everything renders
   through the normal editor path.
   ══════════════════════════════════════════════════════════════════ */
const V2G_ON = true;
let V2G_LIVE = false;                 // footage attached and split -> Step 2
let V2G = null, V2G_MIN = {}, V2G_SEQ = 0;
const v2gId = () => 'v' + (++V2G_SEQ);
const v2gT = n => Math.floor(n/60) + ':' + String(Math.round(n%60)).padStart(2,'0');
function v2gHash(x){ let h=0; x=String(x); for(let i=0;i<x.length;i++) h=((h<<5)-h+x.charCodeAt(i))|0; return Math.abs(h); }
function v2gShot(seed){
  const h=v2gHash(seed), hh=30+(h%12), sa=6+(h%9), l=21+(h%27);
  return 'linear-gradient(155deg,hsl('+hh+' '+(sa+4)+'% '+(l+16)+'%) 0%,hsl('+(hh+4)+' '+sa+'% '+l+'%) 54%,hsl('+(hh+8)+' '+Math.max(4,sa-3)+'% '+Math.max(11,l-12)+'%) 100%)';
}
function v2gWave(seed,n,cls){
  let h=v2gHash(seed), o='';
  for(let i=0;i<n;i++){ h=(h*1103515245+12345)&0x7fffffff; o+='<i class="'+(cls?cls(i):'')+'" style="height:'+(14+h%78)+'%"></i>'; }
  return o;
}
/* Same hexagon info mark the note drawer uses. */
const V2G_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1.7 21 6.85v10.3L12 22.3 3 17.15V6.85Z"/><path d="M12 10.9v6.2"/><path d="M12 7.1v.9"/></svg>';
const V2G_MARK = '<svg viewBox="0 0 82 81"><path class="kai-roof" d="M81.4865 36.3526V54.5871L40.7206 13.7178L0.0193846 54.5225V36.288L36.2169 0H45.2243L81.4865 36.3526Z"/><path class="kai-base" d="M81.48 80.8274H0V68.2403H81.48V80.8274Z"/></svg>';

/* What the second pass writes, per room. Product, quantity and rate come
   from the template; the note is what was actually said. */

/* What Kai looked at and passed over, per task. Alternates only — the
   picked product stays in V2G_TPL. */
const V2G_ALTS = {
  'Interior paint':[
    {sku:'305534', brand:'Behr',      product:'Behr Ultra Scuff Defense Eggshell · Swiss Coffee', parts:'$46'},
    {sku:'204877', brand:'Glidden',   product:'Glidden Premium Eggshell · Antique White',         parts:'$28'},
  ],
  'Ceiling fan':[
    {sku:'314560', brand:'Hampton Bay', product:'Hampton Bay Sinclair 44 in. Flush Mount LED',    parts:'$96'},
    {sku:'206841', brand:'Home Decorators', product:'Home Decorators Merwry 52 in. LED',          parts:'$149'},
  ],
  'Window blinds':[
    {sku:'202041', brand:'Home Decorators', product:'Home Decorators 2 in. Cordless Faux Wood',   parts:'$82'},
    {sku:'311204', brand:'Levolor',   product:'Levolor 2 in. Cordless Light Filtering Blind',     parts:'$54'},
  ],
  'Vanity replacement':[
    {sku:'100655', brand:'Glacier Bay', product:'Glacier Bay Hampton 30 in. Vanity',              parts:'$498'},
    {sku:'314900', brand:'Home Decorators', product:'Home Decorators Fremont 36 in. Vanity',      parts:'$729'},
  ],
  'Exhaust fan':[
    {sku:'202560', brand:'Broan',     product:'Broan-NuTone 110 CFM Ceiling Fan',                 parts:'$118'},
    {sku:'311890', brand:'Delta',     product:'Delta BreezSignature 110 CFM',                     parts:'$164'},
  ],
  'Sink and faucet':[
    {sku:'314122', brand:'Kohler',    product:'Kohler Vault 33 in. Undermount Stainless Sink', parts:'$449'},
    {sku:'206733', brand:'Glacier Bay', product:'Glacier Bay Dual Mount 33 in. Stainless Sink', parts:'$189'},
  ],
  'Cabinet refinish':[
    {sku:'100077', brand:'Behr',      product:'Behr Alkyd Semi-Gloss Enamel · Cabinet & Trim', parts:'$46'},
    {sku:'302911', brand:'Zinsser',   product:'Zinsser B-I-N Shellac Primer · 1 gal',          parts:'$52'},
  ],
  'Countertops':[
    {sku:'740228', brand:'Silestone', product:'Silestone Miami Vena · 3cm',                    parts:'$49'},
    {sku:'118904', brand:'MSI',       product:'MSI Calacatta Laza Quartz · 2cm',               parts:'$41'},
  ],
  'Backsplash':[
    {sku:'148840', brand:'Daltile',   product:'Daltile Restore Bright White 4x12',             parts:'$3.80'},
    {sku:'305512', brand:'MSI',       product:'MSI Bianco Arabesque Mosaic',                   parts:'$9.20'},
  ],
};
const V2G_OPTS = {
 "Sink and faucet": [
  {
   "name": "Replace : undermount stainless with pull-down faucet",
   "qty": "1",
   "unit": "ea",
   "rate": "$610",
   "cost": "$610",
   "sku": "205511",
   "brand": "Kraus",
   "product": "Kraus Standart PRO 32 in. Undermount Sink",
   "parts": "$389"
  },
  {
   "name": "Repair : reseal basin and swap faucet cartridge",
   "qty": "1",
   "unit": "ea",
   "rate": "$180",
   "cost": "$180",
   "sku": "118844",
   "brand": "Moen",
   "product": "Moen 1225 Faucet Cartridge",
   "parts": "$28"
  }
 ],
 "Cabinet refinish": [
  {
   "name": "Refinish : uppers and lowers, satin white",
   "qty": "2",
   "unit": "kit",
   "rate": "$392",
   "cost": "$784",
   "sku": "202020",
   "brand": "Rust-Oleum",
   "product": "Rust-Oleum Cabinet Transformations Kit",
   "parts": "$98"
  },
  {
   "name": "Replace : new shaker fronts, hardware included",
   "qty": "18",
   "unit": "ea",
   "rate": "$164",
   "cost": "$2,952",
   "sku": "311402",
   "brand": "Hampton Bay",
   "product": "Hampton Bay Shaker Cabinet Door",
   "parts": "$62"
  }
 ],
 "Countertops": [
  {
   "name": "Replace : quartz, eased edge",
   "qty": "42",
   "unit": "sf",
   "rate": "$68",
   "cost": "$2,856",
   "sku": "740119",
   "brand": "Silestone",
   "product": "Silestone Eternal Calacatta Gold \u00b7 3cm",
   "parts": "$54"
  },
  {
   "name": "Replace : laminate, postform",
   "qty": "42",
   "unit": "sf",
   "rate": "$26",
   "cost": "$1,092",
   "sku": "204288",
   "brand": "Wilsonart",
   "product": "Wilsonart Textured Laminate \u00b7 Carrara",
   "parts": "$14"
  }
 ],
 "Interior paint": [
  {
   "name": "Repaint : walls and ceiling, eggshell",
   "qty": "3",
   "unit": "gal",
   "rate": "$118",
   "cost": "$354",
   "sku": "305530",
   "brand": "Behr",
   "product": "Behr Premium Plus Eggshell \u00b7 Swiss Coffee",
   "parts": "$38"
  },
  {
   "name": "Repaint : walls only",
   "qty": "2",
   "unit": "gal",
   "rate": "$104",
   "cost": "$208",
   "sku": "305530",
   "brand": "Behr",
   "product": "Behr Premium Plus Eggshell \u00b7 Swiss Coffee",
   "parts": "$38"
  }
 ],
 "Ceiling fan": [
  {
   "name": "Replace : 52 in. with light kit",
   "qty": "1",
   "unit": "ea",
   "rate": "$268",
   "cost": "$268",
   "sku": "314559",
   "brand": "Hampton Bay",
   "product": "Hampton Bay Rockport 52 in. LED",
   "parts": "$119"
  },
  {
   "name": "Repair : rebalance and remount",
   "qty": "1",
   "unit": "ea",
   "rate": "$95",
   "cost": "$95",
   "sku": "",
   "brand": "",
   "product": "Fan balancing kit",
   "parts": "$12"
  }
 ],
 "Vanity replacement": [
  {
   "name": "Replace : 36 in. vanity with top",
   "qty": "1",
   "unit": "ea",
   "rate": "$845",
   "cost": "$845",
   "sku": "100662",
   "brand": "Home Decorators",
   "product": "Home Decorators Sonoma 36 in. Vanity",
   "parts": "$649"
  },
  {
   "name": "Replace : 30 in. vanity with top",
   "qty": "1",
   "unit": "ea",
   "rate": "$690",
   "cost": "$690",
   "sku": "100655",
   "brand": "Glacier Bay",
   "product": "Glacier Bay Hampton 30 in. Vanity",
   "parts": "$498"
  }
 ],
 "Floor tile": [
  {
   "name": "Replace : porcelain, 12x24 straight lay",
   "qty": "48",
   "unit": "sf",
   "rate": "$14",
   "cost": "$672",
   "sku": "314900",
   "brand": "MSI",
   "product": "MSI Carrara White 12 in. x 24 in. Porcelain",
   "parts": "$3.49"
  },
  {
   "name": "Replace : luxury vinyl plank",
   "qty": "48",
   "unit": "sf",
   "rate": "$8",
   "cost": "$384",
   "sku": "308821",
   "brand": "Lifeproof",
   "product": "Lifeproof Sterling Oak LVP",
   "parts": "$2.79"
  }
 ],
 "Tub surround": [
  {
   "name": "Replace : 3-piece alcove surround",
   "qty": "1",
   "unit": "ea",
   "rate": "$486",
   "cost": "$486",
   "sku": "300224",
   "brand": "Delta",
   "product": "Delta Classic 400 Alcove Surround",
   "parts": "$328"
  },
  {
   "name": "Replace : tile surround to ceiling",
   "qty": "62",
   "unit": "sf",
   "rate": "$18",
   "cost": "$1,116",
   "sku": "314900",
   "brand": "MSI",
   "product": "MSI Carrara White 12 in. x 24 in. Porcelain",
   "parts": "$3.49"
  }
 ],
 "Carpet replacement": [
  {
   "name": "Replace : plush carpet with 8lb pad",
   "qty": "220",
   "unit": "sf",
   "rate": "$4.10",
   "cost": "$902",
   "sku": "306714",
   "brand": "Lifeproof",
   "product": "Lifeproof Barons Court Plush \u00b7 12 ft",
   "parts": "$2.29"
  },
  {
   "name": "Replace : luxury vinyl plank",
   "qty": "220",
   "unit": "sf",
   "rate": "$8",
   "cost": "$1,760",
   "sku": "308821",
   "brand": "Lifeproof",
   "product": "Lifeproof Sterling Oak LVP",
   "parts": "$2.79"
  }
 ],
 "Closet doors": [
  {
   "name": "Replace : bi-fold, primed",
   "qty": "2",
   "unit": "ea",
   "rate": "$139",
   "cost": "$278",
   "sku": "198341",
   "brand": "Masonite",
   "product": "Masonite 30 in. 6-Panel Bi-Fold Door",
   "parts": "$96"
  },
  {
   "name": "Repair : re-track and adjust",
   "qty": "2",
   "unit": "ea",
   "rate": "$48",
   "cost": "$96",
   "sku": "",
   "brand": "",
   "product": "Bi-fold hardware kit",
   "parts": "$18"
  }
 ],
 "Garage door opener": [
  {
   "name": "Replace : 1/2 HP belt drive",
   "qty": "1",
   "unit": "ea",
   "rate": "$358",
   "cost": "$358",
   "sku": "312902",
   "brand": "Chamberlain",
   "product": "Chamberlain B970 Smart Opener",
   "parts": "$268"
  },
  {
   "name": "Replace : 1/2 HP chain drive",
   "qty": "1",
   "unit": "ea",
   "rate": "$242",
   "cost": "$242",
   "sku": "312880",
   "brand": "Chamberlain",
   "product": "Chamberlain C273 Chain Drive",
   "parts": "$178"
  }
 ]
};
const V2G_TPL = {
  'Kitchen':[
    {n:'Sink and faucet', opt:'Replace : undermount stainless with pull-down faucet', gc:'Apex Carpentry',
     product:'Kraus Standart PRO 32 in. Undermount Sink · SKU 205511', qty:'1 ea', rate:'$610', cost:'$610', pcost:'$389',
     say:'sink is rusted through, needs the faucet too', at:22,
     opts:[{name:'Replace : undermount stainless with pull-down faucet', qty:'1', unit:'ea', rate:'$610', cost:'$610', sku:'205511', brand:'Kraus', product:'Standart PRO 32 in. Undermount Stainless Sink', parts:'$389'}, {name:'Replace : drop-in sink, keep faucet', qty:'1', unit:'ea', rate:'$310', cost:'$310', sku:'204118', brand:'Glacier Bay', product:'All-in-One 33 in. Drop-in Stainless Sink', parts:'$168'}]},
    {n:'Cabinet refinish', opt:'Refinish : uppers and lowers, satin white', gc:'Apex Carpentry',
     product:'Rust-Oleum Cabinet Transformations Kit · SKU 202020', qty:'2 kit', rate:'$392', cost:'$784', pcost:'$98',
     say:'cabinets are solid, just refinish them', at:41,
     opts:[{name:'Refinish : uppers and lowers, satin white', qty:'2', unit:'kit', rate:'$392', cost:'$784', sku:'202020', brand:'Rust-Oleum', product:'Cabinet Transformations Kit, Satin White', parts:'$98'}, {name:'Replace : new shaker fronts', qty:'1', unit:'ls', rate:'$4,180', cost:'$4,180', sku:'311908', brand:'Hampton Bay', product:'Shaker Satin White Cabinet Door Fronts', parts:'$2,940'}]},
    {n:'Countertops', opt:'Replace : quartz, eased edge', gc:'Stonewright Surfaces',
     product:'Silestone Eternal Calacatta Gold · 3cm', qty:'42 sf', rate:'$68', cost:'$2,856', pcost:'$54',
     say:'laminate tops have to go', at:63,
     opts:[{name:'Replace : quartz, eased edge', qty:'42', unit:'sf', rate:'$68', cost:'$2,856', sku:'QZ-ECG-3', brand:'Silestone', product:'Eternal Calacatta Gold Quartz, 3cm', parts:'$54'}, {name:'Replace : laminate, postform', qty:'42', unit:'sf', rate:'$28', cost:'$1,176', sku:'LM-PF-42', brand:'Wilsonart', product:'Calcutta Marble Postform Laminate', parts:'$16'}]}],
  'Living Room':[
    {n:'Interior paint', opt:'Repaint : walls and ceiling, eggshell', gc:'Northline Painting',
     product:'Behr Premium Plus Eggshell · Swiss Coffee', qty:'3 gal', rate:'$118', cost:'$354', pcost:'$38',
     say:'whole room gets painted, ceiling included', at:8,
     opts:[{name:'Repaint : walls and ceiling, eggshell', qty:'3', unit:'gal', rate:'$118', cost:'$354', sku:'PR-SC-EG', brand:'Behr', product:'Premium Plus Eggshell, Swiss Coffee', parts:'$38'}, {name:'Repaint : walls only', qty:'2', unit:'gal', rate:'$118', cost:'$236', sku:'PR-SC-EG', brand:'Behr', product:'Premium Plus Eggshell, Swiss Coffee', parts:'$38'}]},
    {n:'Ceiling fan', opt:'Replace : 52 in. with light kit', gc:'Bright Path Electric',
     product:'Hampton Bay Rockport 52 in. LED · SKU 314559', qty:'1 ea', rate:'$268', cost:'$268', pcost:'$119',
     say:'fan wobbles, swap it', at:47,
     opts:[{name:'Replace : 52 in. with light kit', qty:'1', unit:'ea', rate:'$268', cost:'$268', sku:'314559', brand:'Hampton Bay', product:'Rockport 52 in. LED Ceiling Fan', parts:'$119'}, {name:'Replace : 44 in. flush mount', qty:'1', unit:'ea', rate:'$198', cost:'$198', sku:'311204', brand:'Hampton Bay', product:'Sinclair 44 in. Flush Mount Fan', parts:'$89'}]}],
  'Primary Bath':[
    {n:'Vanity replacement', opt:'Replace : 36 in. vanity with top', gc:'Apex Carpentry',
     product:'Home Decorators Sonoma 36 in. Vanity · SKU 100662', qty:'1 ea', rate:'$845', cost:'$845', pcost:'$649',
     say:'pull the vanity, it is water damaged at the base', at:14,
     opts:[{name:'Replace : 36 in. vanity with top', qty:'1', unit:'ea', rate:'$845', cost:'$845', sku:'100662', brand:'Home Decorators', product:'Sonoma 36 in. Vanity with Carrara Top', parts:'$649'}, {name:'Replace : 30 in. vanity with top', qty:'1', unit:'ea', rate:'$690', cost:'$690', sku:'100418', brand:'Glacier Bay', product:'Hampton 30 in. Vanity with Cultured Top', parts:'$449'}]},
    {n:'Floor tile', opt:'Replace : porcelain, 12x24 straight lay', gc:'Stonewright Surfaces',
     product:'MSI Carrara White 12 in. x 24 in. Porcelain', qty:'48 sf', rate:'$14', cost:'$672', pcost:'$3.49',
     say:'tile is cracked across the middle, all of it comes up', at:52,
     opts:[{name:'Replace : porcelain, 12x24 straight lay', qty:'48', unit:'sf', rate:'$14', cost:'$672', sku:'DT-CARR-1224', brand:'MSI', product:'Carrara White 12 in. x 24 in. Porcelain Tile', parts:'$3.49'}, {name:'Replace : luxury vinyl plank', qty:'48', unit:'sf', rate:'$9', cost:'$432', sku:'LF-STOAK-876', brand:'Lifeproof', product:'Sterling Oak 8.7 in. Luxury Vinyl Plank', parts:'$2.79'}]}],
  'Bathroom':[
    {n:'Tub surround', opt:'Replace : 3-piece alcove surround', gc:'Apex Carpentry',
     product:'Delta Classic 400 Alcove Surround · SKU 300224', qty:'1 ea', rate:'$486', cost:'$486', pcost:'$328',
     say:'surround is coming off the wall behind the valve', at:20,
     opts:[{name:'Replace : 3-piece alcove surround', qty:'1', unit:'ea', rate:'$486', cost:'$486', sku:'300224', brand:'Delta', product:'Classic 400 Alcove Tub Surround', parts:'$328'}, {name:'Refinish : reglaze existing surround', qty:'1', unit:'ls', rate:'$395', cost:'$395', sku:'RG-KIT-1', brand:'Ekopel', product:'Bathtub and Surround Reglaze Kit', parts:'$120'}]}],
  'Primary Bed':[
    {n:'Carpet replacement', opt:'Replace : plush carpet with 8lb pad', gc:'Fairview Flooring',
     product:'Lifeproof Barons Court Plush · 12 ft', qty:'220 sf', rate:'$4.10', cost:'$902', pcost:'$2.29',
     say:'carpet is shot in here, pull it and the pad', at:14,
     opts:[{name:'Replace : plush carpet with 8lb pad', qty:'220', unit:'sf', rate:'$4.10', cost:'$902', sku:'LF-BC-12', brand:'Lifeproof', product:'Barons Court Plush Carpet, 12 ft', parts:'$2.29'}, {name:'Replace : luxury vinyl plank', qty:'220', unit:'sf', rate:'$5.40', cost:'$1,188', sku:'LF-STOAK-876', brand:'Lifeproof', product:'Sterling Oak 8.7 in. Luxury Vinyl Plank', parts:'$2.79'}]}],
  'Bedroom 2':[
    {n:'Carpet replacement', opt:'Replace : plush carpet with 8lb pad', gc:'Fairview Flooring',
     product:'Lifeproof Barons Court Plush · 12 ft', qty:'160 sf', rate:'$4.10', cost:'$656', pcost:'$2.29',
     say:'same carpet in here, it all comes out', at:12,
     opts:[{name:'Replace : plush carpet with 8lb pad', qty:'220', unit:'sf', rate:'$4.10', cost:'$902', sku:'LF-BC-12', brand:'Lifeproof', product:'Barons Court Plush Carpet, 12 ft', parts:'$2.29'}, {name:'Replace : luxury vinyl plank', qty:'220', unit:'sf', rate:'$5.40', cost:'$1,188', sku:'LF-STOAK-876', brand:'Lifeproof', product:'Sterling Oak 8.7 in. Luxury Vinyl Plank', parts:'$2.79'}]},
    {n:'Closet doors', opt:'Replace : bi-fold, primed', gc:'Apex Carpentry',
     product:'Masonite 30 in. 6-Panel Bi-Fold Door · SKU 198341', qty:'2 ea', rate:'$139', cost:'$278', pcost:'$96',
     say:'bifold is off the track and cracked', at:38,
     opts:[{name:'Replace : bi-fold, primed', qty:'2', unit:'ea', rate:'$139', cost:'$278', sku:'198341', brand:'Masonite', product:'30 in. 6-Panel Primed Bi-Fold Door', parts:'$96'}, {name:'Replace : sliding mirrored', qty:'1', unit:'ea', rate:'$268', cost:'$268', sku:'204551', brand:'Contractors Wardrobe', product:'60 in. Mirrored Sliding Door', parts:'$188'}]}],
  'Garage':[
    {n:'Garage door opener', opt:'Replace : 1/2 HP belt drive', gc:'Bright Path Electric',
     product:'Chamberlain B970 Smart Opener · SKU 312902', qty:'1 ea', rate:'$358', cost:'$358', pcost:'$268',
     say:'opener is dead, new unit and two remotes', at:19,
     opts:[{name:'Replace : 1/2 HP belt drive', qty:'1', unit:'ea', rate:'$358', cost:'$358', sku:'312902', brand:'Chamberlain', product:'B970 Smart Belt Drive Opener', parts:'$268'}, {name:'Replace : 1/2 HP chain drive', qty:'1', unit:'ea', rate:'$268', cost:'$268', sku:'311455', brand:'Chamberlain', product:'C450 Chain Drive Opener', parts:'$178'}]}],
};

function v2gInit(){
  if(V2G) return V2G;
  const rooms = (typeof ROOMS !== 'undefined' ? ROOMS : []).slice();
  /* Unread is the right opening state only where the scope is being built
     out of footage — Steps 1 and 2. Everywhere else the walkthrough is
     history: a populated draft, an approved scope, a closeout. Opening
     those at 'todo' put a "new video" mark on every room in the rail at
     four steps where nothing had just arrived, which is also what made the
     one genuinely new clip at Step 7 impossible to pick out. */
  const _building = (typeof IS_VIDEO_SEED !== 'undefined' && IS_VIDEO_SEED)
                 || (typeof IS_EMPTY_SEED !== 'undefined' && IS_EMPTY_SEED);
  let at = 0;
  const groups = rooms.map((r,i) => {
    const dur = 78 + (v2gHash(r) % 96);
    const g = {room:r, start:at, dur, state: _building ? 'todo' : 'done',
      takes:[{id:v2gId(), label:'Field recording', own:false, patches:[]}], active:null};
    g.active = g.takes[0].id;
    at += dur;
    return g;
  });
  V2G = {groups, total:at, pos:0, playing:false, timer:null, sel:null, rec:null, recTimer:null, pick:null, tpanel:null};
  /* Footage becomes a gallery record the moment it is split, not when a
     newer batch displaces it. That is what lets the reel be the only place
     the walkthrough lives: a group with video on screen and no record in
     VIDEOS would show an empty reel and a module claiming otherwise. */
  if(typeof V2G_LIVE !== 'undefined' && V2G_LIVE) v2gSyncVideos();
  return V2G;
}
const v2gFor = room => { v2gInit(); return V2G.groups.find(g => g.room === room); };
function v2gAnyRunning(){ v2gInit(); return V2G.groups.some(g => g.state === 'running'); }
/* Footage this group has not finished with: either Kai has not read it, or
   it has and the outcomes are still sitting there unlooked-at. */
function v2gGroupHasNew(room){
  v2gInit();
  const g = v2gFor(room);
  if(!g) return false;
  if(g.add) return true;
  if(typeof TASKS === 'undefined') return false;
  return TASKS.some(t => t.room === room && t._v2gTag
    && !(t._v2gRec && t._v2gRec.done) && !(t._v2gDupe && t._v2gDupe.done) && !(t._v2gNote && t._v2gNote.done));
}

/* ── Run, on the group header ──────────────────────────────────────────
   An action on the group, sitting with the group's name and total. Not a
   stage in a sequence and not a step gated behind recording: it is always
   available whenever there is footage, which is what lets the order flip
   later — run first, record only the groups that came back thin — without
   anything here being redesigned.

   After a run it stays, as "Run again". That is the path someone takes when
   they disliked what came back, went and said it differently, and want
   another pass. Burying it would have made re-recording pointless. */
function v2gRunHeaderHtml(room){
  if(typeof V2G_LIVE === 'undefined' || !V2G_LIVE) return '';
  if(!room) return '';
  const g = (typeof v2gFor === 'function') ? v2gFor(room) : null;
  if(!g) return '';
  if(g.state === 'running'){
    return `<span class="v2g-hrun is-running">
      <span class="v2g-spin">${V2G_MARK}</span>
      <span class="v2g-hrun-t">Kai is reading ${esc(room)}</span></span>`;
  }
  /* Held for the same reason the panel's Run is held: a take still
     recording or still uploading is not what Kai would read. Two Runs for
     one group, so they have to agree — one live while the other is held
     was the silent way to run against the previous audio. */
  const busy = (typeof v2gAudioBusy === 'function') ? v2gAudioBusy(room) : null;
  if(busy){
    const pct = (typeof v2gSavingPct === 'function') ? v2gSavingPct(room) : null;
    return `<span class="v2g-hrun is-held">
      <span class="v2g-hrun-t">${pct !== null ? `Saving audio \u00b7 ${pct}%` : 'Recording\u2026'}</span></span>`;
  }
  /* No Run button. Kai reads a clip because somebody is talking to it, not
     because a button was pressed, so the only thing a group header has to
     say about a run is that one is happening — which the two branches above
     already do. The states stay; the trigger has moved into the panel. */
  return '';
}

/* ── The whole walkthrough, at scope level ─────────────────────────────
   The full upload reassembled in the org's template order, with every
   group laid out along it. This is the one place you can see how Kai split
   the footage — and the place to catch a room assigned to the wrong
   stretch — so it stays, unchanged from before.

   Read-only, deliberately. Audio is per-group and only ever managed at
   group level; offering a take here would make it ambiguous which footage
   you were recording over. Segments turn green as their group is read, so
   the scope page is where you see how far through the pass you are. */
function v2gScopeStripHtml(){
  if(typeof V2G_LIVE === 'undefined' || !V2G_LIVE) return '';
  v2gInit();
  if(!V2G || !V2G.groups.length) return '';
  const cur = V2G.pos;
  const stage = `<div class="v2g-stage">
    <span class="v2g-stage-i" style="background:${v2gShot('__scope' + Math.floor(cur/9))}"></span>
    <button class="v2g-play${V2G.playing?' on':''}" onclick="v2gPlay('__scope')" aria-label="Play">
      ${V2G.playing
        ? '<svg viewBox="0 0 24 24"><rect x="7" y="5" width="3.6" height="14"/><rect x="13.4" y="5" width="3.6" height="14"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M8 5.2l11 6.8-11 6.8z"/></svg>'}
    </button>
    <span class="v2g-time">${v2gT(Math.min(cur, V2G.total))} / ${v2gT(V2G.total)}</span>
  </div>`;
  return `<div class="v2g v2g-scope">
    <div class="v2g-body">
      ${stage}
      <div class="v2g-aud">
        <div class="po-sub-title">Groups in this walkthrough</div>
        <div class="v2g-strip">
          <!-- Proportional to the timeline, but each group needs enough width
               to carry its name. In a 400px panel that means the strip
               scrolls sideways rather than crushing seven labels together. -->
          <div class="v2g-strip-in" id="v2gScopeTrack" style="width:${Math.max(100, V2G.groups.length * 11)}%;min-width:${V2G.groups.length * 118}px"
               onmousedown="v2gScopeScrub(event)">
            ${V2G.groups.map(x => `<button class="v2g-seg${x.state==='done'?' done':''}" style="left:${x.start/V2G.total*100}%;width:${x.dur/V2G.total*100}%;background:${v2gShot(x.room)}"
                onclick="selectGroup('${String(x.room).replace(/'/g, "\\'")}')" title="${esc(x.room)} · ${v2gT(x.dur)}${x.state==='done'?' · read' : ' · not run'}">
                <span class="v2g-seg-n">${esc(x.room)}</span>
              </button>`).join('')}
            <!-- Where the footage is up to, across the whole walkthrough.
                 Drag it anywhere; the group under it is the group playing. -->
            <span class="v2g-scope-ph" id="v2gScopePh" style="left:${Math.min(100, V2G.pos / V2G.total * 100)}%"></span>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

/* Dragging the head. Pointer position maps straight onto the timeline, so
   grabbing the line and scrubbing behave identically — there is no separate
   handle to hit. */
function v2gScopeScrub(e){
  const track = document.getElementById('v2gScopeTrack');
  if(!track || !V2G) return;
  e.preventDefault();
  const was = V2G.playing;
  if(was){ V2G.playing = false; clearInterval(V2G.timer); }
  const move = ev => {
    const r = track.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    V2G.pos = pct * V2G.total;
    const ph = document.getElementById('v2gScopePh');
    if(ph) ph.style.left = (pct * 100) + '%';
    document.querySelectorAll('.v2g-time').forEach(el =>
      el.textContent = v2gT(V2G.pos) + ' / ' + v2gT(V2G.total));
    document.querySelectorAll('.v2g-stage-i, .po-hero-video').forEach(el =>
      el.style.background = v2gShot('__scope' + Math.floor(V2G.pos / 9)));
  };
  move(e);
  const up = () => {
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
    /* Picking up where it was left is what a scrubbed player does; stopping
       on release would make every correction a second click to resume. */
    if(was) v2gScopePlay(true);
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
}

/* The footage itself is the play/pause target — clicking a video to stop it
   is the one gesture nobody has to be taught. */
function v2gScopePlay(force){
  v2gInit();
  V2G.playing = (force === true) ? true : !V2G.playing;
  clearInterval(V2G.timer);
  const hero = document.querySelector('.po-hero-video');
  if(hero) hero.classList.toggle('is-playing', V2G.playing);
  const btn = document.querySelector('.po-vid-play');
  if(btn) btn.innerHTML = V2G.playing
    ? '<svg viewBox="0 0 24 24"><rect x="7" y="4" width="3.8" height="16"/><rect x="13.2" y="4" width="3.8" height="16"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M9 6l9 6-9 6z"/></svg>';
  if(!V2G.playing) return;
  if(V2G.pos >= V2G.total) V2G.pos = 0;
  V2G.timer = setInterval(() => {
    V2G.pos += 0.14;
    if(V2G.pos >= V2G.total){ V2G.pos = V2G.total; v2gScopePlay(false); return; }
    const ph = document.getElementById('v2gScopePh');
    if(ph) ph.style.left = (V2G.pos / V2G.total * 100) + '%';
    document.querySelectorAll('.v2g-time').forEach(el =>
      el.textContent = v2gT(V2G.pos) + ' / ' + v2gT(V2G.total));
    document.querySelectorAll('.v2g-stage-i, .po-hero-video').forEach(el =>
      el.style.background = v2gShot('__scope' + Math.floor(V2G.pos / 9)));
    if(typeof v2gSyncReel === 'function') v2gSyncReel(V2G.pos);
  }, 70);
}

/* ── Takes, wherever the footage is open ───────────────────────────────
   The audio work follows the video rather than living in a module beside
   the scope. Same lanes, same take model as before — takes accumulate, one
   is in use, the others grey out and can be put back — lifted out of the
   module so the fullsize view can render them.

   Recording belongs here because during it there is nothing else to look
   at: the scope this footage will produce does not exist yet. Opening a
   tile and closing it is a motion the reel already teaches, so no mode is
   entered and nothing is covered that needed to stay visible. */
/* ── Ask Kai ───────────────────────────────────────────────────────────
   A thread per clip: the group's, or the whole walkthrough's. It replaces
   the take editor under the video. Two ways in — type, or press Talk and
   have what you said land in the box to read before it is sent, because
   dictation mishears and a message to Kai is an instruction.

   Kai's answers are drawn from what this prototype actually knows: the
   template it would read for that room, the timestamps in it, the tasks
   already on the group. Canned, but never about a room it has no data for.
*/
let V2G_CHAT = {};        // key → [{who:'you'|'kai', body, quote, at}]
let V2G_CHAT_DRAFT = {};  // key → the half-written message
let V2G_MIC = null;       // key currently listening
let V2G_THINKING = null;  // key Kai is composing a reply for

/* ── What Kai is doing, while it does it ───────────────────────────────
   Three dots said "working" and nothing else, which is the least a wait can
   tell you. This names the step, counts the seconds, and then stays in the
   thread as a collapsed line you can open — so the answer arrives with its
   working beside it, and a decision made on it can be checked later against
   how it was reached rather than taken on trust.

   It is a message in the thread rather than something appended under it, so
   it sits above the rows it produced — which is the order it happened in —
   and so each exchange keeps its own record instead of every past one
   redrawing with the state of the newest.

   The steps are the real ones in order: what the matcher does with a line
   before it writes a row. */
const V2G_WORK_STEPS = [
  'Reading what you said',
  'Matching it to this room\u2019s tasks',
  'Checking the catalog',
  'Writing it up',
];
let V2G_WORK = null;   // the message currently being worked, if any
let _V2G_WORK_T = null;
function _v2gWorkTick(){
  const m = V2G_WORK;
  if(!m || !m.wk) return;
  m.wk.ms = Date.now() - m.wk.t0;
  /* Advanced on elapsed time rather than on tick count, so the label cannot
     drift out of step with the number beside it. */
  m.wk.i = Math.min(V2G_WORK_STEPS.length - 1, Math.floor(m.wk.ms / 380));
  _v2gWorkRepaint(m);
}
/* Repaints only its own row. Repainting the thread would scroll it, and
   this ticks eight times a second. */
function _v2gWorkRepaint(m){
  const el = document.querySelector('.v2g-wk[data-wk="' + m.wk.id + '"]');
  if(el) el.outerHTML = _v2gWorkHtml(m);
}
function v2gWorkStart(m){
  m.wk = {id:'w' + (++_V2G_WORK_ID), t0:Date.now(), i:0, ms:0, done:false, open:false};
  V2G_WORK = m;
  clearInterval(_V2G_WORK_T);
  _V2G_WORK_T = setInterval(_v2gWorkTick, 120);
}
function v2gWorkEnd(){
  clearInterval(_V2G_WORK_T);
  _V2G_WORK_T = null;
  const m = V2G_WORK;
  if(m && m.wk){
    m.wk.ms = Date.now() - m.wk.t0;
    m.wk.i = V2G_WORK_STEPS.length - 1;
    m.wk.done = true;
  }
  V2G_WORK = null;
}
let _V2G_WORK_ID = 0;
/* Opening it is a look at the working, not a change to anything. */
function v2gWorkToggle(id){
  const room = (typeof poVideoRoom === 'function') ? poVideoRoom() : null;
  let hit = null;
  Object.keys(V2G_CHAT).forEach(k => (V2G_CHAT[k] || []).forEach(m => {
    if(m.wk && m.wk.id === id) hit = m;
  }));
  if(!hit) return;
  hit.wk.open = !hit.wk.open;
  _v2gWorkRepaint(hit);
}
function _v2gWorkSecs(ms){
  return (ms < 1000) ? (Math.max(1, Math.round(ms / 100)) / 10).toFixed(1) + 's'
                     : Math.round(ms / 1000) + 's';
}
function _v2gWorkHtml(m){
  const w = m && m.wk;
  if(!w) return '';
  const esc_ = (typeof esc === 'function') ? esc : (x => String(x));
  const label = w.done ? 'Compared against the scope' : V2G_WORK_STEPS[w.i];
  const steps = w.open
    ? `<div class="v2g-wk-steps">` + V2G_WORK_STEPS.map((st, i) =>
        `<span class="v2g-wk-step${(w.done || i < w.i) ? ' is-done' : (i === w.i ? ' is-now' : '')}">${esc_(st)}</span>`
      ).join('') + `</div>`
    : '';
  return `<div class="v2g-wk${w.done ? ' is-done' : ''}${w.open ? ' is-open' : ''}" data-wk="${w.id}">`
    + `<button class="v2g-wk-row" onclick="v2gWorkToggle('${w.id}')" aria-expanded="${w.open}">`
      + `<span class="v2g-wk-dots"><i></i><i></i><i></i><i></i></span>`
      + `<span class="v2g-wk-t">${esc_(label)}</span>`
      + `<span class="v2g-wk-s">${_v2gWorkSecs(w.ms)}</span>`
      + `<svg class="v2g-wk-c" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5l3.5 3.5-3.5 3.5"/></svg>`
    + `</button>${steps}</div>`;
}

function _chatKey(room){ return room ? 'g:' + room : 'scope'; }
function v2gChatFor(room){
  const k = _chatKey(room);
  if(!V2G_CHAT[k]){
    const g = room && typeof v2gFor === 'function' ? v2gFor(room) : null;
    const n = (typeof PHOTOS !== 'undefined' && room)
      ? PHOTOS.filter(p => p.room === room).length : 0;
    /* Past approval the question is a different one. In a draft Kai is
       writing the scope and asks what needs doing; on a job that is being
       built the scope already says what needs doing, and what it does not
       know is how far along any of it is. So it asks for the update — what
       got done, what changed, what came up — which is also the language
       somebody standing in the room would use. */
    const _progress = (typeof PROJ_MODE !== 'undefined')
      && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout');
    V2G_CHAT[k] = [{who:'kai', at:Date.now(), body: room
      /* The caption leads. It is the one thing that is already true when
         the panel opens — the clip has been through and here is what came
         out of it — and read first it sets the scene the instruction then
         acts on. Underneath, how to put something in (both ways, named as
         the controls are labelled) and what counts as an update. Bold
         carries the controls and the three kinds of update, so the sentence
         can be skimmed down to those alone and still say what to do. */
      ? (_progress
          ? `//${n} still${n === 1 ? '' : 's'} pulled from this clip//\n`
            + `**Type** below or press **Talk to Text** and tell Kai what your updates are. `
            + `**What\u2019s complete**, **still in progress** or **any changes needed**. `
            + `Each update lands on the appropriate task.`
          : (g && g.state === 'done'
              ? `//${n} still${n === 1 ? '' : 's'} pulled from this clip//\n`
                + `**Type** below or press **Talk to Text** and tell Kai what to change. `
                + `Each change lands on the appropriate task.`
              : `//${n} still${n === 1 ? '' : 's'} pulled from this clip//\n`
                + `**Type** below or press **Talk to Text** and walk Kai through the room. `
                + `**What you see**, **what it needs** or **anything to watch for**. `
                + `Kai scopes each one as you go.`))
      : `This is the whole walkthrough, split into ${(V2G && V2G.groups.length) || 0} groups.\nOpen a room to scope it, or tell me what you saw and I\u2019ll file it.`}];
  }
  return V2G_CHAT[k];
}

/* What the footage actually says about a thing, when the thing is one the
   template covers. This is the difference between an assistant and a
   plausible-sounding box. */
function _chatSpecMatch(room, text){
  const tpl = (typeof V2G_TPL !== 'undefined' && room) ? (V2G_TPL[room] || []) : [];
  const t = text.toLowerCase();
  return tpl.find(spec => {
    const words = String(spec.n).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3);
    return words.some(w => t.includes(w)) || t.includes(String(spec.n).toLowerCase());
  }) || null;
}
/* What Kai says back. The stance is not a search box answering questions —
   it is someone taking the scope down as you walk the room: it repeats what
   it understood, says what it did about it, and asks the one thing it needs
   to price it properly. */
/* ── saying something the clip contains ───────────────────────────────
   Matched on distinctive words rather than the whole sentence: nobody
   repeats a dictated line verbatim, and "the fan is too wide" should find
   the same thing as "that fan is too wide for this ceiling". Stop words
   are dropped and the score is the share of the line's remaining words
   that turn up in what was said, so a short paraphrase still clears it
   while an unrelated sentence cannot. */
const _V2G_STOP = new Set(('a an and are as at be been but by for from has have in into is it its of on or that the their then there these they this to too was were what when which while with you your we us our i me my').split(' '));
function _v2gWords(x){
  return String(x || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !_V2G_STOP.has(w));
}
function _v2gSaidScore(said, heard){
  const a = _v2gWords(said);
  if(!a.length) return 0;
  const b = new Set(_v2gWords(heard));
  return a.filter(w => b.has(w)).length / a.length;
}
function _v2gClipSaid(room, heard){
  const g = (typeof v2gFor === 'function') ? v2gFor(room) : null;
  const spec = g && g.add;
  if(!spec) return null;
  /* Every entry across the four lists, scored together — the best match
     wins rather than the first list that happens to contain one. */
  const cands = [];
  ['tasks','more','recs','dupes'].forEach(kind => {
    (spec[kind] || []).forEach((e, i) => cands.push({kind, i, e, score:_v2gSaidScore(e.say, heard)}));
  });
  const hit = cands.sort((x, y) => y.score - x.score)[0];
  if(!hit || hit.score < 0.45) return null;
  const made = v2gLandMore(room, {only:{kind:hit.kind, i:hit.i}}) || [];
  /* Confidence is the match, reported honestly: a paraphrase that only
     half-lands is not a 96%. Floored so a clean hit still reads as one. */
  const conf = Math.max(62, Math.min(97, Math.round(hit.score * 100)));
  const _clipName = (typeof VIDEOS !== 'undefined' && g.vidId)
    ? ((VIDEOS.find(x => x.id === g.vidId) || {}).name || (g.walk || 'this clip'))
    : (g.walk || 'this clip');
  const when = 'heard at ' + v2gT(g.start + (hit.e.at || 0)) + ' on ' + _clipName;
  const _row = o => Object.assign({
    who:'kai', kind:'applied', id:'u' + (++_V2G_UPD_ID), room, said:heard, conf,
  }, o);

  if(hit.kind === 'tasks'){
    /* A new task is a decision, and it is the same decision Step 2 asks —
       so it is asked the same way, with the same two buttons, rather than
       landing silently because this happens to be a later walk. */
    const t = made[0] || TASKS.find(x => x.room === room && x.name === hit.e.n);
    if(t) t._v2gPend = true;
    return {multi:[_row({utype:'new', verb:'Add', state:'pending',
      spec:hit.e.n, path:[room, hit.e.n, hit.e.opt],
      op:{kind:'keep', task:hit.e.n},
      detail:'operation add ' + conf + '% \u00b7 nothing in this scope covers it \u00b7 ' + when,
      btns:v2gCtaSet('new')})]};
  }

  if(hit.kind === 'recs'){
    /* Past approval this is not an edit, it is a change order: the scope
       has been signed and the money has been agreed, so a different
       product is a thing somebody has to approve rather than a correction
       Kai can make. */
    const co = (typeof PROJ_MODE !== 'undefined') && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout');
    /* The "from" comes off the task, not off the spec. The spec's was/now
       pair was written against the draft scope, so at a stage where the
       room was scoped differently the row quoted a product and a price
       this task never had — a diff that is wrong about where it is
       starting is worse than no diff. */
    const _t = TASKS.find(x => x.room === room && x.name === hit.e.task);
    const _was = {Product:_t && _t.product, Amount:_t && _t.cost, Rate:_t && _t.rate, Option:_t && _t.opt};
    return {multi:[_row({utype:'co', verb:'Change', state:'pending', co,
      lead: co ? 'Create a change order?' : 'Change this option?',
      spec:hit.e.task, path:[room, hit.e.task],
      diff:(hit.e.changes || []).map(c => ({field:c.field, from:(_was[c.field] || c.from), to:c.to})),
      op:{kind:'rec', task:hit.e.task},
      detail:_v2gCap(hit.e.short) + ' \u00b7 ' + when,
      btns:v2gCtaSet('co')})]};
  }

  if(hit.kind === 'dupes'){
    /* Not applied or dismissed — merged or deleted. Kai will not guess
       which, because the two tasks may genuinely be two. */
    /* Three ways out, because there are three answers. Merge if Kai is
       right, delete if it was never work, and keep it if it is genuinely
       its own task — that last one was missing, so the only way to say
       "no, these are two different things" was to merge them and undo it.
       The destructive one sits last. */
    return {multi:[_row({utype:'dupe', verb:'Add', state:'pending',
      lead:'Possible duplicate', spec:hit.e.name,
      path:[room, hit.e.name],
      op:{kind:'dupe', task:hit.e.name, of:hit.e.task},
      detail:_v2gCap(hit.e.why) + ' \u00b7 ' + when,
      btns:v2gCtaSet('dupe')})]};
  }

  /* Media on a task nothing else happened to. No decision in it, so no
     buttons and no confidence — it is a receipt, not a question. */
  /* The one row with nothing to decide still has something to acknowledge,
     and until it does the task carries a flag. Without a button here the
     only way to clear it was the bar on the task — the same decision
     reachable from only one of its two surfaces. */
  return {multi:[_row({utype:'upd', state:'pending', verb:'Set', conf:null,
    lead:'Task updated', spec:hit.e.task, path:[room, hit.e.task],
    got:'2 photos and a note added.',
    op:{kind:'seen', task:hit.e.task},
    btns:v2gCtaSet('upd'),
    detail:when})]};
}
let _V2G_UPD_ID = 0;

/* The three closest lines in this room's template to what was said. Scored
   on the words of the task name and the option together, because people
   describe the work ("repaint the walls") far more often than they name the
   line ("Interior paint"). Anything with no word in common is left out —
   three unrelated suggestions are worse than none. */
/* Near enough to be the same thing. Whole-word equality is too strict for
   the case this exists to catch: somebody says "the counters are shot" and
   the line is called "Countertops" — different tokens, obviously the same
   work. A shared stem of five characters covers plurals, verb endings and
   compounds without pulling in words that merely start alike. */
function _v2gKin(a, b){
  if(a === b) return true;
  const n = Math.min(a.length, b.length);
  if(n < 5) return false;
  let i = 0;
  while(i < n && a[i] === b[i]) i++;
  return i >= 5;
}
/* What they said, as a task name: trimmed of the words people lead with,
   capitalised, and cut to a length a rail row can hold. Not clever — the
   point is that the line reads as theirs, so the person pricing it later
   can tell it came off a walk rather than out of a catalog. */
function _v2gOwnWords(said){
  let x = String(said || '').trim()
    .replace(/^(?:and |also |oh |um |so |then |we need to |need to |we should |should |can you |please )+/i, '')
    .replace(/\s+/g, ' ');
  if(x.length < 3) return '';
  if(x.length > 52) x = x.slice(0, 52).replace(/\s+\S*$/, '') + '\u2026';
  return x.charAt(0).toUpperCase() + x.slice(1);
}

/* Every dead end answers the same shape: a line saying what happened, then
   at least one thing to press. Built here so the three places that can run
   out of road cannot drift into three different apologies. */
function _v2gOffer(room, text, opts, lead, why){
  const co = (typeof PROJ_MODE !== 'undefined') && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout');
  if(!opts.length) return null;
  return {multi:[
    {who:'kai', body:lead},
    ...opts.map(o => ({
      who:'kai', kind:'applied', id:'n' + (++_V2G_UPD_ID), room, said:text,
      utype:'new', verb:'Add', state:'pending', spec:o.n,
      conf:o.conf, co,
      path:[room, o.n, o.opt],
      op:o.op,
      detail:why + (co ? ' \u00b7 the scope is approved, so adding one raises a change order' : '')
        + ' \u00b7 nothing is added until you say so',
      btns:v2gCtaSet('new'),
    })),
  ]};
}
/* Their words as an addable line, for when the template has nothing. */
function _v2gOwnOpt(text){
  const n = _v2gOwnWords(text);
  return n ? [{n, opt:'To be scoped', conf:20, op:{kind:'custom', task:n}}] : [];
}

function _v2gNearest(room, heard){
  const none = {list:[], weak:false};
  if(typeof V2G_TPL === 'undefined' || !room) return none;
  const have = (typeof TASKS !== 'undefined') ? TASKS.filter(x => x.room === room).map(x => x.name) : [];
  /* Anything already on the table is not an option. A line Kai has asked
     about and is still waiting on would otherwise come back as a second,
     fainter copy of the same question — two rows, one task, and no way to
     tell which answer counts. */
  const asked = [];
  if(typeof V2G_CHAT !== 'undefined'){
    (V2G_CHAT['g:' + room] || []).forEach(m => {
      if(m.kind === 'applied' && m.state === 'pending' && m.spec) asked.push(m.spec);
    });
  }
  const left = (V2G_TPL[room] || [])
    .filter(spec => !have.includes(spec.n) && asked.indexOf(spec.n) < 0);
  if(!left.length) return none;
  const words = _v2gWords(heard);
  const scored = left
    .map(spec => {
      const bag = _v2gWords(spec.n + ' ' + (spec.opt || ''));
      const hit = bag.filter(w => words.some(h => _v2gKin(h, w))).length;
      return {spec, score: bag.length ? hit / bag.length : 0, hit};
    })
    .filter(x => x.hit > 0)
    .sort((a, b) => b.score - a.score);
  if(scored.length) return {list: scored.slice(0, 3).map(x => x.spec), weak:false};
  /* Nothing shares a word, and a dead end is still worse than a wrong
     guess here: the room has lines left in it, so they are offered rather
     than the panel saying no. The confidence drops to say what that means
     — these are what is left, not what was heard — and nothing is added
     until one is picked. */
  return {list: left.slice(0, 3), weak:true};
}

function v2gChatAnswer(room, text){
  const t = String(text).toLowerCase();
  const g = room && typeof v2gFor === 'function' ? v2gFor(room) : null;
  const tasksHere = () => (typeof TASKS !== 'undefined') ? TASKS.filter(x => x.room === room) : [];

  /* What this clip actually contains, before the generic matcher gets a
     look. A group carrying unread footage has a script — the things said
     on it and what each one does to the scope — and nothing reads that
     script on its own now that Run is gone. So saying one of those lines
     is what lands it, and the generic matcher stays for everything else. */
  const _clip = _v2gClipSaid(room, t);
  if(_clip) return _clip;

  /* No conversation. This stream is dictation with actions in it: every
     line either moves the scope or is recorded against the clip, and Kai
     does not answer questions, ask them back, or comment. The moment it
     starts talking it has promised a chat the build does not have. */
  const spec = _chatSpecMatch(room, t);
  const already = spec && typeof TASKS !== 'undefined'
    && TASKS.find(x => x.room === room && x.name === spec.n);

  /* An attribute, set against the last thing scoped. Quantity, contractor
     and modifier are guesses about which task they belong to, so they are
     always proposed. */
  const _attr = _chatAttr(t, room, tasksHere(), text);
  if(_attr) return {multi:[_attr]};

  /* A change to something already scoped: naming the other option is a
     swap, not a new task. */
  if(already && spec){
    const _tw = new Set(String(spec.n).toLowerCase().split(/[^a-z]+/));
    const _ow = new Set(String(spec.opt).toLowerCase().split(/[^a-z]+/));
    const alt = (spec.opts || []).find((o, i) => i > 0 &&
      String(o.name).toLowerCase().split(/[^a-z]+/)
        .filter(w => w.length > 3 && !_tw.has(w) && !_ow.has(w))
        .some(w => t.includes(w)));
    if(alt){
      return {multi:[_v2gAct({room, verb:'Change', conf:74, said:text,
        path:[room, spec.n, alt.name],
        op:{kind:'swap', task:spec.n, to:alt.name},
        detail:`operation change 74% \u00b7 gate pass (\u226560%) \u00b7 held for a decision `
          + `\u00b7 was "${spec.opt}" \u00b7 now "${alt.name}"`,
        state:'pending'})]};
    }
    /* Already on the group, and no option named — which is usually the
       person describing work the scope has, and occasionally work it does
       not. Saying only "already covered" decides that for them, so the
       line says what Kai thinks and the row lets them say otherwise. */
    return _v2gOffer(room, text, _v2gOwnOpt(text),
      `**${spec.n} is already on ${room}.** If this is different work I can add it in your words `
        + `\u2014 or say it a different way and I'll look again.`,
      'looks like ' + spec.n + ', which this group already has \u00b7 this would be written from your '
        + 'words, for somebody to price')
      || {multi:[{who:'kai', kind:'note', tag:'Possible duplicate', tone:'dupe', subject:spec.n,
        body:`${spec.n} is already on ${room}. The line is kept against it rather than adding a second one.`}]};
  }

  if(spec && typeof v2gLand === 'function'){
    /* How sure it is depends on how much of the spec the line named: a
       sentence that names the thing and what to do with it clears the
       gate; a passing mention does not. */
    const named = String(spec.n).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3);
    const hits = named.filter(w => t.includes(w)).length;
    const verby = /replace|repair|refinish|install|remove|new |fix|redo|rusted|broken|damaged/.test(t);
    const conf = (hits && verby) ? null : (hits ? 58 : 44);
    const row = _v2gApplied(room, spec, 0, conf, text);
    if(row.state === 'applied'){
      v2gLand(room, {silent:true, only:spec.n});
      const task = TASKS.find(x => x.room === room && x.name === spec.n);
      const shots = (typeof PHOTOS !== 'undefined' && task)
        ? PHOTOS.filter(p => p.task === task.code).length : 0;
      return {multi: [_v2gApplied(room, spec, shots, row.conf, text)]};
    }
    return {multi: [row]};
  }

  /* An exclusion: nothing to apply, and "added" would be a lie. */
  if(/(do|does|wo|is|are)n['\u2019]?t|do not|skip|exclude|leave (it )?out|not in scope|resident/.test(t)){
    if(g) g.dirty = true;
    return {multi:[{who:'kai', kind:'note', tag:'Excluded',
      body:`Kept out of ${room || 'the scope'}. It stays in the transcript, so the reason survives.`}]};
  }
  /* Something to check on site. */
  if(/check|measure|verify|confirm|square|sq ?ft|dimension/.test(t)){
    if(g) g.dirty = true;
    return {multi:[{who:'kai', kind:'note', tag:'To verify', tone:'warn',
      body:`Flagged for a field measure. Anything priced off the footage stays provisional until it is confirmed.`}]};
  }
  /* Understood, unplaceable. Two different dead ends, so two answers.

     While the scope is being written there is a template to fall back on,
     and the useful reply is not "no" — it is the three nearest things in
     it, each one addable on the spot. A miss is usually a wording gap
     rather than missing work ("the counters are shot" against a line
     called Countertops), and the fix for a wording gap is to show the
     wording. Past approval there is no template to offer from, so the
     answer stays a plain statement of what happened. */
  if(g) g.dirty = true;
  /* Every stage, not just the draft. A miss is a miss wherever you are
     standing, and "I don't know what you mean" with nothing after it is the
     one answer that leaves somebody stuck. Past approval the consequence is
     different — adding a line to a signed scope is a change order — so the
     row says that and the task is marked as one when it lands. */
  const _near = _v2gNearest(room, t);
  const _opts = _near.list.length
    ? _near.list.map((spec, i) => ({n:spec.n, opt:spec.opt,
        conf:_near.weak ? Math.max(11, 22 - i * 5) : Math.max(22, 48 - i * 9),
        op:{kind:'add', task:spec.n}}))
    /* Nothing in the template is close, so the option is their own words.
       A room with no lines left used to answer a miss with a flat no, which
       is the one reply that leaves somebody holding work the scope cannot
       hear. */
    : _v2gOwnOpt(text);
  const _hit = _v2gOffer(room, text, _opts,
    _near.list.length
      ? `**No exact match for that.** Here's the closest \u2014 add it, or say it a different way and I'll look again.`
      : `**No exact match for that.** I can add it in your words \u2014 or say it a different way and I'll look again.`,
    _near.list.length
      ? (_near.weak
          ? 'nothing in what was said matched a line \u00b7 these are the lines still open on ' + room
          : 'no line matched what was said \u00b7 nearest by wording in the ' + room + ' template')
      : 'no line in the ' + room + ' template is close \u00b7 this would be written from your words, '
        + 'for somebody to price');
  if(_hit) return _hit;
  return {multi:[{who:'kai', kind:'note', tag:'',
    body:`Can\u2019t find a line item that matched the template.`}]};
}

/* Quantity, contractor and modifier — the three fields people say out loud
   while walking. Always proposed: which task a spoken number belongs to is
   the guess, not the number. */
function _chatAttr(t, room, tasks, said){
  const last = tasks[tasks.length - 1];
  if(!last) return null;
  const mk = (label, op, conf) => _v2gAct({room, verb:'Set', conf, said: said || t,
    path:[room, last.name, label], op:Object.assign({task:last.name}, op),
    detail:`operation set ${conf}% \u00b7 gate hold (\u226560%) \u00b7 held for a decision `
      + `\u00b7 target "${last.name}" inferred from the line before it`,
    state:'pending'});
  let m = /(?:quantity|qty)\s*(?:of\s*)?(\d+|one|two|three|four|five)/.exec(t);
  if(m){
    const words = {one:1, two:2, three:3, four:4, five:5};
    const n = words[m[1]] || parseInt(m[1], 10);
    if(n) return mk(`Quantity ${n}`, {kind:'qty', value:n}, 57);
  }
  if(/resident (is )?(responsible|paying|handling)|resident responsible/.test(t))
    return mk('Resident responsible', {kind:'mod', value:'resident'}, 55);
  if(/defer|phase two|later phase|next phase/.test(t))
    return mk('Deferred', {kind:'mod', value:'deferred'}, 55);
  const gc = /(?:give it to|assign(?: it)? to|have)\s+([a-z][a-z ]{2,24}?)\s+(?:to\s+)?(?:do|take|handle)/.exec(t);
  if(gc){
    /* "give it to Apex Carpentry to do" was capturing the trailing "to",
       and a contractor is a name, so it is set back in title case rather
       than as the dictation typed it. */
    const name = gc[1].trim().replace(/\s+to$/, '')
      .split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    if(name) return mk(`Contractor ${name}`, {kind:'gc', value:name}, 52);
  }
  return null;
}

let _v2gActN = 0;
/* One shape for every action row, whatever the operation is: add a task,
   swap an option, set a field. The row carries what it would do, so Apply
   has something to run rather than the stream having to remember. */
function _v2gAct(o){
  return Object.assign({who:'kai', kind:'applied', verb:'Add', state:'applied',
                        id:'a' + (++_v2gActN)}, o);
}
function _v2gApplied(room, spec, shots, conf, said){
  const h = (typeof v2gHash === 'function') ? v2gHash(spec.n) : 7;
  conf = (conf == null) ? 88 + (h % 11) : conf;   // 88–98 unless one is forced
  const cat  = 90 + ((h >> 2) % 9);
  const cls  = String(spec.n).split(/[,:]/)[0];
  /* The gate is the rule the operation was measured against, so it is the
     one number in here worth stating twice. */
  const pass = conf >= 60;
  const det = `operation add ${conf}% \u00b7 gate ${pass ? 'pass' : 'hold'} (\u226560%)`
    + ` \u00b7 ${pass ? 'auto-applied immediately' : 'held for a decision'}`
    + ` \u00b7 catalog\u2192${cat}% "${room}: ${cls}: ${spec.opt}"`
    + (shots ? ` \u00b7 ${shots} still${shots === 1 ? '' : 's'} filed from ${(typeof v2gT === 'function') ? v2gT(spec.at) : spec.at}` : '');
  return _v2gAct({conf, verb:'Add', room, spec:spec.n,
                  state: pass ? 'applied' : 'pending',
                  op:{kind:'add', task:spec.n},
                  /* What was said is what the row is answerable for, so it
                     travels with it rather than being looked up later from
                     a transcript that may have scrolled. */
                  said: said || spec.say,
                  path:[room, spec.n, spec.opt], detail:det});
}
/* The operation is engineering output. It is there to be checked when
   something looks wrong, not read on every row. */
function v2gActWhy(btn){
  const row = btn && btn.closest ? btn.closest('.v2g-act') : null;
  if(!row) return;
  const on = row.classList.toggle('is-why');
  btn.textContent = on ? 'Hide' : 'Why';
}
/* Below the gate Kai does not act — it asks. Apply builds the task then;
   Dismiss leaves the line in the stream struck through, because what was
   declined is part of the record of the walk. */
function v2gChatDecide(room, id, verdict){
  room = room || null;
  const msgs = v2gChatFor(room);
  const m = msgs.find(x => x.id === id);
  if(!m || m.state !== 'pending') return;
  const _find = n => (typeof TASKS !== 'undefined')
    ? TASKS.find(x => x.room === room && x.name === n) : null;

  /* A duplicate is answered with merge or delete, not apply or dismiss, and
     both are real operations on the scope rather than a change of label.
     They run the same handlers the banner on the task runs, so answering it
     here and answering it there cannot drift. */
  /* Acknowledged. The row has nothing to apply — the photos are already on
     the task — so the only thing it clears is the flag. */
  if(verdict === 'seen'){
    const t = _find((m.op && m.op.task) || m.spec);
    if(t && typeof v2gNoteSeen === 'function') v2gNoteSeen(t.id);
    m.state = 'applied';
    if(typeof renderAll === 'function') renderAll();
    if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
    _v2gChatScroll();
    return;
  }

  /* Kai was wrong: these are two different pieces of work. The task is
     already written — the dupes branch built it when the line was said — so
     keeping it is clearing the question, not creating anything. */
  if(verdict === 'keepdupe'){
    const dup = _find((m.op && m.op.task) || m.spec);
    if(dup){
      if(dup._v2gDupe) dup._v2gDupe.done = 'kept';
      dup._v2gTag = null;
      if(typeof v2gLogOutcome === 'function') v2gLogOutcome(dup.id, 'Kept as its own task');
    }
    m.state = 'applied';
    m.lead = 'Added as its own task';
    if(typeof renderAll === 'function') renderAll();
    if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
    _v2gChatScroll();
    return;
  }

  if(verdict === 'merge' || verdict === 'delete'){
    const dup = _find((m.op && m.op.task) || m.spec);
    const settle = () => {
      m.state = verdict === 'merge' ? 'applied' : 'dismissed';
      m.lead = verdict === 'merge'
        ? 'Merged into ' + ((m.op && m.op.of) || 'the existing task')
        : 'Deleted';
      if(typeof renderAll === 'function') renderAll();
      if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
      _v2gChatScroll();
    };
    if(!dup){ settle(); return; }
    if(verdict === 'merge' && typeof v2gDupeMerge === 'function'){ v2gDupeMerge(dup.id); settle(); }
    /* Delete is behind a confirm, so the row waits for the answer. */
    else if(typeof v2gDupeDelete === 'function') v2gDupeDelete(dup.id, {onDone:settle});
    else settle();
    return;
  }

  if(verdict === 'apply'){
    m.state = 'applied';
    /* Each operation does its own thing to the scope. A row that could not
       say what it would do would be a button that only looks like one. */
    const op = m.op || {kind:'add', task:m.spec};
    const task = (typeof TASKS !== 'undefined' && op.task)
      ? TASKS.find(x => x.room === room && x.name === op.task) : null;
    /* No confirmation line for add or dismiss: the row itself flips to
       Added or Dismissed, and a note under it saying the same thing was the
       stream repeating itself. The field operations do get one — what they
       changed is not visible in the row. */
    if(op.kind === 'custom'){
      /* Written from what they said rather than from the template, so it
         carries no product or price — it is a line for somebody to scope,
         which is exactly what it says in the option. */
      const id = TASKS.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      const code = String(room).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()
        + '-' + String(id).padStart(2,'0') + 'K';
      const nt = {id, code, room, name:op.task, opt:'To be scoped', gc:'',
        product:'(not selected)', qty:'\u2014', rate:'\u2014', cost:'$0', pcost:'$0',
        photos:0, flags:[], mods:[], status:'not_started', desc:m.said, notes:0, options:[],
        _v2g:{say:m.said, at:0}};
      TASKS.push(nt);
      if(typeof _coMarkAdded === 'function') _coMarkAdded(nt.id);
      if(typeof v2gNoteSeen === 'function') v2gNoteSeen(nt.id);
    } else if(op.kind === 'add' && typeof v2gLand === 'function'){
      v2gLand(room, {silent:true, only:op.task});
      /* Past approval a new line is a change order, the same as one added
         by hand. Without this it arrived as an ordinary task and the rail
         gave no sign the signed scope had grown. */
      if(typeof _coMarkAdded === 'function'){
        const _t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.room === room && x.name === op.task) : null;
        if(_t) _coMarkAdded(_t.id);
      }
    } else if(op.kind === 'swap' && task){
      /* The option Kai picked is the one carrying a quantity; swapping is
         moving that pick to the other line. */
      const opts = task.options || [];
      const to = opts.find(o => o.name === op.to);
      if(to){
        opts.forEach(o => { if(o !== to) o.products = []; });
        to.products = to.products && to.products.length ? to.products : (opts[0] || {}).products || [];
        task.opt = to.name;
        if(to.cost) task.cost = to.cost;
      }
      msgs.push({who:'kai', kind:'note', tag:'Changed', body:`${op.task} is now "${op.to}".`});
    } else if(op.kind === 'qty' && task){
      task.qty = op.value + ' ea';
      msgs.push({who:'kai', kind:'note', tag:'Set', body:`${op.task} quantity ${op.value}.`});
    } else if(op.kind === 'mod' && task){
      task.mods = [op.value];
      msgs.push({who:'kai', kind:'note', tag:'Set', body:`${op.task} marked ${op.value}.`});
    } else if(op.kind === 'gc' && task){
      task.gc = op.value;
      msgs.push({who:'kai', kind:'note', tag:'Set', body:`${op.task} assigned to ${op.value}.`});
    } else if(op.kind === 'rec' && task && typeof v2gRecApply === 'function'){
      /* The suggestion the banner on the task is also offering. One
         handler, so applying it here clears it there. */
      v2gRecApply(task.id);
      m.lead = m.co ? 'Change order created' : 'Option changed';
    } else if(op.kind === 'keep'){
      /* The task is already written — Kai wrote it when the line was said.
         Applying is the manager keeping it, so there is nothing to build;
         what clears is the question, and with it the flag on the row. That
         last part was missing here and present on the task's own bar, so
         the same decision left the rail marked or unmarked depending on
         which surface you answered it from. */
      if(task){
        delete task._v2gPend;
        if(typeof v2gNoteSeen === 'function') v2gNoteSeen(task.id);
      }
    }
  } else {
    m.state = 'dismissed';
    /* Dismissing a task Kai had already written has to take it back off the
       scope. Greying the row and leaving the task in the rail was the one
       outcome that could mislead: the stream said no and the scope said yes. */
    const op = m.op || {};
    if(op.kind === 'keep'){
      const t = _find(op.task || m.spec);
      if(t && typeof TASKS !== 'undefined'){
        const i = TASKS.indexOf(t);
        if(i > -1) TASKS.splice(i, 1);
        if(typeof PHOTOS !== 'undefined' && t.code){
          PHOTOS.filter(ph => ph.task === t.code).forEach(ph => { ph.kind = 'group'; ph.task = null; });
        }
      }
    } else if(op.kind === 'rec'){
      const t = _find(op.task);
      if(t && typeof v2gRecDismiss === 'function') v2gRecDismiss(t.id);
    }
  }
  if(typeof renderAll === 'function') renderAll();
  if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
  _v2gChatScroll();
}
/* _chatQualifier is gone with the conversation. What it asked — which of
   the two options to take — is a decision, and a decision belongs on an
   action row with two buttons, not in a sentence that expects a reply. */

/* Written on one line deliberately. The markup used to be indented across
   four lines, and with pre-wrap turned on inside the bubble those newlines
   rendered — a line of empty space above and below every message, which is
   why the padding looked bigger at the top and bottom than at the sides. */
function _v2gMsgHtml(m){
  const esc_ = (typeof esc === 'function') ? esc : (x => String(x));
  /* What Kai did to the scope, as the record of the operation rather than
     as a sentence about it: the confidence it acted on, the path it filed
     the work under, and the gate it passed. This is the thing a manager
     argues with later, so it is shown the way it is stored. */
  if(m.kind === 'applied'){
    /* One line to read, one line to skim, and the operation itself behind a
       toggle. All three at once was three type treatments stacked on every
       action, and a stream of them was unreadable. */
    const st = m.state || 'applied';
    /* The lead word follows the operation: a swap that says "Added" is a
       row describing something that did not happen. */
    const _done = {Add:'Task added', Change:'Option changed', Set:'Field set', Remove:'Task removed'};
    const _ask  = {Add:'Add this task?', Change:'Change this option?', Set:'Set this field?', Remove:'Remove this task?'};
    /* Four things a progress video does to a scope, and they have to be
       told apart at a glance: a new task, a change that costs money, a
       possible duplicate, and media landing on a task that is otherwise
       unchanged. One block, four leads — a second row design per type
       would have made the stream four stacked languages. */
    const lead = m.lead ? m.lead
               : st === 'pending' ? (_ask[m.verb] || 'Apply this?')
               : st === 'dismissed' ? 'Dismissed'
               : (_done[m.verb] || 'Applied');
    /* Three parts, three weights: where it went, what it is, what was
       decided about it. All bold, the row was one long string you had to
       read end to end to find the thing it is about. */
    const pth = m.path || [];
    const path = `<span class="v2g-act-where">${esc_(pth[0] || '')}</span>`
      + `<span class="v2g-ap-sep">\u203a</span><span class="v2g-act-what">${esc_(pth[1] || '')}</span>`
      + (pth[2] ? `<span class="v2g-ap-sep">\u203a</span><span class="v2g-act-how">${esc_(pth[2])}</span>` : '');
    const low = m.conf < 60;
    /* No chip here. The lead already asks "Create a change order?", so the
       chip was the same fact twice in one row — and worse, it read as a
       label on something that exists. Nothing has been created until the
       button is pressed; the mark belongs in the navigator, on the task,
       once it is. */
    const coChip = '';
    /* Was and now, on the row that proposes it. The suggestion used to
       live only in the banner on the task, so the stream asked you to
       decide on a change it had not shown you. */
    const diff = (m.diff && m.diff.length)
      /* Old, arrow and new kept in one wrapping unit. Loose in the row,
         a long product name put the arrow at the end of one line and the
         value it points at on the next. */
      ? `<div class="v2g-act-diff">` + m.diff.map(c =>
          `<span class="v2g-act-drow"><em>${esc_(c.field)}</em>`
          + `<span class="v2g-act-dv"><s>${esc_(c.from)}</s>`
          + `<span class="v2g-ap-sep">\u2192</span><i>${esc_(c.to)}</i></span></span>`).join('')
        + `</div>`
      : '';
    /* What landed, for the rows nothing has to be decided about. */
    const got = m.got ? `<div class="v2g-act-got">${esc_(m.got)}</div>` : '';
    return `<div class="v2g-msg is-kai v2g-act is-${st}${m.utype ? ' is-' + m.utype : ''}" data-act="${m.id}">`
      + `<div class="v2g-act-top">`
        + `<span class="v2g-act-lead">${lead}</span>`
        + coChip
        /* The number is the reason the row is asking, so below the gate it
           is stated rather than initialled. */
        + (m.conf === null || m.conf === undefined ? ''
            : `<span class="v2g-act-conf${low ? ' is-low' : ''}">${esc_(m.conf)}%${low ? ' sure' : ''}</span>`)
      + `</div>`
      + `<div class="v2g-act-path">${path}</div>`
      + diff + got
      /* Why comes before the buttons: it is what the decision is made on.
         What Kai heard leads it — that is the evidence a person checks —
         and the operation follows underneath for when the words look right
         and the result does not. */
      + ((m.said || m.detail) ? `<button class="v2g-act-why" onclick="v2gActWhy(this)">Why</button>`
          + `<div class="v2g-act-det">`
            + (m.said ? `<span class="v2g-act-said">\u201c${esc_(m.said)}\u201d</span>` : '')
            + (m.detail ? `<span class="v2g-act-op">${esc_(m.detail)}</span>` : '')
          + `</div>` : '')
      /* Whatever pair this row's decision actually is. A duplicate is not
         applied or dismissed — it is merged or deleted — and labelling its
         buttons Apply/Dismiss asked the wrong question. */
      + (st === 'pending'
          ? `<div class="v2g-act-btns">`
            /* Derived, not hardcoded. Rows built before v2gCtaSet existed —
               the seeded conversation and the live template match among
               them — carry no btns of their own and were falling back to a
               literal pair, which is how Apply survived on task rows after
               the set was changed. The fallback asks the same function
               everything else does, keyed off what the row actually does. */
            + (m.btns || v2gCtaSet(m.utype || (m.verb === 'Add' ? 'new' : 'co'))).map((bt, i) =>
                `<button class="${i === 0 ? 'v2g-act-y' : 'v2g-act-n'}"
                  onclick="v2gChatDecide('${esc_(m.room || '')}','${m.id}','${bt.v}')">${esc_(bt.l)}</button>`).join('')
            + `</div>`
          : '')
      + `</div>`;
  }
  /* A still, shown as one. Told rather than shown, nobody knows which frame
     they actually kept. */
  /* Recorded, not applied. The cases where Kai understood the line but has
     nothing to do about it — an exclusion, something to verify, a possible
     duplicate, or a line it could not place. Saying nothing back to these
     reads as broken; saying it in the same weight as an action reads as if
     something happened. So: a label and the line, quietly. */
  if(m.kind === 'note'){
    /* One subject per line may be bolded, passed separately so the body
       itself is still escaped. */
    const body = m.subject
      ? esc_(m.body).replace(esc_(m.subject), `<b>${esc_(m.subject)}</b>`)
      : esc_(m.body);
    /* An untagged note drops the label entirely rather than rendering an
       empty one — the gutter is 96px wide, so an empty span left the line
       indented under nothing. */
    return `<div class="v2g-msg is-kai v2g-note2${m.tone ? ' is-' + m.tone : ''}${m.tag ? '' : ' is-bare'}">`
      + (m.tag ? `<span class="v2g-note2-t">${esc_(m.tag)}</span>` : '')
      + `<span class="v2g-note2-b">${body}</span></div>`;
  }
  /* What a run produced, closing the stream the way a person would. */
  if(m.kind === 'summary'){
    return `<div class="v2g-msg is-kai v2g-sum"><span class="v2g-sum-t">${esc_(m.tag)}</span>${esc_(m.body)}</div>`;
  }
  if(m.kind === 'work') return _v2gWorkHtml(m);
  if(m.kind === 'photo'){
    /* A small square beside the line, not a picture under it — the point is
       that a frame was kept, and which one; it is already full size in the
       reel behind the panel. */
    const bg = (typeof _photoBg === 'function') ? _photoBg({seed:m.seed}, m.seed) : 'var(--stroke)';
    return `<div class="v2g-msg is-kai v2g-shot"><span class="v2g-shot-img" style="background:${bg}"></span>`
      + `<span class="v2g-shot-t">${esc_(m.body)}<em>${esc_(m.at || '')}</em></span></div>`;
  }
  /* Kai's plain lines carry emphasis; the person's do not. Their message is
     a transcript of what they said and marking parts of it would be putting
     words in their mouth — so the asymmetry is the signal. Bodies are still
     escaped first and the markers applied to the escaped string, so nothing
     a person types can introduce markup.
       **bold**  the fact or the ask — what the line is about
       //quiet// the aside — what Kai did, as against what it wants
  */
  const _rich = txt => esc_(txt)
    /* Bold before italic, so a ** pair is consumed as one marker rather than
       read as two single ones with an empty middle. */
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\*([^*]+)\*/g, '<i>$1</i>')
    .replace(/\/\/([^/]+)\/\//g, '<span class="v2g-dim">$1</span>')
    .replace(/\u0000EG([^\u0000]+)\u0000/g, '<span class="v2g-eg">$1</span>')
    /* These two are display:block, so they already break the line. The
       newline that followed them in the source was being rendered as well
       — pre-line keeps it — which put an empty line's worth of space under
       the caption on top of its own margin. */
    .replace(/(<span class="v2g-(?:dim|eg)">[^<]*<\/span>)\n/g, '$1');
  if(m.who === 'kai'){
    /* A first line that is bold end to end is the message's heading, not a
       bolded phrase inside a sentence — it gets the size to match. Bolder
       and the same size as everything under it, it was carrying the weight
       of a heading without the authority of one. */
    const _lines = String(m.body || '').split('\n');
    const _isLead = /^\*\*[^*]+\*\*$/.test(_lines[0] || '');
    const _head = _isLead
      ? `<span class="v2g-say-lead">${esc_(_lines[0].slice(2, -2))}</span>` : '';
    /* A line that is italic end to end is the example, not an emphasised
       phrase inside a sentence — it gets its own line and a little air, so
       it reads as a sample of what to say rather than as more instruction. */
    const _body = (_isLead ? _lines.slice(1) : _lines)
      .map(l => /^\*[^*]+\*$/.test(l) ? '\u0000EG' + l.slice(1, -1) + '\u0000' : l)
      .join('\n');
    const _rest = _body;
    return `<div class="v2g-msg is-kai v2g-say">${_head}${_rich(_rest)}`
      + `${m.quote ? `<span class="v2g-msg-q">${esc_(m.quote)}</span>` : ''}</div>`;
  }
  return `<div class="v2g-msg is-${m.who}">${esc_(m.body)}${m.quote ? `<span class="v2g-msg-q">${esc_(m.quote)}</span>` : ''}</div>`;
}
function v2gChatHtml(room){
  const key = _chatKey(room);
  const msgs = v2gChatFor(room);
  const draft = V2G_CHAT_DRAFT[key] || '';
  const live = V2G_MIC === key;
  const rm = String(room || '').replace(/'/g, "\\'");
  const esc_ = (typeof esc === 'function') ? esc : (x => String(x));
  const thread = msgs.map(_v2gMsgHtml).join('')
    + '';
  return `<div class="v2g-chat">
    <!-- Opened at the end. A thread with anything already in it was
         rendering at the top, so a panel that has been talked through
         showed its oldest line and hid what just happened — the one thing
         somebody opening it is looking for. _v2gChatPaint already does
         this on every send; the first paint had no equivalent. -->
    <div class="v2g-thread" id="v2gThread" data-toend="1">${thread}</div>
    <div class="v2g-composer">
      <!-- Dictation lands here rather than sending itself: it mishears, and
           this is an instruction someone is going to act on. -->
      <textarea class="v2g-ci" id="v2gChatIn" rows="2"
        placeholder="${live ? 'Listening\u2026' : (((typeof PROJ_MODE !== 'undefined') && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout'))
          /* Same split as the opener: a draft is being written, a job is
             being reported on, and the box should ask for whichever one
             this is. */
          ? 'Tell Kai what you got done in here, and anything that changed\u2026'
          : 'Walk Kai through this room \u2014 say what needs doing and it will scope it\u2026')}"
        oninput="v2gChatDraft('${rm}', this.value)"
        onkeydown="v2gChatKey(event,'${rm}')">${esc_(draft)}</textarea>
      <div class="v2g-crow">
        <button class="v2g-cbtn${live ? ' is-live' : ''}" onclick="v2gChatMic('${rm}')">
          ${live ? '<i class="v2g-recdot2"></i>Stop listening' : `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>Talk to text`}
        </button>
        <button class="v2g-send" onclick="v2gChatSend('${rm}')" ${draft.trim() ? '' : 'disabled'}>Send</button>
      </div>
      ${live ? `<div class="v2g-chint">You can edit the message before sending.</div>` : ''}
    </div>
  </div>`;
}

function v2gChatDraft(room, v){
  V2G_CHAT_DRAFT[_chatKey(room || null)] = v;
  const b = document.querySelector('.v2g-send');
  if(b) b.disabled = !String(v || '').trim();
}
/* Enter sends, Shift+Enter breaks the line — chat rules, not document
   rules. A message here is a sentence you say out loud, not the two or
   three paragraphs a note runs to. */
function v2gChatKey(e, room){
  if(!e || e.key !== 'Enter') return;
  if(e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  v2gChatSend(room);
}
/* Runs after whatever painted the panel has handed back to the browser,
   so scrollHeight is the real one rather than zero. */
function _v2gThreadToEnd(){
  setTimeout(() => {
    const el = document.getElementById('v2gThread');
    if(el && el.dataset.toend){ el.scrollTop = el.scrollHeight; delete el.dataset.toend; }
  }, 0);
}
function _v2gChatPaint(room){
  const el = document.getElementById('v2gThread');
  if(!el){ if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel(); return; }
  const key = _chatKey(room || null);
  const esc_ = (typeof esc === 'function') ? esc : (x => String(x));
  el.innerHTML = v2gChatFor(room || null).map(_v2gMsgHtml).join('')
    + '';
  el.scrollTop = el.scrollHeight;
}
/* ── Grabbing a frame ──────────────────────────────────────────────────
   The still goes where every other still from this footage goes: the
   group's reel, stamped with the second it came from. Kai says so in the
   thread, because a picture taken silently is a picture nobody knows they
   have. */
function v2gGrabStill(){
  if(typeof POV === 'undefined' || !POV || typeof PHOTOS === 'undefined') return;
  const v = (typeof VIDEOS !== 'undefined' && typeof poVideoId !== 'undefined')
    ? VIDEOS.find(x => x.id === poVideoId) : null;
  /* On the whole-walkthrough clip the room is whichever chapter the head is
     in — the frame belongs to a room even when the player does not. */
  let room = v && !v.scope ? v.room : null;
  if(!room && typeof V2G !== 'undefined' && V2G){
    const g = V2G.groups.find(x => POV.pos >= x.start && POV.pos < x.start + x.dur);
    room = g ? g.room : null;
  }
  if(!room) return;
  const at = Math.round(POV.pos);
  PHOTOS.push(Object.assign(
    {id:_pid++, seed:600 + (v2gHash(room + 'grab' + at) % 260), room, kind:'group', task:null,
     walk:'initial', _v2gPre:true, addedAt:Date.now()},
    _v2gProv(at, room)));
  const _seed = 600 + (v2gHash(room + 'grab' + at) % 260);
  v2gChatFor(room).push({who:'kai', kind:'photo', at:(typeof v2gT === 'function') ? v2gT(at) : String(at),
    seed:_seed, body:`Photo saved to ${room}.`});
  if(typeof toast === 'function') toast('Photo saved to ' + room);
  if(typeof renderAll === 'function') renderAll();
  if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
  _v2gChatScroll();
}
function _v2gChatScroll(){
  requestAnimationFrame(() => {
    const el = document.getElementById('v2gThread');
    if(el) el.scrollTop = el.scrollHeight;
  });
}
function v2gChatSend(room){
  room = room || null;
  const key = _chatKey(room);
  const body = String(V2G_CHAT_DRAFT[key] || '').trim();
  if(!body) return;
  v2gChatFor(room).push({who:'you', body, at:Date.now()});
  V2G_CHAT_DRAFT[key] = '';
  const ta = document.getElementById('v2gChatIn');
  if(ta){ ta.value = ''; }
  const sb = document.querySelector('.v2g-send'); if(sb) sb.disabled = true;
  V2G_THINKING = key;
  const _wk = {who:'kai', kind:'work', at:Date.now()};
  v2gChatFor(room).push(_wk);
  if(typeof v2gWorkStart === 'function') v2gWorkStart(_wk);
  _v2gChatPaint(room);
  /* Long enough for the steps to be readable, short enough not to be a
     wait. Below about a second the labels flick past unread, which is the
     same as not having written them. */
  setTimeout(() => {
    const a = v2gChatAnswer(room, body);
    /* An answer can be more than one message — a receipt and the question
       that follows it are two different things to read. */
    (a.multi || [a]).forEach(one => v2gChatFor(room).push(Object.assign({who:'kai', at:Date.now()}, one)));
    V2G_THINKING = null;
    /* Ends rather than disappears: it stays in the thread above the answer
       as a collapsed line, so the working is still there to open. */
    if(typeof v2gWorkEnd === 'function') v2gWorkEnd();
    _v2gChatPaint(room);
    /* A message can change what a re-run would produce, so the rail and the
       Run button have to hear about it. */
    if(typeof renderAll === 'function') renderAll();
    if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
    /* The repaint rebuilds the thread from the top, so the newest message —
       the reason anything repainted — was landing below the fold. */
    _v2gChatScroll();
  }, 1550);
}
/* Stand-in for the microphone: the prototype has no audio, so stopping
   hands back a line someone would plausibly have said in that room. */
const V2G_DICTATION = [
  'The sink is rusted through and the faucet goes with it.',
  'Don\u2019t include the appliances \u2014 the resident is replacing those themselves.',
  'Check the backsplash square footage, I think it is closer to 32.',
  'The cabinets are salvageable, refinish rather than replace.',
  'Watch the plumbing stub on the east wall before anyone prices this.',
];
let _v2gDictN = 0;
/* Talking pauses the clip, and stopping hands it back the way it was.
   Starting is the moment that matters: you are describing what is on
   screen, and footage running on past it takes the thing you are talking
   about with it — and the still you grab next would be the wrong frame.
   Coupling it the other way (stop talking, stop the video) would make
   "say something while it plays" impossible, so watching on after you stop
   is one click of play rather than a rule. */
let _v2gWasPlaying = false;
function v2gChatMic(room){
  room = room || null;
  const key = _chatKey(room);
  if(V2G_MIC === key){
    V2G_MIC = null;
    if(_v2gWasPlaying && typeof povToggle === 'function'){ _v2gWasPlaying = false; povToggle(true); }
    const line = V2G_DICTATION[_v2gDictN++ % V2G_DICTATION.length];
    const cur = String(V2G_CHAT_DRAFT[key] || '').trim();
    V2G_CHAT_DRAFT[key] = cur ? cur + ' ' + line : line;
  } else {
    V2G_MIC = key;
    _v2gWasPlaying = !!(typeof POV !== 'undefined' && POV && POV.playing);
    if(_v2gWasPlaying && typeof povToggle === 'function') povToggle(false);
  }
  if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
  setTimeout(() => {
    const ta = document.getElementById('v2gChatIn');
    if(ta && !V2G_MIC){ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  }, 30);
}

function v2gTakesPanelHtml(room){
  if(typeof V2G_LIVE === 'undefined' || !V2G_LIVE) return '';
  const g = (typeof v2gFor === 'function') ? v2gFor(room) : null;
  if(!g || !g.takes || !g.takes.length) return '';
  const act = g.takes.find(t => t.id === g.active) || g.takes[0];
  const pc  = n => n / g.dur * 100;
  const cur = (V2G && V2G.pos) || 0;
  const rm  = String(room).replace(/'/g, "\\'");
  /* The take that came with the footage is whatever the person who shot it
     said, so it is credited to them rather than labelled generically. Their
     own recordings keep their own labels. */
  const _v = (typeof videosForGroup === 'function') ? (videosForGroup(room)[0] || null) : null;
  const fieldBy = (_v && _v.by) || 'Field agent';
  const lanes = g.takes.map(t => {
    const on = t.id === act.id;
    const lbl = t.own ? t.label : `${fieldBy} (field)`;
    return `<div class="v2g-takeblk">
      <div class="v2g-arow">
        <span class="v2g-an${on ? ' on' : ''}">${esc(lbl)}</span>
        <!-- Three different things this chip can say, and "In use" was
             doing all of them. A take Kai has read is a record of what the
             work was built from — past tense, and permanent. A take that is
             merely picked is a choice about the next run — present tense,
             and changeable. Select on the others is held back while a take
             is recording: switching takes mid-capture is not a thing to
             offer, and the row it would sit in is busy saying Recording. -->
        ${t.rec
          ? `<button class="v2g-chip rec" onclick="v2gStopTake()" title="Stop recording" aria-label="Stop recording">
               <i class="v2g-recdot"></i>Recording <em id="v2gRecLen">${v2gT(t.len || 0)}</em>
               <b class="v2g-stopword">Stop</b></button>`
          : t.used ? `<span class="v2g-chip read" title="Kai built this group's tasks from this recording">Read by Kai</span>`
          : on ? `<span class="v2g-chip on" title="The recording Kai will read on the next run">Selected</span>`
          : V2G.rec && V2G.rec.room === room ? ''
          : `<button class="v2g-chip" onclick="v2gUse('${rm}','${t.id}')">Select</button>`}
        ${on && V2G.sel && V2G.sel.room === room && !V2G.rec
          ? `<button class="v2g-lnk" onclick="v2gRec('${rm}')">Record</button>
             <button class="v2g-lnk" onclick="v2gClearSel()">Clear</button>` : ''}
        <!-- No delete on the field recording (never had one) and none on a
             take a run has read: the work cites it. -->
        ${(t.own && !t.rec && !t.used)
          ? `<button class="v2g-tdel" style="margin-left:auto" onclick="v2gDropTake('${rm}','${t.id}')" title="Delete this recording" aria-label="Delete this recording">
               <svg viewBox="0 0 16 16"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.6 6.5v5M9.4 6.5v5"
                 fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>` : ''}
      </div>
      <div class="v2g-lane${on ? '' : ' off'}${t.rec ? ' isrec' : ''}" ${(on && !t.rec) ? `data-room="${esc(room)}" onmousedown="v2gLaneDown(event,'${rm}')"` : ''}>
        ${t.rec ? '<span class="v2g-fill" style="width:0"></span>' : ''}
        ${(on && !t.rec) ? `<span class="v2g-prog" style="width:${Math.min(100, cur / g.dur * 100)}%"></span>` : ''}
        <span class="v2g-wv">${v2gWave(t.id, 300, k => {
          const tt = k / 300 * g.dur;
          return t.patches.some(p => tt >= p.start && tt <= p.start + p.dur) ? 'gone' : '';
        })}</span>
        ${t.patches.map(p => `<div class="v2g-over" style="left:${pc(p.start)}%;width:${pc(p.dur)}%">
          <span class="v2g-wv">${v2gWave(p.id, 70)}</span></div>`).join('')}
        ${(on && V2G.sel && V2G.sel.room === room && !t.rec) ? `<span class="v2g-sel" style="left:${pc(V2G.sel.a)}%;width:${pc(V2G.sel.b - V2G.sel.a)}%"></span>` : ''}
        ${(on && !t.rec) ? `<span class="v2g-ph" style="left:${Math.min(100, cur / g.dur * 100)}%"></span>` : ''}
      </div>
      ${on ? `<div class="v2g-times">
        <span>${v2gT(g.start)}</span>
        ${V2G.sel && V2G.sel.room === room ? `<span class="v2g-selt" style="left:${pc(V2G.sel.a)}%">${v2gT(g.start + V2G.sel.a)}</span>
          <span class="v2g-selt" style="left:${pc(V2G.sel.b)}%">${v2gT(g.start + V2G.sel.b)}</span>` : ''}
        <span>${v2gT(g.start + g.dur)}</span>
      </div>` : ''}
    </div>`;
  }).join('');

  /* Run is not in this section any more — it sits in the tray's pinned
     footer, where it stays reachable whether or not the audio section
     happens to be open. */
  return `<div class="v2g-wb">
    <div class="v2g-aud">${lanes}</div>
    <div class="v2g-wb-ft">
      <!-- No state readout here. The lane's own chip already says
           RECORDING 0:03 while a take runs, and saving is reported beside
           the Run button at the foot of the panel — the thing it gates. -->
      <button class="v2g-wb-new" onclick="v2gNewTake('${rm}')">Record new audio</button>
    </div>
  </div>`;
}

/* ── the module ──
   Retired. Everything it held has moved: the footage to the group's reel,
   the takes and the recording to the fullsize video view, and the run to
   the group header. Kept only because the helpers below it — the frame
   picker, the take lanes, the landing passes — are still what the new
   surfaces call. */
function v2gModuleHtml(room, task){
  if(!V2G_ON) return '';
  /* No walkthrough, no module. The reel is complete on its own — photos can
     always be added by hand, and a video player with nothing in it would
     read as broken. */
  if(typeof V2G_LIVE === 'undefined' || !V2G_LIVE) return '';
  v2gInit();
  const scope = !room && !task;
  const g = task ? v2gFor(task.room) : (scope ? null : v2gFor(room));
  if(!scope && !g) return '';
  const key = task ? ('t' + task.id) : (scope ? '__scope' : room);
  const min = !!V2G_MIN[key];
  const dur = scope ? V2G.total : g.dur;
  const base = scope ? 0 : g.start;
  const cur = V2G.pos;
  /* Which walkthrough this is, and when — the section header above already
     says it is media, so repeating that here was two labels competing. The
     runtime came off; nothing acts on it. */
  const _w = (typeof walkFor === 'function') ? walkFor((g && g.walkId) || 'initial') : null;
  /* A second upload while the scope is still in draft is not a later walk —
     it is more of the same one. So it numbers rather than renames. */
  const _wn = (g && g.past > 1) ? ' ' + g.past : '';
  const _wl = ((_w && _w.label) || 'Initial walk') + _wn;
  const _date = (_w && _w.date) || '';
  const title = _wl;
  const meta  = task
    ? `${esc(task.room)} · ${v2gT((task._v2g && task._v2g.at) || g.start)}`
    : scope
      ? `${V2G.groups.length} groups · ${_date}`
      : _date;

  const stage = `<div class="v2g-stage">
    <span class="v2g-stage-i" style="background:${v2gShot(key + Math.floor(cur/9))}"></span>
    <button class="v2g-play${V2G.playing?' on':''}" onclick="v2gPlay('${key}')" aria-label="Play">
      ${V2G.playing
        ? '<svg viewBox="0 0 24 24"><rect x="7" y="5" width="3.6" height="14"/><rect x="13.4" y="5" width="3.6" height="14"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M8 5.2l11 6.8-11 6.8z"/></svg>'}
    </button>
    <span class="v2g-time">${v2gT(base + Math.min(cur, dur))} / ${v2gT(V2G.total)}</span>
  </div>`;

  let body;
  if(task){
    /* The whole group's footage, parked where this task came from. It plays
       through the rest of the group like anywhere else — the only difference
       is where it starts and a marker showing this task's moment. */
    const at = (task._v2g && task._v2g.at) || g.start;
    const span = v2gTaskSpan(g, task);
    const rel = span.a;
    const pos = (V2G.pos > 0 ? V2G.pos : rel);
    body = `<div class="v2g-stage">
      <span class="v2g-stage-i" style="background:${v2gShot(g.room + Math.floor(pos/9))}"></span>
      <button class="v2g-play${V2G.playing?' on':''}" onclick="v2gPlayAt('${g.room}',${span.a},${span.b})" aria-label="Play">
        ${V2G.playing
          ? '<svg viewBox="0 0 24 24"><rect x="7" y="5" width="3.6" height="14"/><rect x="13.4" y="5" width="3.6" height="14"/></svg>'
          : '<svg viewBox="0 0 24 24"><path d="M8 5.2l11 6.8-11 6.8z"/></svg>'}
      </button>
      <span class="v2g-time">${v2gT(g.start + Math.min(pos, g.dur))} / ${v2gT(V2G.total)}</span>
    </div>
    ${V2G.tpanel === 'frames' ? `<div class="v2g-aud">${v2gPickHtml(g, task)}</div>` : ''}
    <div class="v2g-run">
      <span class="v2g-segset">
      ${g.state === 'done' ? `<button class="v2g-tog${V2G.tpanel==='frames'?' on':''}" onclick="v2gTPanel('frames','${g.room}',${task.id})">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 5.5h2.5L5.6 4h4.8l1.1 1.5H14v7H2z"/><circle cx="8" cy="9" r="2.4"/></svg>Pull frames</button>` : ''}
      </span>
      ${(V2G.tpanel === 'frames' && V2G.pick && V2G.pick.sel.size)
        ? `<span class="v2g-an on">${V2G.pick.sel.size} selected</span><span class="v2g-meta">Drag and drop</span>`
        : `<span class="v2g-meta">${
            V2G.tpanel === 'frames' ? 'Tap to select, then drag onto a group or task' : ''}</span>`}
      <span class="v2g-sp"></span>
    </div>
`;
  } else if(scope){
    /* Scope level shows how the uploads were split against the groups —
       the first Kai pass, and the place to catch a room assigned wrong. */
    body = stage + `<div class="v2g-aud">
      <div class="v2g-strip">
        <div class="v2g-strip-in" style="width:${Math.max(100, V2G.groups.length * 11)}%">
          ${V2G.groups.map(x => `<button class="v2g-seg${x.state==='done'?' done':''}" style="left:${x.start/V2G.total*100}%;width:${x.dur/V2G.total*100}%;background:${v2gShot(x.room)}"
              onclick="selectGroup('${String(x.room).replace(/'/g, "\\'")}')" title="${esc(x.room)} · ${v2gT(x.dur)}${x.state==='done'?' · done':''}">
              <span class="v2g-seg-n">${esc(x.room)}</span>
            </button>`).join('')}
        </div>
      </div>
    </div>`;
  } else {
    const act = g.takes.find(t => t.id === g.active) || g.takes[0];
    const pc = n => n/g.dur*100;
    const lanes = g.takes.map(t => {
      const on = t.id === act.id;
      return `<div>
        <div class="v2g-arow">
          <span class="v2g-an${on?' on':''}">${esc(t.label)}</span>
          ${t.rec ? `<button class="v2g-chip rec" onclick="v2gStopTake()" title="Stop recording" aria-label="Stop recording">
                       <i class="v2g-recdot"></i>Recording <em id="v2gRecLen">${v2gT(t.len || 0)}</em>
                       <b class="v2g-stopword">Stop</b></button>`
                   : t.used ? '<span class="v2g-chip read">Read by Kai</span>'
                   : on ? '<span class="v2g-chip on">Selected</span>'
                   : V2G.rec && V2G.rec.room===room ? ''
                        : `<button class="v2g-chip" onclick="v2gUse('${room}','${t.id}')">Select</button>`}
          ${on && V2G.sel && V2G.sel.room===room && !V2G.rec
            ? `<button class="v2g-lnk" onclick="v2gRec('${room}')">Record</button>
               <button class="v2g-lnk" onclick="v2gClearSel()">Clear</button>` : ''}
          ${(t.own && !t.rec && !t.used)
            ? `<button class="v2g-tdel" style="margin-left:auto" onclick="v2gDropTake('${room}','${t.id}')" title="Delete this recording" aria-label="Delete this recording">
                 <svg viewBox="0 0 16 16"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.6 6.5v5M9.4 6.5v5"
                   fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>` : ''}
        </div>
        <div class="v2g-lane${on?'':' off'}${t.rec?' isrec':''}" ${(on && !t.rec)?`data-room="${room}" onmousedown="v2gLaneDown(event,'${room}')"`:''}>
          ${t.rec ? '<span class="v2g-fill" style="width:0"></span>' : ''}
          ${(on && !t.rec)?`<span class="v2g-prog" style="width:${Math.min(100,cur/g.dur*100)}%"></span>`:''}
          <span class="v2g-wv">${v2gWave(t.id, 300, k => {
            const tt = k/300*g.dur;
            return t.patches.some(p => tt>=p.start && tt<=p.start+p.dur) ? 'gone' : '';
          })}</span>
          ${t.patches.map(p => `<div class="v2g-over" style="left:${pc(p.start)}%;width:${pc(p.dur)}%">
            <span class="v2g-wv">${v2gWave(p.id, 70)}</span></div>`).join('')}
          ${(on && V2G.sel && V2G.sel.room===room && !t.rec) ? `<span class="v2g-sel" style="left:${pc(V2G.sel.a)}%;width:${pc(V2G.sel.b-V2G.sel.a)}%"></span>` : ''}
          ${(on && !t.rec)?`<span class="v2g-ph" style="left:${Math.min(100,cur/g.dur*100)}%"></span>`:''}
        </div>
        ${on?`<div class="v2g-times">
          <span>${v2gT(g.start)}</span>
          ${V2G.sel && V2G.sel.room===room ? `<span class="v2g-selt" style="left:${pc(V2G.sel.a)}%">${v2gT(g.start+V2G.sel.a)}</span>
            <span class="v2g-selt" style="left:${pc(V2G.sel.b)}%">${v2gT(g.start+V2G.sel.b)}</span>` : ''}
          <span>${v2gT(g.start+g.dur)}</span>
        </div>`:''}
      </div>`;
    }).join('');

    /* Adding footage lives in the header now, so this row is only ever the
       state of the run itself. */
    const run = g.state === 'running'
      ? `<span class="v2g-sp"></span><span class="v2g-spin">${V2G_MARK}</span><span class="v2g-note">Kai is analyzing ${esc(room)}</span>`
      : g.state === 'done'
        ? '<span class="v2g-sp"></span>'
        : `<span class="v2g-sp"></span>
           <span class="v2g-info" tabindex="0" role="note">${V2G_INFO}
             <span class="v2g-tip">Kai builds tasks from what was said.</span></span>
           `;

    /* Audio and frames are the two things you can open over the footage.
       One at a time, and after a run neither — the track is reference by
       then, and leaving it open costs a couple of hundred pixels for
       something nobody is editing. */
    /* Before a run, reviewing the audio is the job — no toggle, it is just
       open. Afterwards it becomes one of two things you can pull up over
       the footage, and neither is open by default. */
    /* Before a run, reviewing the audio is the job — no toggle, the track
       is simply there, and the actions sit under it because they act on it.
       Afterwards audio becomes one of two panels you can pull up over the
       footage, so the toggles lead and neither panel is open. */
    const pre = g.state === 'todo';
    const panel = pre ? 'audio' : (g.panel === 'frames' ? 'frames' : (g.panel === undefined && g.state === 'done' ? 'frames' : null));
    /* Before a run the track is the only thing in the module, so it needs
       no label. Once it is one of two panels, it says what it is for. */
    const audioPanel = panel === 'audio' ? `<div class="v2g-aud">${lanes}</div>` : '';
    const framesPanel = panel === 'frames' ? `<div class="v2g-aud">${v2gPickHtml(g, null)}</div>` : '';
    body = pre
      ? stage + audioPanel + `
        <div class="v2g-run">
          <button class="v2g-btn ghost" onclick="v2gNewTake('${room}')">Record new audio</button>
          ${run}
        </div>`
      : g.state === 'running'
        ? stage + `<div class="v2g-run">${run}</div>`
      /* Read already, so pulling stills is what this footage is still good
         for — that leads and opens. The audio stays reachable as the record
         of what was said, but recording over it would tell Kai nothing new
         about a group it has already read. */
      : stage + audioPanel + framesPanel + `
        <div class="v2g-run">
          <span class="v2g-segset">
          ${g.state === 'done' ? `<button class="v2g-tog${panel==='frames'?' on':''}" onclick="v2gPanel('${room}','frames')">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M2 5.5h2.5L5.6 4h4.8l1.1 1.5H14v7H2z"/><circle cx="8" cy="9" r="2.4"/></svg>Pull frames</button>` : ''}
          </span>
          ${(panel === 'frames' && V2G.pick && V2G.pick.sel.size)
            ? `<span class="v2g-an on">${V2G.pick.sel.size} selected</span><span class="v2g-meta">Drag and drop</span>`
            : `<span class="v2g-meta">${
                panel === 'frames' ? 'Tap to select, then drag onto a group or task' : ''}</span>`}
          <span class="v2g-sp"></span>
          ${run}
        </div>`;
  }

  return `<div class="v2g${min?' min':''}" id="v2g-${esc(key)}">
      <div class="v2g-hd" onclick="v2gToggle('${key}')">
        <svg class="v2g-hd-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M1.5 4.5h9v7h-9z"/><path d="M10.5 8l4-2.5v5z"/></svg>
        <span class="v2g-t">${title}</span>
        ${meta ? `<span class="v2g-meta">&bull; ${meta}</span>` : ''}
        <span class="v2g-sp"></span>
        ${!scope && g.state==='running' ? `<span class="v2g-spin">${V2G_MARK}</span>` : ''}
        <span class="v2g-car"><svg viewBox="0 0 12 12"><path d="M3 4.5L6 7.5l3-3"/></svg></span>
      </div>
      <div class="v2g-body">${body}</div>
    </div>`;
}

function v2gToggle(key){ V2G_MIN[key] = !V2G_MIN[key]; if(typeof renderAll==='function') renderAll(); }
function v2gUse(room,id){ const g=v2gFor(room); if(g){ g.active=id; g.dirty=true; } V2G.sel=null; if(typeof renderAll==='function') renderAll(); }
function v2gNewTake(room){
  const g=v2gFor(room);
  const n=g.takes.filter(t=>t.own).length+1;
  /* Whoever is holding the scope, not a name from the seed — a take you
     just recorded came from you, and it read as somebody else's. */
  const who=(typeof ME!=='undefined'&&ME&&ME.name) ? ME.name
          : (typeof _pmMe==='function') ? _pmMe() : 'Field Agent';
  const t={id:v2gId(), label:who+(n>1?' · '+n:''), own:true, patches:[], rec:true, len:0};
  g.takes.unshift(t); g.active=t.id; V2G.sel=null;
  g.dirty = true;
  V2G.rec = {room, take:t.id};
  if(typeof renderAll==='function') renderAll();
  /* It fills in as it runs, so the take's length is however long they
     talked rather than a fixed animation that ends on its own. */
  clearInterval(V2G.recTimer);
  V2G.recTimer = setInterval(() => {
    t.len += 0.1;
    const pct = Math.min(100, t.len / g.dur * 100);
    const lane = document.querySelector('.v2g-lane.isrec');
    if(lane){
      lane.style.setProperty('--fill', pct + '%');
      const el = lane.querySelector('.v2g-fill');
      if(el) el.style.width = pct + '%';
    }
    const lbl = document.getElementById('v2gRecLen');
    if(lbl) lbl.textContent = v2gT(t.len);
    if(t.len >= g.dur) v2gStopTake();
  }, 100);
}
/* ── Keeping the open video view in step ───────────────────────────────
   The take controls live in the fullsize view now, and renderAll only
   rebuilds the editor behind it — so recording, stopping, switching or
   deleting a take changed the data and left the panel showing the old
   state. Repainting the open video is the piece that was missing when the
   workbench moved out of the editor. */
function v2gRepaintVideoPanel(){
  const open = (typeof poVideoId !== 'undefined' && poVideoId !== null)
            || (typeof pmVideo   !== 'undefined' && pmVideo   !== null);
  if(!open) return;
  const id = (typeof pmVideo !== 'undefined' && pmVideo !== null) ? pmVideo : poVideoId;
  const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === id) : null;
  if(!v) return;
  if(typeof _poRenderVideoRight === 'function') _poRenderVideoRight(v);
  /* The left pane is rebuilt only when what it shows has actually changed.
     Repainting it on every tick of a recording would rebuild the hero and
     lose the strip's scroll position; never repainting it meant a run that
     produced fifteen stills left the strip empty until the video was closed
     and reopened. Comparing the count is what separates the two. */
  const n = (typeof stillsForVideo === 'function') ? stillsForVideo(v.id).length : 0;
  if(n !== V2G._shownStills){
    /* A run finishing is exactly when attention moves off the audio and onto
       what came back, so the tray follows: results open, audio folds away.
       Only on the transition into having stills — never on a repaint that
       happens to arrive while someone has deliberately opened something. */
    /* The tray no longer has a stills section to swap to — there is one
       thing under the video, and it stays open. */
    V2G._shownStills = n;
    if(typeof _poRenderVideoLeft === 'function') _poRenderVideoLeft(v);
  }
  /* Every repaint rebuilds the thread from the top, so the end of the
     conversation — the part anyone is reading — has to be put back. */
  if(typeof _v2gChatScroll === 'function') _v2gChatScroll();
}

function v2gStopTake(){
  clearInterval(V2G.recTimer);
  if(V2G.rec){
    const g = v2gFor(V2G.rec.room);
    const t = g && g.takes.find(x => x.id === V2G.rec.take);
    if(t) t.rec = false;
    const room = V2G.rec.room;
    V2G.rec = null;
    /* A take exists locally the moment you stop, but Kai reads what has
       been uploaded — running against a take still in flight would read
       the previous audio and look like the recording was ignored. The
       group saves first, and Run waits for it. */
    v2gSaveTake(room);
  }
  if(typeof renderAll==='function') renderAll();
}
/* Upload progress per group, so the audio section can say how far along it
   is — and, briefly, that it finished. Without the second state the readout
   simply vanished and Run woke up for no visible reason. */
let V2G_SAVING = {};
let V2G_SAVED = {};
function v2gSaveTake(room){
  V2G_SAVING[room] = 0;
  delete V2G_SAVED[room];
  const tick = setInterval(() => {
    V2G_SAVING[room] = Math.min(100, (V2G_SAVING[room] || 0) + 8 + Math.random() * 10);
    if(V2G_SAVING[room] >= 100){
      clearInterval(tick);
      delete V2G_SAVING[room];
      V2G_SAVED[room] = true;
      setTimeout(() => {
        delete V2G_SAVED[room];
        if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
        if(typeof renderAll === 'function') renderAll();
      }, 2400);
    }
    if(typeof v2gRepaintVideoPanel === 'function') v2gRepaintVideoPanel();
    if(typeof renderAll === 'function') renderAll();
  }, 220);
}
function v2gSavingPct(room){
  const v = V2G_SAVING[room];
  return (v === undefined) ? null : Math.round(v);
}
function v2gJustSaved(room){ return !!V2G_SAVED[room]; }
/* One answer for "can Kai read this group's audio yet" — a take still
   recording and a take still uploading are both cases where a run would
   read the previous audio and look like the recording was ignored. */
function v2gAudioBusy(room){
  /* Nothing to wait for. Audio is no longer edited in the panel — the
     clip's own track is what it is, and what the user adds is a message in
     the chat, which needs no upload before a run can read it. Kept as the
     one place that answers the question, so the two Run buttons and
     v2gRun still agree. */
  return null;
}
function v2gDropTake(room,id){
  const g=v2gFor(room);
  /* Last gate, matching the hidden button: a take a run has read is what
     the tasks, notes and stills point back to. */
  const t0 = g.takes.find(t => t.id === id);
  if(t0 && (t0.used || !t0.own)){
    if(typeof toast === 'function') toast('Kai already read this audio — it cannot be deleted');
    return;
  }
  g.takes=g.takes.filter(t=>t.id!==id);
  if(g.active===id) g.active=g.takes[0].id;
  if(typeof renderAll==='function') renderAll();
}
/* Pulling stills. Rather than taking one frame at a time off the head, the
   group's footage is offered as a row of moments: pick several by eye, then
   say where they go. */
/* Where a task's stretch of footage begins and ends: from its own moment to
   the next task's, or to the end of the group. */
function v2gTaskSpan(g, task){
  const at = (task._v2g && task._v2g.at) || g.start;
  const rel = Math.max(0, at - g.start);
  const later = TASKS.filter(t => t.room === g.room && t._v2g && t._v2g.at > at)
                     .map(t => t._v2g.at - g.start).sort((a,b) => a - b);
  return {a: rel, b: later.length ? later[0] : g.dur};
}
/* Whether a still from this moment is already in the reel, so the strip
   does not offer the same frame twice without saying so. */
function v2gPulled(g, at){
  if(typeof PHOTOS === 'undefined') return false;
  const abs = g.start + at;
  return PHOTOS.some(p => p.room === g.room && p._v2gAt != null && Math.abs(p._v2gAt - abs) <= 4);
}
function v2gCandidates(g){
  const n = 14, out = [];
  for(let i=0;i<n;i++) out.push({at: Math.round(g.dur * (i + 0.5) / n)});
  return out;
}
/* The strip of moments, wherever it is opened from. On a task page it knows
   which task you are on, so "this task" is one click and the searchable list
   covers the rest. */
function v2gPickHtml(g, task){
  if(!V2G.pick || V2G.pick.room !== g.room) return '';
  const cand = v2gCandidates(g);
  const n = V2G.pick.sel.size;
  const q = (V2G.pick.q || '').toLowerCase();
  const hits = (typeof TASKS !== 'undefined' ? TASKS.filter(x => x.room === g.room) : [])
    .filter(x => !task || x.id !== task.id)
    .filter(x => !q || x.name.toLowerCase().includes(q));
  return `<div class="v2g-pick">
    <div class="v2g-pickstrip">
      ${cand.map(c => `<button class="v2g-cand${V2G.pick.sel.has(c.at)?' on':''}${v2gPulled(g, c.at)?' used':''}" onclick="v2gPickTap(${c.at})"
        draggable="${V2G.pick.sel.has(c.at) ? 'true' : 'false'}" ondragstart="v2gDragStart(event,${c.at})" ondragend="v2gDragEnd()">
        <span class="v2g-cand-i" style="background:${v2gShot(g.room + 'c' + c.at)}"></span>
        <span class="v2g-cand-t">${v2gT(g.start + c.at)}</span>
        ${v2gPulled(g, c.at) ? '<span class="v2g-cand-used">In reel</span>' : ''}
        <span class="v2g-cand-ck"><svg viewBox="0 0 14 14"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </button>`).join('')}
    </div>
  </div>`;
}

function v2gPickOpen(room, taskId){
  if(V2G.pick && V2G.pick.room === room){ v2gPickClose(); return; }
  V2G.pick = {room, sel:new Set(), menu:false, q:'', task:taskId || null};
  V2G.playing = false; clearInterval(V2G.timer);
  if(typeof renderAll === 'function') renderAll();
}
/* Dragging the picked moments onto the rail. The rail is already the map of
   the scope, so dropping on it says where a still belongs without a second
   list to read. */
let V2G_DRAG = null;      // moments picked off the footage
let V2G_PDRAG = null;     // photos already in the reel
const V2G_PSEL = new Set();
function v2gPhotoClick(e, id){
  /* Plain click still opens the photo. Shift or cmd gathers a selection to
     drag, so the ordinary path is untouched. */
  if(e.shiftKey || e.metaKey || e.ctrlKey){
    e.preventDefault(); e.stopPropagation();
    V2G_PSEL.has(id) ? V2G_PSEL.delete(id) : V2G_PSEL.add(id);
    if(typeof renderAll === 'function') renderAll();
    return;
  }
  if(V2G_PSEL.size){ V2G_PSEL.clear(); if(typeof renderAll === 'function') renderAll(); }
  if(typeof openGalleryPhoto === 'function') openGalleryPhoto(id);
}
function v2gPhotoDrag(e){
  if(!V2G_PSEL.size) return;
  V2G_PDRAG = [...V2G_PSEL];
  try{ e.dataTransfer.setData('text/plain', 'v2gp'); e.dataTransfer.effectAllowed = 'move'; }catch(x){}
}
/* Moving a photo that already exists rather than making a new one — it
   leaves where it was and lands where it was dropped. */
function v2gMovePhotos(ids, destRoom, task){
  let n = 0;
  ids.forEach(id => {
    const p = PHOTOS.find(x => x.id === id);
    if(!p) return;
    if(p.task){
      const old = TASKS.find(t => t.code === p.task);
      if(old) old.photos = Math.max(0, (old.photos || 1) - 1);
    }
    p.room = task ? task.room : destRoom;
    p.kind = task ? 'task' : 'group';
    p.task = task ? task.code : null;
    n++;
  });
  if(task) task.photos = (task.photos || 0) + n;
  return n;
}
function v2gDragStart(e, at){
  if(!V2G.pick || !V2G.pick.sel.has(at)) return;
  V2G_DRAG = {room: V2G.pick.room, ats: [...V2G.pick.sel]};
  try{ e.dataTransfer.setData('text/plain', 'v2g'); e.dataTransfer.effectAllowed = 'copy'; }catch(x){}
}
function v2gDragEnd(){
  V2G_DRAG = null; V2G_PDRAG = null;
  document.querySelectorAll('.v2g-drop').forEach(el => el.classList.remove('v2g-drop'));
}
let _v2gOpenT = null;
function v2gOver(e, el, kind, id){
  if(MEDIA_DRAG){
    const d = _mdDestFor(kind, id);
    if(!d || _mdSameDest(d)) return;
    e.preventDefault();
    try{ e.dataTransfer.dropEffect = 'copy'; }catch(x){}
    el.classList.add('v2g-drop');
    return;
  }
  if(!V2G_DRAG && !V2G_PDRAG) return;
  e.preventDefault();
  try{ e.dataTransfer.dropEffect = 'copy'; }catch(x){}
  el.classList.add('v2g-drop');
  /* Hovering a shut group opens it, so its tasks and its New task row
     become targets without letting go of what you are carrying. */
  if(kind === 'group'){
    const grp = el.closest('.grp');
    if(grp && grp.classList.contains('collapsed') && !_v2gOpenT){
      _v2gOpenT = setTimeout(() => {
        _v2gOpenT = null;
        if(!V2G_DRAG) return;
        grp.classList.remove('collapsed');
        if(typeof collapsedGrps !== 'undefined' && collapsedGrps) collapsedGrps.delete(String(id));
      }, 450);
    }
  }
}
function v2gOut(el){ el.classList.remove('v2g-drop'); clearTimeout(_v2gOpenT); _v2gOpenT = null; }
function v2gDrop(e, kind, id){
  e.preventDefault(); e.stopPropagation();
  clearTimeout(_v2gOpenT); _v2gOpenT = null;
  if(MEDIA_DRAG){
    document.querySelectorAll('.v2g-drop').forEach(el => el.classList.remove('v2g-drop'));
    const d = _mdDestFor(kind, id);
    if(d) mdAsk(e, d, _mdDestLabel(kind, id));
    return;
  }
  const pd = V2G_PDRAG;
  if(pd && pd.length){
    v2gDragEnd();
    let t = null, room = String(id);
    if(kind === 'task'){ t = TASKS.find(x => x.id === id); room = t ? t.room : room; }
    if(kind === 'new'){
      const nid = TASKS.reduce((m,x) => Math.max(m, x.id), 0) + 1;
      const code = room.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() + '-' + String(nid).padStart(2,'0') + 'F';
      t = {id:nid, code, room, name:'New task', opt:'To be scoped', gc:null,
        product:'(not selected)', qty:'—', rate:'—', cost:'$0', pcost:'$0',
        photos:0, flags:[], mods:[], status:'not_started', desc:'', notes:0, options:[]};
      TASKS.push(t);
    }
    const n = v2gMovePhotos(pd, room, t);
    V2G_PSEL.clear();
    if(typeof renderAll === 'function') renderAll();
    if(kind === 'new' && t && typeof selectTask === 'function') selectTask(t.id);
    if(typeof toast === 'function') toast(n + (n===1?' photo moved to ':' photos moved to ') + (t ? t.name : room));
    return;
  }
  const d = V2G_DRAG; v2gDragEnd();
  if(!d || !d.ats.length) return;
  if(kind === 'task'){ const t = TASKS.find(x => x.id === id); v2gPickTo(id, t ? t.room : d.room); return; }
  if(kind === 'new'){ v2gPickNew(String(id)); return; }
  v2gPickTo(null, String(id));
}

function v2gPickClose(){
  V2G.pick = null;
  if(V2G) V2G.groups.forEach(x => { if(x.panel === 'frames') x.panel = null; });
  if(typeof renderAll === 'function') renderAll();
}
/* The task page has the same pair. Its own state, because a task is not a
   group and should not inherit whatever the group page was left showing. */
function v2gTPanel(which, room, taskId){
  V2G.tpanel = (which === 'video' || V2G.tpanel === which) ? null : which;
  if(V2G.tpanel === 'frames' && room){
    if(!V2G.pick || V2G.pick.room !== room) V2G.pick = {room, sel:new Set(), menu:false, q:'', task:taskId || null};
  } else if(which === 'frames'){
    V2G.pick = null;
  }
  if(typeof renderAll === 'function') renderAll();
}

/* One panel at a time, or none. Clicking the open one shuts it. */
function v2gPanel(room, which){
  const g = v2gFor(room);
  if(!g) return;
  const cur = (g.panel === undefined) ? (g.state === 'todo' ? 'audio' : (g.state === 'done' ? 'frames' : null)) : g.panel;
  g.panel = (which === 'video' || cur === which) ? null : which;
  if(g.panel === 'frames'){
    if(!V2G.pick || V2G.pick.room !== room) V2G.pick = {room, sel:new Set(), menu:false, q:'', task:null};
  } else {
    V2G.pick = null;
  }
  if(typeof renderAll === 'function') renderAll();
}
function v2gPickMenu(){
  if(!V2G.pick) return;
  V2G.pick.menu = !V2G.pick.menu;
  if(typeof renderAll === 'function') renderAll();
  const el = document.getElementById('v2gSearch');
  if(el) el.focus();
}
/* Typing filters the list in place — re-rendering the panel would take the
   focus out of the field on every keystroke. */
function v2gPickQuery(v){
  if(!V2G.pick) return;
  V2G.pick.q = v || '';
  const q = V2G.pick.q.toLowerCase();
  const list = document.querySelector('.v2g-tasklist');
  if(!list) return;
  const hits = TASKS.filter(x => x.room === V2G.pick.room)
    .filter(x => !V2G.pick.task || x.id !== V2G.pick.task)
    .filter(x => !q || x.name.toLowerCase().includes(q));
  list.innerHTML = hits.length
    ? hits.map(x => `<button class="v2g-taskrow" onclick="v2gPickTo(${x.id})">
        <span>${esc(x.name)}</span><em>${esc(x.cost || '')}</em></button>`).join('')
    : '<span class="v2g-meta" style="padding:8px 10px">No task matches</span>';
}
function v2gPickTap(at){
  if(!V2G.pick) return;
  V2G.pick.sel.has(at) ? V2G.pick.sel.delete(at) : V2G.pick.sel.add(at);
  V2G.pos = at;                       // and move the player there
  if(typeof renderAll === 'function') renderAll();
}
/* The moments come from one group's footage but can be filed against any
   group — srcRoom is where they were filmed, destRoom is where they land. */
function _v2gMakeStills(srcRoom, destRoom, ats, task){
  const g = v2gFor(srcRoom), out = [];
  ats.forEach(at => {
    const id = _pid++;
    PHOTOS.push(Object.assign({id, seed:400 + v2gHash(srcRoom + at) % 300, room: destRoom,
      kind: task ? 'task' : 'group', task: task ? task.code : null, walk:'initial',
      addedAt: Date.now()},
      _v2gProv(g.start + at, srcRoom)));
    out.push(id);
  });
  if(task) task.photos = (task.photos || 0) + out.length;
  return out;
}
function v2gPickTo(taskId, destRoom){
  if(!V2G.pick || !V2G.pick.sel.size) return;
  const room = V2G.pick.room;
  const t = (taskId == null) ? null : TASKS.find(x => x.id === taskId);
  const n = V2G.pick.sel.size;
  _v2gMakeStills(room, destRoom || (t ? t.room : room), [...V2G.pick.sel], t);
  V2G.pick.sel.clear(); V2G.pick.menu = false; V2G.pick.q = '';
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(n + (n===1?' still added to ':' stills added to ') + (t ? t.name : ((destRoom || room) + ' photos')));
}
function v2gPickNew(room){
  if(!V2G.pick || !V2G.pick.sel.size) return;
  const src = V2G.pick.room;
  const id = TASKS.reduce((m,x) => Math.max(m, x.id), 0) + 1;
  const code = String(room).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() + '-' + String(id).padStart(2,'0') + 'F';
  const t = {id, code, room, name:'New task', opt:'To be scoped', gc:null,
    product:'(not selected)', qty:'—', rate:'—', cost:'$0', pcost:'$0',
    photos:0, flags:[], mods:[], status:'not_started', desc:'', notes:0, options:[]};
  TASKS.push(t);
  _v2gMakeStills(src, room, [...V2G.pick.sel], t);
  V2G.pick = null;
  if(typeof renderAll === 'function') renderAll();
  if(typeof selectTask === 'function') selectTask(id);
  if(typeof toast === 'function') toast('New task from those stills');
}

/* Moving to another task, group or the scope parks the playhead at the top
   of that stretch, ready to play. Scrubbing somewhere else is still yours
   to keep — it only resets when the thing being looked at changes. */
function v2gCue(level, arg){
  if(typeof V2G_LIVE === 'undefined' || !V2G_LIVE || !V2G) return;
  V2G.playing = false; clearInterval(V2G.timer);
  V2G.stopAt = null; V2G.sel = null;
  if(level === 'task'){
    const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === arg) : null;
    if(t && t._v2g){
      const g = v2gFor(t.room);
      V2G.pos = g ? v2gTaskSpan(g, t).a : 0;
      return;
    }
  }
  V2G.pos = 0;   // a group starts at its own 0; the scope at the very top
}

function v2gClearSel(){ V2G.sel=null; if(typeof renderAll==='function') renderAll(); }
function v2gRec(room){
  const g=v2gFor(room), t=g.takes.find(x=>x.id===g.active);
  if(!V2G.sel) return;
  const p={id:v2gId(), start:V2G.sel.a, dur:V2G.sel.b-V2G.sel.a};
  t.patches.push(p); V2G.sel=null;
  g.dirty = true;
  if(typeof renderAll==='function') renderAll();
  if(typeof toast==='function') toast('Recorded over ' + v2gT(g.start+p.start));
}
function v2gStop(){ V2G.rec=null; if(typeof renderAll==='function') renderAll(); }

/* drag across the active lane to mark a stretch; a click just seeks */
function v2gLaneDown(e, room){
  const lane = e.currentTarget, g = v2gFor(room);
  const r = lane.getBoundingClientRect();
  const at = ev => Math.max(0, Math.min(1, (ev.clientX - r.left)/r.width)) * g.dur;
  const t0 = at(e); let moved = false;
  const mv = ev => {
    if(!moved && Math.abs(ev.clientX - e.clientX) < 4) return;
    moved = true;
    const t1 = at(ev);
    V2G.sel = {room, a:Math.min(t0,t1), b:Math.max(t0,t1)};
    let el = lane.querySelector('.v2g-sel');
    if(!el){ el = document.createElement('span'); el.className='v2g-sel'; lane.appendChild(el); }
    el.style.left = (V2G.sel.a/g.dur*100)+'%';
    el.style.width = ((V2G.sel.b-V2G.sel.a)/g.dur*100)+'%';
  };
  const up = () => {
    document.removeEventListener('mousemove', mv);
    document.removeEventListener('mouseup', up);
    if(!moved){ V2G.sel = null; V2G.pos = t0; }
    if(typeof renderAll==='function') renderAll();
    v2gSyncReel(g.start + V2G.pos);
  };
  document.addEventListener('mousemove', mv);
  document.addEventListener('mouseup', up);
}

/* Play the group's footage from a given offset — used from a task, where
   the head should land on that task's moment before it runs on. */
function v2gPlayAt(room, at, until){
  v2gInit();
  if(!V2G.playing){
    /* Restart from the top of the stretch once it has run out, rather than
       playing on into the next task's footage. */
    V2G.pos = (until != null && V2G.pos >= until - 0.2) ? at : (V2G.pos > at ? V2G.pos : at);
  }
  V2G.stopAt = (until != null) ? until : null;
  v2gPlay(room);
}
function v2gPlay(key){
  v2gInit();
  if(!V2G.playing && V2G.stopAt == null) V2G.stopAt = null;
  V2G.playing = !V2G.playing;
  clearInterval(V2G.timer);
  if(typeof renderAll==='function') renderAll();
  if(!V2G.playing) return;
  const g = (key === '__scope') ? null : v2gFor(key);
  const dur = g ? g.dur : V2G.total;
  const stop = (V2G.stopAt != null) ? Math.min(V2G.stopAt, dur) : dur;
  V2G.timer = setInterval(() => {
    V2G.pos += 0.14;
    if(V2G.pos >= stop){ V2G.pos = stop; V2G.playing = false; clearInterval(V2G.timer); }
    v2gTick(g);
  }, 70);
}
/* move the head without a full re-render so playback stays smooth */
function v2gTick(g){
  const dur = g ? g.dur : V2G.total, base = g ? g.start : 0;
  const pct = Math.min(100, V2G.pos/dur*100);
  document.querySelectorAll('.v2g-ph').forEach(el => el.style.left = pct + '%');
  document.querySelectorAll('.v2g-prog').forEach(el => el.style.width = pct + '%');
  document.querySelectorAll('.v2g-time').forEach(el =>
    el.textContent = v2gT(base + Math.min(V2G.pos, dur)) + ' / ' + v2gT(V2G.total));
  document.querySelectorAll('.v2g-stage-i').forEach(el =>
    el.style.background = v2gShot((g?g.room:'__scope') + Math.floor(V2G.pos/9)));
  v2gSyncReel(base + V2G.pos);
  if(!V2G.playing && typeof renderAll==='function') renderAll();
}

/* Light the still the playhead is passing through. The reel is what the
   footage produced, so watching one should move through the other. */
function v2gSyncReel(abs){
  const figs = document.querySelectorAll('.pgd-photo-fig[data-at]');
  if(!figs.length) return;
  let best = null, bestD = Infinity;
  figs.forEach(f => {
    const d = Math.abs((+f.dataset.at) - abs);
    if(d < bestD){ bestD = d; best = f; }
  });
  /* Whichever still is nearest stays lit rather than going dark between
     them — the gaps are just stretches nothing was captured from, and an
     empty reel reads as the sync having broken. */
  figs.forEach(f => f.classList.toggle('is-at', f === best));
  if(best && best !== _v2gLastLit){
    _v2gLastLit = best;
    v2gScrollIntoReel(best);
  }
}
let _v2gLastLit = null;
/* Keep the lit still on screen. The reel is a horizontal scroller, so this
   nudges it rather than calling scrollIntoView, which would also drag the
   page vertically and pull the video out of view — the one thing they are
   watching. */
function v2gScrollIntoReel(fig){
  const reel = fig.closest('.pgd-photos, .pgd-reel');
  if(!reel) return;
  const r = reel.getBoundingClientRect(), f = fig.getBoundingClientRect();
  const pad = 24;
  let delta = 0;
  if(f.right > r.right - pad) delta = f.right - r.right + pad;
  else if(f.left < r.left + pad) delta = f.left - r.left - pad;
  if(delta) reel.scrollBy({left: delta, behavior: 'smooth'});
}

/* ── more footage ─────────────────────────────────────────────────
   A later batch does not start over. Each new stretch joins the group it
   belongs to as its own segment, so the two walks stay distinguishable —
   they were shot on different days and show different conditions. A group
   that gains footage is marked unread, and running it reads only the new
   part. */
const V2G_ADD = {
  /* Living Room carries all four outcomes a second video can produce, so the
     whole range is visible in one group rather than scattered. */
  'Living Room': {dur:52, walk:'Initial walk',
    tasks:[
      /* 1 — something nobody had scoped. */
      {n:'Window blinds', opt:'Replace : 2 in. faux wood, inside mount', gc:'Apex Carpentry',
       product:'Home Decorators 2 in. Faux Wood Blind · SKU 202037', qty:'3 ea', rate:'$118', cost:'$354', pcost:'$68',
       say:'blinds are yellowed and one is snapped, all three go', at:11},
    ],
    /* 2 — a task that came up again: stills and a note, nothing changed. */
    more:[{task:'Paint', say:'walls and ceiling are still in progress', at:24}],
    /* 3 — the product is wrong; everything else about the task stands. */
    recs:[{task:'Ceiling fan',
           short:'a different fan — the one specced will not clear the beam',
           say:'that fan is too wide for this ceiling, it needs the flush mount',
           changes:[
             {field:'Product', key:'product', from:'Hampton Bay Rockport 52 in. LED', to:'Hampton Bay Sinclair 44 in. Flush Mount LED'},
             {field:'Amount',  key:'cost',    from:'$268',                          to:'$214'},
           ], at:33}],
    /* 4 — said in different words; it may be a task that already exists. */
    dupes:[{task:'Paint', name:'Interior paint',
            say:'living room should be painted, walls and trim as well',
            why:'sounds like Paint, already on this group', at:44}],
  },
};

function v2gAddFootage(opts){
  v2gInit();
  const walk = 'Feb 3';
  let added = 0;
  Object.keys(V2G_ADD).forEach(room => {
    const g = v2gFor(room);
    if(!g) return;
    const spec = V2G_ADD[room];
    /* The video already in the module has been read; it goes to the gallery
       under this group, where the rest of its media lives. The module takes
       the new one and the group goes back to needing a listen and a run. */
    /* The video on screen already has its gallery record; clearing the id
       is what makes the next sync write one for the new footage. */
    g.vidId = null;
    g.dur = spec.dur;
    g.takes = [{id:v2gId(), label:'Field recording', own:false, patches:[]}];
    g.active = g.takes[0].id;
    g.add = spec;
    g.state = 'todo';
    g.panel = 'audio';
    g.walk = walk;
    g.dirty = false;
    added++;
  });
  /* Every group sits on one timeline, so re-lay them after the swap. */
  let at = 0;
  V2G.groups.forEach(x => { x.start = at; at += x.dur; });
  V2G.total = at;
  V2G.pos = 0; V2G.playing = false; clearInterval(V2G.timer);
  v2gSyncVideos();
  V2G_LIVE = true;
  const first = Object.keys(V2G_ADD)[0];
  if(typeof collapsedGrps !== 'undefined' && collapsedGrps) collapsedGrps.delete(String(first));
  if(typeof selGroupKey !== 'undefined') selGroupKey = null;
  if(first && typeof selectGroup === 'function') selectGroup(first);
  if(typeof renderAll === 'function') renderAll();
  /* The caller says it differently when nothing is going to be read. */
  if(typeof toast === 'function' && !(opts && opts.quiet))
    toast('New video on ' + added + ' groups');
  return added;
}

/* Every group's footage is a real video record the moment it is split out,
   so it sits in that group's gallery straight away. A later batch adds
   another record beside it — nothing is moved or rewritten. */
function v2gSyncVideos(){
  if(typeof VIDEOS === 'undefined' || !V2G) return;
  /* The upload itself, as its own record. The seven group clips are splits
     of it; this is the thing that was actually uploaded, and it needs to
     exist as media so the scope reel can hold it the way a group reel holds
     its own. Marked scope:true so videosForGroup never returns it — it
     belongs to no single room. */
  if(!VIDEOS.some(v => v.scope)){
    VIDEOS.push({
      id: (typeof _vidRecId !== 'undefined') ? ++_vidRecId : Date.now(),
      name: 'property_walkthrough.mp4',
      room: null, scope: true, dur: V2G.total, walk: 'initial',
      by: (typeof _pmMe === 'function') ? _pmMe() : 'Field agent',
      at: Date.now(),
    });
  }
  V2G.groups.forEach(g => {
    if(g.vidId && VIDEOS.some(v => v.id === g.vidId)) return;
    const n = (g.past || 0) + 1;
    g.past = n;
    const id = (typeof _vidRecId !== 'undefined') ? ++_vidRecId : Date.now() + n;
    VIDEOS.push({
      id,
      name: String(g.room).toLowerCase().replace(/[^a-z0-9]+/g,'_') + '_walk_' + n + '.mp4',
      room: g.room, dur: g.dur, walk: g.walkId || 'initial',
      by: (typeof _pmMe === 'function') ? _pmMe() : 'Field agent',
      at: Date.now(),
    });
    g.vidId = id;
  });
  if(typeof v2gSeedStills === 'function') v2gSeedStills();
  if(typeof v2gSeedChat === 'function') v2gSeedChat();
}

/* ── A conversation already had ────────────────────────────────────────
   Step 2 opens on a room somebody has already walked and talked through,
   so the panel shows the patterns in place: what a dictated line looks
   like, what Kai applying it to the scope looks like, the question it asks
   back, and a still taken off the frame. The tasks it claims are really
   built — a transcript that says "applied to scope" over an empty rail is
   the exact thing this prototype exists to avoid.

   Seeded only in the step-2 demo, and only on the Kitchen: the other rooms
   are what Run Kai still has to find, and step 1 starts from silence. */
function v2gSeedChat(){
  if(typeof IS_VIDEO_SEED === 'undefined' || !IS_VIDEO_SEED) return;
  if(typeof V2G_CHAT === 'undefined') return;
  const room = 'Kitchen';
  const key = 'g:' + room;
  if(V2G_CHAT[key]) return;
  const g = (typeof v2gFor === 'function') ? v2gFor(room) : null;
  const tpl = (typeof V2G_TPL !== 'undefined') ? (V2G_TPL[room] || []) : [];
  if(!g || tpl.length < 2) return;
  const sink = tpl[0], cab = tpl[1];
  const at = sec => (typeof v2gT === 'function') ? v2gT(sec) : String(sec);
  /* Built the same way the chat builds them, so these two are ordinary
     tasks — options, product, stills and all. Countertops is deliberately
     left unspoken: Run Kai has to still have something to find. */
  const mk = spec => {
    if(typeof v2gLand !== 'function') return 0;
    v2gLand(room, {silent:true, only:spec.n});
    const t = TASKS.find(x => x.room === room && x.name === spec.n);
    return (t && typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.task === t.code).length : 0;
  };
  const nSink = mk(sink);
  const alt = (sink.opts || [])[1];
  V2G_CHAT[key] = [
    /* Dictation, then what it did about it. No greeting, no "which one?",
       no confirmation written as speech — the rows say all of that. */
    {who:'you', body:sink.say},
    _v2gApplied(room, sink, nSink),
    {who:'kai', kind:'photo', at:at(sink.at + 4), seed:600 + (v2gHash(room + 'seed') % 260),
     body:`Photo saved to ${room}.`},
    /* Deliberately under the gate, so the panel shows the other half of the
       pattern: Kai unsure, asking with two buttons, and the task not built
       until it is told to build it. */
    {who:'you', body:'and the cabinets, maybe'},
    _v2gApplied(room, cab, 0, 52),
  ];
}

/* ── The stills exist before Kai does ─────────────────────────────────
   Pulling frames out of a clip is what the upload does; deciding which
   task each one belongs to is what the run does. They were both happening
   at run time, so a group sat there with footage attached and an empty
   reel, and every still appeared at the moment a task was invented for it.

   Seeded here instead: each group's stills land in its reel as group media
   the moment the footage is split, tagged with the moment they came from
   and with the task Kai will file them under. The run adopts them — it
   never creates a still that was not already on screen. */
function v2gSeedStills(){
  if(typeof PHOTOS === 'undefined' || !V2G) return;
  V2G.groups.forEach(g => {
    if(!g.vidId || g.stillsSeeded) return;
    g.stillsSeeded = true;
    const room = g.room;
    const tpl = (typeof V2G_TPL !== 'undefined') ? (V2G_TPL[room] || []) : [];
    tpl.forEach(spec => {
      const nShots = 3 + (v2gHash(spec.n) % 3);   // 3–5, varying by task
      for(let k = 0; k < nShots; k++){
        /* Dated to when the clip landed, like the clip itself — a frame
           pulled out of footage uploaded a minute ago is not from January,
           and next to a tile reading "Now" it said so. */
        PHOTOS.push(Object.assign(
          {id:_pid++, seed:600 + v2gHash(spec.n + k) % 260, room, kind:'group', task:null,
           walk:'initial', _v2gFor:spec.n, _v2gPre:true, addedAt:Date.now()},
          _v2gProv(g.start + spec.at + k*4, room)));
      }
    });
    /* A few of the room itself — general condition, belonging to no task
       before or after the run. */
    for(let k = 0; k < 3; k++){
      PHOTOS.push(Object.assign(
        {id:_pid++, seed:300 + v2gHash(room + 'g' + k) % 260, room, kind:'group', task:null,
         walk:'initial', _v2gPre:true, addedAt:Date.now()},
        _v2gProv(g.start + (g.dur*(k+1)/4), room)));
    }
  });
}

/* Reading the new stretch only. Existing tasks are never rewritten — they
   gain stills and a note, or a recommendation the manager decides on. */
/* ── one thing off the clip ────────────────────────────────────────────
   Nothing reads a clip on its own any more: the Run button is gone and
   talking to it is the whole interaction. So each thing the footage
   contains has to be landable on its own, the moment it is said, rather
   than arriving as a batch when a button is pressed.

   `opts.only` is {kind, i} — which of the spec's four lists, and which
   entry in it. Without it the whole spec lands at once, which is what the
   upload chooser's Run Kai AI still does. */
function v2gLandMore(room, opts){
  const g = v2gFor(room), spec = g.add;
  if(!spec) return;
  const _only = opts && opts.only;
  /* With `only` set this is ONE thing off the clip: the three lists it does
     not name land nothing. Returning the whole array for them meant saying
     any one line ran the entire spec — four outcomes for one sentence, and
     the duplicate written again on every pass. */
  const _pick = (arr, k) => !arr ? []
    : !_only ? arr
    : (_only.kind === k ? [arr[_only.i]].filter(Boolean) : []);
  const base = g.start;
  const made = [];

  /* The second video covers the room again, so anything the first pass
     would have found is found here too. Without this, a group that was
     never run has nothing for the new footage to update or contradict —
     it would only ever produce new tasks. */
  const first = (typeof V2G_TPL !== 'undefined') ? (V2G_TPL[room] || []) : [];
  const missing = first.filter(f => !TASKS.some(x => x.room === room && x.name === f.n));
  /* Draft only. Past approval the scope is whole by definition — backfilling
     it would write template tasks in beside the ones being built, and the
     point of a progress video is that it reads against what is already
     there. */
  const _draft = (typeof PROJ_MODE === 'undefined') || PROJ_MODE === 'draft' || PROJ_MODE === 'edit';
  if(!_only && _draft && missing.length){
    const keep = g.add, keepState = g.state;
    g.add = null;
    v2gLand(room, {silent:true});
    g.add = keep; g.state = keepState;
  }

  _pick(spec.tasks, 'tasks').forEach(t => {
    if(TASKS.some(x => x.room === room && x.name === t.n)) return;
    const id = TASKS.reduce((m,x) => Math.max(m, x.id), 0) + 1;
    const code = room.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() + '-' + String(id).padStart(2,'0') + 'K';
    const nShots = 3 + (v2gHash(t.n) % 3);
    const task = {id, code, room, name:t.n, opt:t.opt, gc:t.gc,
      product:t.product, qty:t.qty, rate:t.rate, cost:t.cost, pcost:t.pcost || '$0',
      photos:nShots, flags:[], mods:[], status:'not_started', desc:t.say, notes:0,
      options:[{id:'opt_' + Math.random().toString(36).slice(2,7), name:t.opt,
        description:String(t.opt).toUpperCase(), added:true,
        qty:String(t.qty).split(' ')[0], qtyUnit:String(t.qty).split(' ')[1] || 'ea',
        rate:t.rate, cost:t.cost,
        products:[{id:'p'+id, product:t.product, qty:String(t.qty).split(' ')[0], pcost:t.pcost || ''}]}],
      _v2g:{say:t.say, at:base + t.at, walk:spec.walk, gcWhy:'Group default for ' + room},
    };
    task._v2gTag = 'new';
    v2gLog(g.vidId, task, 'Created');
    TASKS.push(task); made.push(task);
    for(let k=0;k<nShots;k++){
      PHOTOS.push(Object.assign({id:_pid++, seed:600 + v2gHash(t.n + k) % 260, room, kind:'task',
        task:code, walk:'initial', addedAt:Date.now()}, _v2gProv(base + t.at + k*3, room)));
    }
    _v2gKaiNote(task, 'Heard at ' + v2gT(base + t.at) + ' on ' + _v2gVidName(task) + ': \u201C' + t.say + '\u201D'
      + '  \u2014  Built ' + t.opt + '. Product ' + t.product + '. Contractor ' + t.gc + ', the group default for ' + room + '.');
  });

  /* Same task, said again: stills and a note onto the row that exists. */
  _pick(spec.more, 'more').forEach(m => {
    const task = TASKS.find(x => x.room === room && x.name === m.task);
    if(!task) return;
    for(let k=0;k<2;k++){
      PHOTOS.push(Object.assign({id:_pid++, seed:600 + v2gHash(m.task + 'b' + k) % 260, room, kind:'task',
        task:task.code, walk:'initial', addedAt:Date.now()}, _v2gProv(base + m.at + k*3, room)));
    }
    task.photos = (task.photos || 0) + 2;
    task._v2gTag = 'updated';
    v2gLog(g.vidId, task, 'Photos and note added');
    _v2gKaiNote(task, 'Heard again at ' + v2gT(base + m.at) + ' on ' + spec.walk + ': \u201C' + m.say + '\u201D'
      + '  \u2014  Nothing changed on this task; the new stills are attached.');
  });

  /* Said in different words, and it may already be on the group. Kai does
     not merge and does not discard — it creates the task and marks it, so
     the manager keeps it or deletes it knowing what it looks like. */
  _pick(spec.dupes, 'dupes').forEach(d => {
    /* Said twice is still one duplicate. Without this, repeating the line
       wrote another copy of the task each time. */
    if(TASKS.some(x => x.room === room && x.name === d.name && x._v2gDupe)) return;
    const twin = TASKS.find(x => x.room === room && x.name === d.task);
    const id = TASKS.reduce((m,x) => Math.max(m, x.id), 0) + 1;
    const code = room.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() + '-' + String(id).padStart(2,'0') + 'K';
    /* A duplicate inherits the contractor of the task it repeats, so it does
       not read as unassigned on top of everything else. */
    const t = {id, code, room, name:d.name, opt:'To be scoped', gc:twin ? twin.gc : 'Apex Carpentry',
      product:'(not selected)', qty:'—', rate:'—', cost:'$0', pcost:'$0',
      photos:2, flags:[], mods:[], status:'not_started', desc:d.say, notes:0, options:[],
      _v2g:{say:d.say, at:base + d.at, gcWhy:'Group default for ' + room},
      _v2gTag:'duplicate',
      _v2gDupe:{of: twin ? twin.name : d.task, ofId: twin ? twin.id : null, why:d.why, say:d.say},
    };
    TASKS.push(t);
    v2gLog(g.vidId, t, 'Possible duplicate', twin ? twin.name : d.task, '');
    for(let k=0;k<2;k++){
      PHOTOS.push(Object.assign({id:_pid++, seed:600 + v2gHash(d.name + k) % 260, room, kind:'task',
        task:code, walk:'initial', addedAt:Date.now()}, _v2gProv(base + d.at + k*3, room)));
    }
    _v2gKaiNote(t, 'Heard at ' + v2gT(base + d.at) + ' on ' + _v2gVidName(t) + ': \u201C' + d.say + '\u201D'
      + '  \u2014  This may already be covered by ' + (twin ? twin.name : d.task) + '. Kept separate so you can decide.');
  });

  /* And where it disagrees, a recommendation rather than a rewrite. */
  _pick(spec.recs, 'recs').forEach(r => {
    const task = TASKS.find(x => x.room === room && x.name === r.task);
    if(!task) return;
    task._v2gRec = {short:r.short, say:r.say, walk:spec.walk, changes:r.changes};
    task._v2gTag = 'review';
    {
      /* The was/now the row will show: the product swap when there is one,
         otherwise whichever field changed first. */
      const c = r.changes.find(x => x.key === 'product') || r.changes[0] || {};
      v2gLog(g.vidId, task, 'Change suggested', c.from, c.to);
    }
    /* Mark the product Kai would swap to, so the suggestion is visible on
       the option itself rather than only in the banner at the top. Only on
       the task the recommendation is about — an Updated task has no swap to
       show, and a highlighted row there says one is pending when it is not. */
    const _prod = (r.changes.find(c => c.key === 'product') || {}).to;
    if(_prod && task.options && task.options[0]){
      const hit = (task.options[0].products || []).find(pp => String(pp.product || '').indexOf(_prod) === 0
                                                          || _prod.indexOf(String(pp.product || '')) === 0);
      if(hit) hit._v2gSuggested = true;
    }
  });

  /* One item off a clip leaves the rest of it unread, and the person is
     mid-sentence in the panel the navigation below would walk away from.
     The marks in the rail are how they find what just landed. */
  if(_only){
    if(typeof renderAll === 'function') renderAll();
    return made;
  }

  g.state = 'done';
  g.add = null; g.dirty = false; g.panel = null;
  /* Open on the first thing that wants a decision. The group is where the
     whole picture is, but landing there means finding the marked rows
     yourself — and the marks are the reason to be here at all. Duplicates
     and recommendations come first; they are the ones that need answering. */
  if(typeof collapsedGrps !== 'undefined' && collapsedGrps) collapsedGrps.delete(String(room));
  if(typeof selGroupKey !== 'undefined') selGroupKey = null;   // so selectGroup opens rather than toggles
  if(typeof selectGroup === 'function') selectGroup(room);
  const _rank = {duplicate:0, review:1, new:2, updated:3};
  const _first = TASKS
    .filter(x => x.room === room && x._v2gTag)
    .sort((a, b) => (_rank[a._v2gTag] ?? 9) - (_rank[b._v2gTag] ?? 9))[0];
  if(_first && typeof selectTask === 'function') selectTask(_first.id);
  if(typeof renderAll === 'function') renderAll();
  /* Reported to the ticker, not as a toast — this lander runs once per
     group too, so on a whole-scope run it was seven more of them. The
     counts it used to carry (new · updated · to review) are on the rows
     themselves as flags, which is where they are acted on. */
  if(typeof kaiQueueRoomDone === 'function') kaiQueueRoomDone(room, made.length);
}

function _v2gKaiNote(task, body){
  if(typeof USER_NOTES === 'undefined') return;
  /* The note is the manager's — they own it and will edit it. That Kai
     drafted it from the walkthrough audio is provenance, not authorship. */
  const n = {who:_v2gMe(), role:'Project manager', when:'just now', hidden:true,
             by:'AI assisted',
             src:{kind:'task', group:task.room, label:task.name}, body};
  USER_NOTES['task:' + task.id] = [n, ...(USER_NOTES['task:' + task.id] || [])];
  USER_NOTES[task.id] = USER_NOTES['task:' + task.id];
}

/* ── the second pass: writes real tasks ── */
function v2gRun(room){
  const g = v2gFor(room);
  if(!g || g.state === 'running') return;
  /* Last gate. Both buttons are held while audio is in flight, but a run
     reached any other way would read the previous take and look like the
     recording had been ignored. */
  const busy = (typeof v2gAudioBusy === 'function') ? v2gAudioBusy(room) : null;
  if(busy){
    if(typeof toast === 'function')
      toast(busy === 'saving' ? 'Saving the new audio first' : 'Still recording');
    return;
  }
  const more = !!g.add;
  if(typeof kaiQueueRoom === 'function') kaiQueueRoom(room);
  /* Stamp the take Kai is about to read. What a run was built from cannot
     be thrown away afterwards — the tasks, notes and stills all cite it,
     and deleting it would leave them sourced to nothing. A take recorded
     after this run and not yet read stays deletable. */
  const _read = g.takes.find(t => t.id === g.active);
  if(_read) _read.used = true;
  g.state = 'running';
  if(typeof renderAll==='function') renderAll();
  /* No toast. The ticker is already saying this, and on a seven-group run
     this fired seven times. */
  /* Short. The five-second wait meant pressing Run showed nothing at all,
     then everything — the work happened behind a spinner. The rows appear
     almost at once as empty slots marked Building, and the filling in is
     what you watch. */
  setTimeout(() => (more ? v2gLandMore(room) : v2gLand(room)), 700);
}
/* Photos carry provenance elsewhere in the app; match the shape so the
   gallery and pano treat these like any other capture. */
/* mm:ss for a still's moment, without depending on the module's helper
   being defined yet at this point in the file. */
/* Whoever is at the desk. */
function _v2gMe(){
  if(typeof ME !== 'undefined' && ME && ME.name) return ME.name;
  if(typeof _pmMe === 'function') return _pmMe();
  return 'T. Oyelaran';
}
function _v2gStamp(n){ n = Math.max(0, Math.round(n || 0)); return Math.floor(n/60) + ':' + String(n%60).padStart(2,'0'); }
function _v2gProv(at, room){
  const p = (typeof _seedPhotoProvenance === 'function') ? _seedPhotoProvenance('initial', 0) : {};
  /* Link the still back to the clip it was pulled from. Without this the
     fullsize view had no way to list what a run produced — stillsForVideo
     matches on videoId, and nothing was setting it. */
  const g = room && typeof v2gFor === 'function' ? v2gFor(room) : null;
  const out = Object.assign({}, p, {_v2gAt: at, source:'video'});
  if(g && g.vidId) out.videoId = g.vidId;
  return out;
}
function v2gLand(room, opts){
  const _silent = !!(opts && opts.silent);
  /* One named task instead of the whole room. The chat scopes a task at a
     time as it is described, and it builds them through the same path a run
     does — a task talked into existence is not a different kind of task. */
  const _only = (opts && opts.only) || null;
  const g = v2gFor(room);
  const tpl = V2G_TPL[room] || [];
  const made = [];
  tpl.forEach(spec => {
    if(_only && spec.n !== _only) return;
    if(TASKS.some(t => t.room === room && t.name === spec.n)) return;
    const id = TASKS.reduce((m,t) => Math.max(m, t.id), 0) + 1;
    const code = String(room).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() + '-' +
                 String(id).padStart(2,'0') + 'K';
    /* Price off the product that is actually attached, not the figure in the
       spec. The two had drifted: the spec carried a rate from the original
       seed data ($68/sf on countertops) while the product Kai picks is a
       different item at a different price ($54/sf), so the option header,
       the line beneath it and the task total all disagreed. Everything is
       derived from quantity × the picked product's price, which is the same
       math the rest of the app uses. */
    const _v2gMoney = n => '$' + Math.round(n).toLocaleString('en-US');
    const _v2gNum = v => parseFloat(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')) || 0;
    const _v2gOptCost = o => _v2gMoney(_v2gNum(o.qty) * _v2gNum(o.parts));
    const _specOpts = (spec.opts || V2G_OPTS[spec.n] || []);
    const _pickedCost = _specOpts.length ? _v2gOptCost(_specOpts[0]) : '$0';
    const t = {
      id, code, room, name:spec.n,
      opt:spec.opt, gc:spec.gc,
      /* qty × rate now reads as the line it prices. */
      product:spec.product,
      qty:_specOpts.length ? _specOpts[0].qty : spec.qty,
      rate:_specOpts.length ? _specOpts[0].parts : spec.rate,
      cost:_pickedCost,
      pcost:(_specOpts.length ? _specOpts[0].parts : spec.pcost) || '$0',
      photos:3 + (v2gHash(spec.n) % 3), flags:[], mods:[], status:'not_started',
      desc:spec.say, notes:0,
      /* Real options in the shape the task card renders: the one Kai chose
         is added with its product carrying a quantity, which is what marks a
         product as picked. The alternate sits beside it, unadded, so the
         manager can see there was a choice and what it cost. */
      options:((spec.opts || V2G_OPTS[spec.n] || []))
        .map((o, oi) => (oi === 0 && V2G_ALTS[spec.n]) ? Object.assign({}, o, {alts:V2G_ALTS[spec.n]}) : o)
        .map((o, oi) => ({
        id:(typeof genOptId === 'function') ? genOptId() : ('o'+id+'_'+oi),
        name:o.name, description:(o.desc || o.name || '').toUpperCase(),
        added:oi === 0,
        qty:o.qty, qtyUnit:o.unit, rate:o.parts, cost:_v2gOptCost(o),
        /* One product is picked — it carries the quantity. The rest are what
           Kai considered and did not choose: same rows, no quantity, which
           is how every other option in the app shows an alternative. */
        products:[
          {id:'p'+id+'_'+oi, sku:o.sku, brand:o.brand, product:o.product,
           parts:o.parts, labor:'', qty:(oi === 0 ? o.qty : ''), pcost:o.parts},
          ...((oi === 0 && o.alts) ? o.alts.map((a, ai) => ({
            id:'p'+id+'_'+oi+'a'+ai, sku:a.sku, brand:a.brand, product:a.product,
            parts:a.parts, labor:'', qty:'', pcost:a.parts})) : []),
        ],
      })),
      _v2g:{say:spec.say, at:g.start + spec.at, gcWhy:'Group default for ' + room},
    };
    TASKS.push(t);
    made.push(t);

    /* The stills are already in the reel — pulled when the footage was
       split. What happens here is the filing: they stop being the room's
       and become this task's. Only a group whose stills were never seeded
       falls back to making them. */
    if(typeof PHOTOS !== 'undefined'){
      const mine = PHOTOS.filter(p => p.room === room && p._v2gFor === spec.n);
      if(mine.length){
        mine.forEach(p => { p.kind = 'task'; p.task = code; delete p._v2gFor; });
      } else {
        const nShots = 3 + (v2gHash(spec.n) % 3);   // 3–5, varying by task
        for(let k=0;k<nShots;k++){
          PHOTOS.push({id:_pid++, seed:600 + v2gHash(spec.n + k) % 260, room, kind:'task', task:code,
            walk:'initial', _v2gNew:true, ..._v2gProv(g.start + spec.at + k*4, room)});
        }
      }
    }
    /* The first note on the task is what was actually said, with what Kai
       took from it and what it filled in from the template kept separate —
       the manager needs to see which parts were decided and which were
       inherited. */
    if(typeof USER_NOTES !== 'undefined'){
      const kaiNote = [{
        who:(typeof _v2gMe === 'function') ? _v2gMe() : 'T. Oyelaran', role:'Project manager', when:'just now',
        by:'AI assisted',
        /* Kai's reasoning is for the desk, not the contractor — internal
           until someone deliberately opens it up. */
        hidden:true,
        src:{kind:'task', group:room, label:spec.n},
        body:'Heard at ' + v2gT(g.start + spec.at) + ': \u201C' + spec.say + '\u201D'
           + '  \u2014  Built ' + spec.opt
           + '. Product ' + spec.product
           + '. Contractor ' + spec.gc + ', the group default for ' + room + '.',
      }];
      /* The task module reads a bare id; the drawer and the group roll-up
         read 'task:id'. Both, or the note shows in one place and not the
         other. */
      USER_NOTES['task:' + id] = kaiNote;
      USER_NOTES[id] = kaiNote;
    }
  });

  /* A couple of stills for the group itself — general condition. Seeded
     with the rest at split time; made here only for a group that never
     went through that. */
  if(typeof PHOTOS !== 'undefined' && !PHOTOS.some(p => p.room === room && p._v2gPre)){
    for(let k=0;k<3;k++){
      PHOTOS.push({id:_pid++, seed:300 + v2gHash(room + 'g' + k) % 260, room, kind:'group', task:null,
        walk:'initial', _v2gNew:true, ..._v2gProv(g.start + (g.dur*(k+1)/4), room)});
    }
  }
  /* Scoping one task by talking about it does not mean the room has been
     read — the rest of the clip is still unheard, and Run Kai has to stay
     worth pressing. */
  if(!_only){
    g.state = 'done';
    g.dirty = false;
    /* Frames once it has run: the stills are what the footage is still good
       for, and the track stays one click away. */
    g.panel = 'frames';
  }
  if(_silent) return made;
  if(typeof renderAll==='function') renderAll();
  /* Drop them on the first task rather than the group summary — the tasks
     are the thing that just appeared, and they are already filled in.
     The group counts as read when the walk through it ends, not when the
     rows appear — the filling in is most of the work you are watching. */
  /* The run reports into the room's own stream, so the transcript holds the
     whole history of the clip — what was talked into it and what Kai found
     on its own. */
  if(typeof V2G_CHAT !== 'undefined' && typeof v2gChatFor === 'function' && V2G_CHAT['g:' + room]){
    v2gChatFor(room).push({who:'kai', kind:'summary', tag:'Kai read the clip',
      body: made.length
        ? `${made.length} more task${made.length === 1 ? '' : 's'} from what you had not mentioned.`
        : `Nothing in it that was not already scoped.`});
  }
  if(made.length) v2gRevealRun(made, kaiWalkEnded);
  /* Reported here rather than from the walk's callback: a whole-scope run
     starts a new walk every second and each one replaces the last, so
     callbacks hung on the earlier walks never fire. */
  if(typeof kaiQueueRoomDone === 'function') kaiQueueRoomDone(room, made.length);
}

/* ── The ticker ────────────────────────────────────────────────────────
   One place for what Kai is doing. Everything that used to narrate a run
   in the rail, the video panel and a stack of toasts reports here instead;
   the rows keep a silent mark so you can still tell which one is filling.

   It is deliberately a piece of state and a paint, not a queue of toasts:
   a run says one thing at a time, and each thing replaces the last. */
let KAI_TICK = null;      // {phase, room, done, total, pct}
let _kaiTickHide = null;
function _kaiTickEl(){
  let el = document.getElementById('kaiTick');
  if(!el){
    el = document.createElement('div');
    el.id = 'kaiTick';
    el.className = 'kai-tick';
    document.body.appendChild(el);
  }
  return el;
}
function kaiTick(patch){
  clearTimeout(_kaiTickHide);
  KAI_TICK = Object.assign({phase:'reading', done:0, total:1, pct:null}, KAI_TICK || {}, patch || {});
  kaiTickPaint();
}
/* Ends the run: holds the result on screen long enough to read, then goes.
   Without this the ticker vanished on the last beat and the run finished
   with no statement of what it produced. */
function kaiTickEnd(msg){
  if(!KAI_TICK) return;
  KAI_TICK = Object.assign({}, KAI_TICK, {phase:'done', msg, pct:null});
  kaiTickPaint();
  clearTimeout(_kaiTickHide);
  _kaiTickHide = setTimeout(kaiTickClear, 5200);
}
function kaiTickClear(){
  clearTimeout(_kaiTickHide);
  KAI_TICK = null;
  const el = document.getElementById('kaiTick');
  if(el) el.classList.remove('on', 'is-run', 'is-done');
}
function _kaiTickMsgHtml(){
  const t = KAI_TICK;
  if(!t) return '';
  const esc_ = (typeof esc === 'function') ? esc : (x => String(x));
  if(t.phase === 'done') return esc_(t.msg || 'Kai finished');
  if(t.phase === 'organizing'){
    return 'Kai is sorting the footage into groups'
      + (t.total > 1 ? `<span class="kt-sep">·</span><span class="kt-sub">${t.done} of ${t.total}</span>` : '');
  }
  /* Tasks drafted so far, counted from what has finished filling in — the
     rows exist from the first beat of the walk, so counting rows would
     have reported the whole group the moment the first one appeared. */
  const built = (typeof TASKS !== 'undefined')
    ? TASKS.filter(x => x._v2g && !x._v2gBuild).length : 0;
  const where = t.room
    ? ` <span class="kt-where" onclick="kaiTickGo()">${esc_(t.room)}</span>` : '';
  return `Kai is reading${where}`
    + (t.total > 1 ? `<span class="kt-sep">·</span><span class="kt-sub">${Math.min(t.done + 1, t.total)} of ${t.total}</span>` : '')
    + (built ? `<span class="kt-sep">·</span><span class="kt-sub">${built} ${built === 1 ? 'task' : 'tasks'} drafted</span>` : '');
}
function kaiTickPaint(){
  const t = KAI_TICK;
  const el = _kaiTickEl();
  if(!t){ el.classList.remove('on','is-run','is-done'); return; }
  const ico = `<svg class="kt-ico" viewBox="0 0 16 12" aria-hidden="true"><rect x="0.5" y="0.5" width="10" height="11" rx="1.5"/><path d="M11 4.2l4.2-2.4v8.4L11 7.8z"/></svg>`;
  el.innerHTML = ico
    + `<span class="kt-msg">${_kaiTickMsgHtml()}</span>`
    + `<button type="button" class="kt-x" onclick="kaiTickClear()" aria-label="Dismiss">
         <svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6"/></svg></button>`
    + (t.pct != null ? `<span class="kt-bar"><i style="width:${t.pct}%"></i></span>` : '');
  el.classList.add('on');
  el.classList.toggle('is-run', t.phase !== 'done');
  el.classList.toggle('is-done', t.phase === 'done');
}
/* Five times a second while a group is read. Touches the two things that
   move — the hairline and the drafted count — rather than rebuilding the
   bar, whose width transition would restart on every tick. */
function kaiTickPct(pct){
  if(!KAI_TICK || KAI_TICK.phase === 'done') return;
  const first = KAI_TICK.pct == null;
  KAI_TICK.pct = pct;
  const el = document.getElementById('kaiTick');
  const bar = el && el.querySelector('.kt-bar i');
  if(first || !bar){ kaiTickPaint(); return; }
  bar.style.width = pct + '%';
  const msg = el.querySelector('.kt-msg');
  if(msg) msg.innerHTML = _kaiTickMsgHtml();
}

/* ── The run queue ─────────────────────────────────────────────────────
   A run is one group or seven, and the ticker is the only thing that says
   which of them you are on — so the queue is tracked here rather than
   inferred from group state, which cannot tell "not read yet" from "not
   in this run". */
let KAI_QUEUE = null;
function _kaiTaskCount(){ return (typeof TASKS !== 'undefined' && TASKS) ? TASKS.length : 0; }
function kaiQueueStart(rooms){
  /* Counted against the scope as it stood when the run began, not from
     what each lander happens to return — there are two landers and they
     report different things. */
  KAI_QUEUE = {rooms: rooms.slice(), started: 0, seen: new Set(), base: _kaiTaskCount(), pending: false};
  kaiTick({phase:'reading', room: rooms[0], done: 0, total: rooms.length, pct: 0});
}
function kaiQueueRoom(room){
  /* Run pressed on a single group: a queue of one, same machinery. */
  if(!KAI_QUEUE || KAI_QUEUE.rooms.indexOf(room) === -1)
    KAI_QUEUE = {rooms:[room], started:0, seen:new Set(), base:_kaiTaskCount(), pending:false};
  /* Counted by groups started, not finished. A whole-scope run opens all
     seven within a few seconds and they finish together, so counting
     completions left the line reading "1 of 7" for the entire run. */
  KAI_QUEUE.started = Math.min(KAI_QUEUE.started + 1, KAI_QUEUE.rooms.length);
  kaiTick({phase:'reading', room, done: KAI_QUEUE.started - 1, total: KAI_QUEUE.rooms.length, pct: 0});
}
function kaiQueueRoomDone(room){
  if(!KAI_QUEUE || KAI_QUEUE.seen.has(room)) return;
  KAI_QUEUE.seen.add(room);
  if(KAI_QUEUE.seen.size < KAI_QUEUE.rooms.length) return;
  /* Every group has landed, but the last one is still filling in on screen
     and that is the part being watched — so the finish waits for the walk
     rather than declaring victory over a page still moving. */
  KAI_QUEUE.pending = true;
  if(typeof V2G_WALK === 'undefined' || !V2G_WALK) kaiQueueFinish();
}
function kaiQueueFinish(){
  if(!KAI_QUEUE) return;
  const tk = Math.max(0, _kaiTaskCount() - KAI_QUEUE.base);
  const gr = KAI_QUEUE.rooms.length, last = KAI_QUEUE.rooms[gr - 1];
  KAI_QUEUE = null;
  kaiTickEnd(tk
    ? `Kai finished · ${tk} ${tk === 1 ? 'task' : 'tasks'}` + (gr > 1 ? ` in ${gr} groups` : ` in ${last}`)
    : `Kai finished · nothing new in ${last}`);
}
/* The walk ending is the last thing that happens in a run. Called however
   it ends — played out, or cut short because the user took over. */
function kaiWalkEnded(){
  if(KAI_QUEUE && KAI_QUEUE.pending) kaiQueueFinish();
}
/* The room named in the ticker is where the work is; clicking it goes
   there rather than making you find it in the rail. */
function kaiTickGo(){
  if(KAI_TICK && KAI_TICK.room && typeof selectGroup === 'function') selectGroup(KAI_TICK.room);
}

/* ── Watching Kai work ─────────────────────────────────────────────────
   Everything a run produces lands in the same instant, so the tasks arrived
   complete and nobody saw Kai do anything. This holds each task's evidence
   back and walks the group top to bottom, filling one task at a time in the
   order a person would: what it saw, then what it heard, then the product
   it picked. The options are there from the start — the row is the decision,
   the product is what gets chosen into it.

   Nothing is invented and nothing is withheld for long: the data is the same
   a few seconds later either way. Touch anything in the editor and the walk
   stops immediately, because at that point you are driving. */
let V2G_WALK = null;
/* How far through the pass Kai is, as a percentage of the whole run. Read
   from the clock rather than from a step counter so it moves continuously
   instead of jumping a third at a time. */
function v2gWalkPct(){
  if(!V2G_WALK || !V2G_WALK.total) return null;
  const k = (performance.now() - V2G_WALK.t0) / V2G_WALK.total;
  return Math.max(0, Math.min(99, Math.round(k * 100)));
}
function v2gWalkTick(){
  const pct = v2gWalkPct();
  if(pct === null) return;
  if(typeof kaiTickPct === 'function') kaiTickPct(pct);
}

function v2gWalkStop(){
  if(!V2G_WALK) return;
  V2G_WALK.timers.forEach(clearTimeout);
  clearInterval(V2G_WALK.pctTimer);
  /* Whatever is still held back goes in at once — stopping the tour must
     never cost you data. */
  V2G_WALK.restoreAll();
  /* Taking over ends the group as far as the ticker is concerned: the
     tasks are all in. Left out, the queue never closed and the ticker sat
     there reading a group that had finished. */
  const _done = V2G_WALK.onDone;
  V2G_WALK = null;
  if(_done) _done();
  document.removeEventListener('click', v2gWalkOnClick, true);
  if(typeof renderAll === 'function') renderAll();
}
function v2gWalkOnClick(e){
  /* The tray is not "taking over" — closing it, scrubbing the video or
     opening a section are all things you do while watching. Anything in the
     editor behind it is you starting to work. */
  /* The gallery counts as the same surface as the tray — it is the video at
     another size, and its shrink and close are window controls, not work on
     the scope. Without this, shrinking back mid-run ended the walk. */
  if(e.target.closest && (e.target.closest('#poModal') || e.target.closest('.pm-panel'))) return;
  v2gWalkStop();
}

function v2gRevealRun(made, onDone){
  if(!made || !made.length){ if(onDone) onDone(); return; }
  /* A whole-scope run starts a group a second, so a walk regularly begins
     while the last one is still playing. Left alone the two shared one
     V2G_WALK: the older walk's end timer would null the newer walk out
     from under itself, stranding whatever it was holding back mid-build
     and leaving its end to never run. One walk at a time — the previous
     one is closed out properly, which restores everything it was holding
     and reports it finished. */
  if(V2G_WALK && typeof v2gWalkStop === 'function') v2gWalkStop();
  const STEP = 2000;            // one beat per thing that appears
  const held = made.map(t => {
    const shots = (typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.task === t.code) : [];
    const note  = (typeof USER_NOTES !== 'undefined') ? USER_NOTES['task:' + t.id] : null;
    /* Options stay; their products are what gets chosen. */
    const products = (t.options || []).map(o => o.products || []);
    /* The price comes from the product, so it arrives with it. A row that
       says Building alongside a final number claims the work is priced
       before anything has been chosen — and the group total was landing at
       full value the instant the rows appeared. */
    return {t, shots, note, products, photos:t.photos, notes:t.notes, cost:t.cost, pcost:t.pcost};
  });

  /* Hold it all back. A still that was already in the reel before the run
     is not removed — taking it off screen would read as Kai deleting the
     footage's own frames. It goes back to being the room's, and the beat
     that "sees" it is the beat it gets filed under the task. Only a still
     this run actually produced is held out of the reel entirely. */
  held.forEach(h => {
    if(h.shots.length && typeof PHOTOS !== 'undefined'){
      for(let i = PHOTOS.length - 1; i >= 0; i--){
        const p = PHOTOS[i];
        if(p.task !== h.t.code) continue;
        if(p._v2gNew) PHOTOS.splice(i, 1);
        else { p.kind = 'group'; p.task = null; }
      }
    }
    if(h.note && typeof USER_NOTES !== 'undefined'){ delete USER_NOTES['task:' + h.t.id]; delete USER_NOTES[h.t.id]; }
    (h.t.options || []).forEach(o => { o.products = []; });
    h.t.photos = 0; h.t.notes = 0;
    h.t.cost = '$0'; h.t.pcost = '$0';
    h.t._v2gBuild = 'queued';
  });

  const giveBack = h => {
    if(h.shots.length && typeof PHOTOS !== 'undefined' && !PHOTOS.some(p => p.task === h.t.code)){
      h.shots.forEach(p => {
        p.kind = 'task'; p.task = h.t.code;
        if(p._v2gNew && !PHOTOS.includes(p)) PHOTOS.push(p);
      });
    }
    if(h.note && typeof USER_NOTES !== 'undefined'){ USER_NOTES['task:' + h.t.id] = h.note; USER_NOTES[h.t.id] = h.note; }
    (h.t.options || []).forEach((o, i) => { o.products = h.products[i] || o.products || []; });
    h.t.photos = h.photos; h.t.notes = h.notes;
    h.t.cost = h.cost; h.t.pcost = h.pcost;
    delete h.t._v2gBuild;
  };

  const timers = [];
  V2G_WALK = {timers, restoreAll: () => held.forEach(giveBack), t0: performance.now(), total: 0};
  document.addEventListener('click', v2gWalkOnClick, true);

  const at = (ms, fn) => timers.push(setTimeout(() => { if(V2G_WALK) fn(); }, ms));
  /* renderAll replaces the editor's markup, which drops the scroll position
     to zero. Left alone that made every step jump to the top and then
     animate back down — the choppiness was the re-render, not the easing.
     Position is put back before the browser paints, so the only movement
     you see is the one that was asked for. */
  const paint = () => {
    const body = document.getElementById('workBody');
    const keep = body ? body.scrollTop : 0;
    if(typeof renderAll === 'function') renderAll();
    const after = document.getElementById('workBody');
    if(after) after.scrollTop = keep;
  };
  /* Follow the work down the page. Each thing lands lower than the last, so
     without this the options were being chosen off-screen while you looked
     at the media that had already arrived.

     Eased by hand rather than scroll-behavior:smooth: the native one gets
     cancelled by the next re-render and restarts, which is what made a
     continuous move look like a series of nudges. */
  let scrollAnim = null;
  const bring = sel => {
    const body = document.getElementById('workBody');
    if(!body) return;
    const el = body.querySelector(sel);
    if(!el) return;
    const b = body.getBoundingClientRect(), r = el.getBoundingClientRect();
    const to = Math.max(0, Math.min(body.scrollHeight - body.clientHeight,
                                    body.scrollTop + (r.top - b.top) - 90));
    const from = body.scrollTop, dist = to - from;
    if(Math.abs(dist) < 2) return;
    if(scrollAnim) cancelAnimationFrame(scrollAnim);
    const dur = 900, t0 = performance.now();
    const ease = x => x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2;
    const tick = now => {
      if(!V2G_WALK) return;
      const k = Math.min(1, (now - t0) / dur);
      const el2 = document.getElementById('workBody');
      if(!el2) return;
      el2.scrollTop = from + dist * ease(k);
      if(k < 1) scrollAnim = requestAnimationFrame(tick);
    };
    scrollAnim = requestAnimationFrame(tick);
  };

  let clock = 0;
  held.forEach((h, idx) => {
    at(clock, () => {                                   // move to it
      h.t._v2gBuild = 'now';
      if(typeof selectTask === 'function') selectTask(h.t.id);
      paint();
      /* A new task starts at the top with no animation — it is a different
         page, and easing between two unrelated documents reads as drift. */
      const body = document.getElementById('workBody');
      if(body) body.scrollTop = 0;
    });
    at(clock + STEP, () => {                            // what it saw
      /* The stills were already in the reel as the room's; this is the
         beat they become this task's. Only a still this run produced is
         pushed in — pushing an adopted one added a second copy of a photo
         that had been on screen since the upload. */
      if(h.shots.length && typeof PHOTOS !== 'undefined'){
        h.shots.forEach(p => {
          p.kind = 'task'; p.task = h.t.code;
          if(!PHOTOS.includes(p)) PHOTOS.push(p);
        });
      }
      h.t.photos = h.photos; paint(); bring('.pgd-mediasec');
    });
    at(clock + STEP * 2, () => {                        // what it heard
      if(h.note && typeof USER_NOTES !== 'undefined'){ USER_NOTES['task:' + h.t.id] = h.note; USER_NOTES[h.t.id] = h.note; }
      h.t.notes = h.notes; paint(); bring('.sec-tasknotes');
    });
    at(clock + STEP * 3, () => {                        // the product it chose, and its price
      (h.t.options || []).forEach((o, i) => { o.products = h.products[i] || []; });
      h.t.cost = h.cost; h.t.pcost = h.pcost;
      delete h.t._v2gBuild;
      paint(); bring('.sec-taskcard-options-hdr');
    });
    clock += STEP * 4;                                  // a beat before the next task
  });
  V2G_WALK.total = clock;
  /* Ticked on its own so the readout climbs between beats. */
  V2G_WALK.pctTimer = setInterval(v2gWalkTick, 200);
  timers.push(V2G_WALK.pctTimer);
  V2G_WALK.onDone = onDone || null;
  at(clock, () => {
    clearInterval(V2G_WALK.pctTimer);
    const done = V2G_WALK.onDone;
    V2G_WALK = null;
    document.removeEventListener('click', v2gWalkOnClick, true);
    paint();
    if(done) done();
  });
}

