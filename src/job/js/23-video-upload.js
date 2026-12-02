/* ══════════════════════════════════════════════════════════════════
   UPDATE PROGRESS — one post instead of three errands

   Reporting on a task is a single act: where it stands, what it looks
   like, what to know. It used to take four surfaces — the status
   dropdown, Notes → View all → drawer, and Media → View all → overlay →
   find the task. The two parts worth encouraging were the ones behind
   the most clicks.

   What a post has to carry depends on where the task lands, because a
   bare status change is rarely the honest report:
     Rework    — status, a note and media. Somebody has to redo work, and
                 they need to see why and read what's wrong.
     Completed — status and media. "Done" without a picture is a claim.
     otherwise — anything at all. Status can stay put: "still in
                 progress, here's today's photo" is a real update, and
                 refusing it makes people move the status instead.
   ══════════════════════════════════════════════════════════════════ */
const TUP_STATUSES = [
  {key:'not_started',  label:'Not started'},
  {key:'in_progress',  label:'In progress'},
  {key:'needs_rework', label:'Rework'},
  {key:'complete',     label:'Complete'},
];
/* No field is required. Rework once demanded a note and media, Completed
   demanded media — which made the composer refuse posts that were true:
   a contractor standing in the room with nothing new to photograph still
   needs to be able to say where the work stands. The only thing a post
   needs is to contain something. */

/* {kind:'task', id} or {kind:'group', key}. A group carries no status of
   its own, so it opens with nothing selected — picking one is a choice to
   move the whole group, not a reflection of where it already is. */
let TUP_TARGET = null;
let TUP_TASK = null;
let TUP_STATUS = null;
let TUP_FILES = [];
let __tupSeq = 0;

/* ── Group progress ──────────────────────────────────────────────────
   One control that moves a whole group forward a step. Construction only:
   there's no progress to advance before the scope is approved, and closeout
   is a sign-off pass rather than a working one.

   It only ever offers the next step, not a choice of steps. A group with
   some tasks not started and some underway has an obvious next move —
   start the rest — and offering "complete all" alongside would let someone
   mark work done that nobody has begun.

   Rework and Completed are never touched. Rework is a specific instruction
   about one task and a bulk action shouldn't quietly clear it; Completed is
   already past the end. Both are edited on the task itself. */
function _grpProgressPlan(g){
  if(typeof PROJ_MODE === 'undefined' || PROJ_MODE !== 'work') return null;
  if(!g || !g.items || !g.items.length) return null;
  const key = t => (typeof taskCurrentStatusKey === 'function') ? taskCurrentStatusKey(t) : 'not_started';
  const movable = g.items.filter(t => {
    const k = key(t);
    return k !== 'needs_rework' && k !== 'complete';
  });
  if(!movable.length) return null;
  const notStarted = movable.filter(t => key(t) === 'not_started');
  if(notStarted.length) return {to:'in_progress', label:'Start all', ids:notStarted.map(t => t.id)};
  const inProgress = movable.filter(t => key(t) === 'in_progress');
  if(inProgress.length) return {to:'complete', label:'Complete all', ids:inProgress.map(t => t.id)};
  return null;
}

/* Group-level progress is out — progress is reported task by task. The
   composer itself still handles a group target (openGroupUpdate), so this
   can come back as one line if that changes. */

function grpAdvance(key){
  const g = (typeof groupTasks === 'function') ? groupTasks(TASKS).find(x => x.key === key) : null;
  const plan = _grpProgressPlan(g);
  if(!plan) return;
  const skipped = g.items.length - plan.ids.length;
  plan.ids.forEach(id => {
    const t = TASKS.find(x => x.id === id);
    if(t) t.status = plan.to;
  });
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function'){
    const lbl = (typeof STATUS !== 'undefined' && STATUS[plan.to]) ? STATUS[plan.to].label : plan.to;
    const n = plan.ids.length;
    // Says what it skipped, so a group that looks half-changed explains itself.
    toast(`${g.name} · ${n} task${n === 1 ? '' : 's'} → ${lbl}${skipped ? ` · ${skipped} left as ${skipped === 1 ? 'is' : 'they are'}` : ''}`);
  }
}

function taskCurrentStatusKey(t){
  if(t.editRequested)                        return 'needs_rework';
  if(typeof approved !== 'undefined' && approved.has(t.id)) return 'complete';
  if((t.flags || []).includes('missing'))    return 'not_started';
  if(t.status === 'in_review')               return 'needs_rework';
  if(t.status === 'pending')                 return 'not_started';
  if(typeof STATUS !== 'undefined' && STATUS[t.status]) return t.status;
  return 'not_started';
}

function openTaskUpdate(id){
  const t = TASKS.find(x => x.id === id);
  if(!t) return;
  _tupOpen({kind:'task', id}, t.name, (t.room || '') + ' · ' + (t.code || ''), taskCurrentStatusKey(t));
}

/* Same composer, one level up. In progress and Completed only: Not started
   is where a group already is, and Rework is a judgement about one specific
   task that shouldn't be handed out wholesale. */
function openGroupUpdate(key){
  const g = (typeof groupTasks === 'function') ? groupTasks(TASKS).find(x => x.key === key) : null;
  if(!g) return;
  const n = g.items.length;
  _tupOpen({kind:'group', key}, g.name, n + (n === 1 ? ' task' : ' tasks'), null);
}

function _tupOpen(target, title, sub, status){
  _tupEnsureDom();
  TUP_TARGET = target;
  TUP_TASK = target.kind === 'task' ? target.id : null;
  TUP_STATUS = status;
  TUP_FILES = [];
  const note = document.getElementById('tupNote');
  if(note) note.value = '';
  document.getElementById('tupTitle').textContent = title;
  document.getElementById('tupSub').textContent = sub;
  tupRender();
  document.getElementById('tupOv').classList.add('is-open');
  document.body.style.overflow = 'hidden';
  /* No nav dimming. The composer is a dialog over the page, not a takeover
     of it — dimming the shell around a 520px box made the whole app recede
     for something that only covers the middle of it. */
}

function closeTaskUpdate(){
  const ov = document.getElementById('tupOv');
  if(ov) ov.classList.remove('is-open');
  document.body.style.overflow = '';
  TUP_TASK = null; TUP_TARGET = null; TUP_FILES = [];
}

function tupPickStatus(k){ TUP_STATUS = k; tupRender(); }

function tupAcceptFiles(list){
  const files = Array.prototype.slice.call(list || []);
  files.forEach(f => {
    const isVid = /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v)$/i.test(f.name || '');
    TUP_FILES.push({id: ++__tupSeq, name: f.name || (isVid ? 'clip.mp4' : 'photo.jpg'), isVid});
  });
  tupRender();
}
function tupRemoveFile(id, ev){
  if(ev) ev.stopPropagation();
  TUP_FILES = TUP_FILES.filter(f => f.id !== id);
  tupRender();
}

/* What's missing for the status currently selected, in the order the form
   reads. Returns '' when the post is allowed. */
/* The only bar: the post has to contain something. A status move, a note or
   a file each clears it on its own. */
function tupBlockedReason(){
  if(!TUP_TARGET) return 'Nothing to post yet';
  const note = (document.getElementById('tupNote') || {}).value || '';
  const changed = TUP_TARGET.kind === 'group'
    ? !!TUP_STATUS
    : (() => { const t = TASKS.find(x => x.id === TUP_TASK);
               return !!t && TUP_STATUS !== taskCurrentStatusKey(t); })();
  if(!changed && !note.trim() && !TUP_FILES.length) return 'Nothing to post yet';
  return '';
}

function tupRender(){
  if(!TUP_TARGET) return;
  const isGroup = TUP_TARGET.kind === 'group';
  const t = isGroup ? null : TASKS.find(x => x.id === TUP_TASK);
  if(!isGroup && !t) return;
  const cur = isGroup ? null : taskCurrentStatusKey(t);
  const opts = isGroup
    ? TUP_STATUSES.filter(o => o.key === 'in_progress' || o.key === 'complete')
    : TUP_STATUSES;
  document.getElementById('tupStatuses').innerHTML = opts.map(o => {
    const on  = o.key === TUP_STATUS;
    const now = o.key === cur;
    /* Selected takes the pill's own colour rather than a single accent, so
       picking Rework in here looks like the Rework tag it will produce.
       Current is a dot, not a word: it's a marker on the option, and the
       label was competing with the option's own name for the same line. */
    const cls = (typeof STATUS !== 'undefined' && STATUS[o.key]) ? STATUS[o.key].cls : 's-notstarted';
    return `<button type="button" class="tup-status ${cls}${on ? ' is-on' : ''}${now ? ' is-now' : ''}"
      onclick="tupPickStatus('${o.key}')" title="${now ? 'Current status' : ''}">
      ${esc(o.label)}
    </button>`;
  }).join('');

  document.getElementById('tupFiles').innerHTML = TUP_FILES.map(f => `
    <div class="tup-file">
      <span class="tup-file-ic">${f.isVid
        ? '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="13" height="12"/><path d="M15.5 10l6-3v10l-6-3"/></svg>'
        : '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14"/><circle cx="12" cy="12" r="3.4"/></svg>'}</span>
      <span class="tup-file-n">${esc(f.name)}</span>
      <button class="tup-file-x" onclick="tupRemoveFile(${f.id}, event)" aria-label="Remove">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>`).join('');

  /* The button keeps its name. It used to spell out what was missing, which
     only made sense while fields were required — now the one reason it can
     be disabled is an empty form, and "Update progress" greyed out says that
     as well as a sentence would. */
  const why = tupBlockedReason();
  const btn = document.getElementById('tupPost');
  btn.disabled = !!why;
  btn.textContent = 'Update progress';
}

/* One entry, not three edits. Media lands on the task, the note lands in
   the task's notes, and the status moves — all stamped together so the
   activity feed reads as a report rather than a scatter of field edits. */
function tupPost(){
  if(!TUP_TARGET || tupBlockedReason()) return;
  if(TUP_TARGET.kind === 'group') return _tupPostGroup();
  const t = TASKS.find(x => x.id === TUP_TASK);
  if(!t) return;
  const note = ((document.getElementById('tupNote') || {}).value || '').trim();
  const who = (typeof _pmMe === 'function') ? _pmMe() : 'Field agent';
  const walk = (typeof _vidWalkForStage === 'function') ? _vidWalkForStage() : 'progress_1';

  let nextPid = (typeof PHOTOS !== 'undefined') ? PHOTOS.reduce((n,p) => Math.max(n, p.id||0), 0) : 0;
  let added = 0, vids = 0;
  TUP_FILES.forEach((f, i) => {
    if(f.isVid){
      /* Video files to the group, not the task. Footage covers a room; the
         frames pulled out of it are what belong to a line of work. Keeping
         that rule here stops the composer quietly inventing a second one. */
      if(typeof addVideoRecord === 'function'){ addVideoRecord({name:f.name, room:t.room, dur:null, by:who}); vids++; }
    } else {
      PHOTOS.push({id: ++nextPid, seed: 900 + __tupSeq + i, room: t.room, kind:'task', task: t.code,
                   walk, source:'uploaded', by: who, addedAt: Date.now() + i});
      added++;
    }
  });
  if(added) t.photos = (t.photos || 0) + added;
  if(note){
    if(typeof USER_NOTES !== 'undefined'){
      if(!USER_NOTES[t.id]) USER_NOTES[t.id] = [];
      /* Carries the status it was posted with, so the drawer can show which
         progress update a note came from — a "grout is off" note reads very
         differently once you know it was filed alongside a move to Rework. */
      USER_NOTES[t.id].unshift({who, role:'Field', when:'just now', body:note, status:TUP_STATUS});
    }
    t.notes = (t.notes || 0) + 1;
  }
  if(typeof setTaskStatus === 'function') setTaskStatus(t.id, TUP_STATUS);
  else { t.status = TUP_STATUS; if(typeof renderAll === 'function') renderAll(); }

  const bits = [];
  const lbl = (TUP_STATUSES.find(o => o.key === TUP_STATUS) || {}).label || '';
  bits.push(lbl);
  if(added) bits.push(added + (added === 1 ? ' photo' : ' photos'));
  if(vids)  bits.push(vids + (vids === 1 ? ' video' : ' videos'));
  if(note)  bits.push('note');
  closeTaskUpdate();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Update posted · ' + bits.join(' · '));
}

/* A group post spreads the status across its tasks and files its note and
   media at the group. Rework and Completed are skipped, same as the rule the
   header button followed — a bulk move shouldn't overwrite a specific
   instruction about one task, and Completed is already past the end. */
function _tupPostGroup(){
  const g = (typeof groupTasks === 'function') ? groupTasks(TASKS).find(x => x.key === TUP_TARGET.key) : null;
  if(!g) return;
  const note = ((document.getElementById('tupNote') || {}).value || '').trim();
  const who = (typeof _pmMe === 'function') ? _pmMe() : 'Field agent';
  const walk = (typeof _vidWalkForStage === 'function') ? _vidWalkForStage() : 'progress_1';

  let moved = 0;
  if(TUP_STATUS){
    g.items.forEach(t => {
      const k = taskCurrentStatusKey(t);
      if(k === 'needs_rework' || k === 'complete') return;
      t.status = TUP_STATUS;
      moved++;
    });
  }

  let nextPid = (typeof PHOTOS !== 'undefined') ? PHOTOS.reduce((n,p) => Math.max(n, p.id||0), 0) : 0;
  let added = 0, vids = 0;
  TUP_FILES.forEach((f, i) => {
    if(f.isVid){
      if(typeof addVideoRecord === 'function'){ addVideoRecord({name:f.name, room:g.name, dur:null, by:who}); vids++; }
    } else {
      PHOTOS.push({id: ++nextPid, seed: 900 + __tupSeq + i, room: g.name, kind:'group', task:null,
                   walk, source:'uploaded', by: who, addedAt: Date.now() + i});
      added++;
    }
  });

  if(note && typeof USER_NOTES !== 'undefined'){
    const key = 'grp:' + g.key;
    if(!USER_NOTES[key]) USER_NOTES[key] = [];
    USER_NOTES[key].unshift({who, role:'Field', when:'just now', body:note, status:TUP_STATUS});
  }

  const bits = [];
  if(moved){
    const lbl = (TUP_STATUSES.find(o => o.key === TUP_STATUS) || {}).label || '';
    bits.push(`${moved} task${moved === 1 ? '' : 's'} → ${lbl}`);
  }
  if(added) bits.push(added + (added === 1 ? ' photo' : ' photos'));
  if(vids)  bits.push(vids + (vids === 1 ? ' video' : ' videos'));
  if(note)  bits.push('note');
  const skipped = TUP_STATUS ? g.items.length - moved : 0;
  closeTaskUpdate();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function'){
    toast(`${g.name} · ${bits.join(' · ')}${skipped ? ` · ${skipped} left as ${skipped === 1 ? 'is' : 'they are'}` : ''}`);
  }
}

function _tupEnsureDom(){
  if(document.getElementById('tupOv')) return;
  const w = document.createElement('div');
  w.innerHTML = `
  <div class="vid-ov" id="tupOv" role="dialog" aria-modal="true" aria-label="Update progress">
    <div class="vid-modal tup-modal">
      <button class="vid-close" onclick="closeTaskUpdate()" aria-label="Close">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      <div class="vid-head">
        <span class="vid-eyebrow">Update progress</span>
        <h2 id="tupTitle"></h2>
        <p class="tup-sub" id="tupSub"></p>
      </div>
      <div class="vid-body">
        <div class="tup-lbl">Status</div>
        <div class="tup-statuses" id="tupStatuses"></div>
        <div class="tup-lbl">Note</div>
        <textarea class="tup-note" id="tupNote" rows="3" placeholder="What changed, what to watch for…" oninput="tupRender()"></textarea>

        <div class="tup-lbl">Photos and video</div>
        <div class="tup-drop" id="tupDrop" tabindex="0" role="button">
          <svg viewBox="0 0 24 24"><path d="M12 16V4M12 4l-5 5M12 4l5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
          <span>Drag files here, or <b>browse</b></span>
        </div>
        <input type="file" id="tupPicker" multiple hidden
               accept="image/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm">
        <div class="tup-files" id="tupFiles"></div>
      </div>
      <div class="vid-foot">
        <div class="vid-btn-row">
          <button class="vid-btn ghost" onclick="closeTaskUpdate()">Cancel</button>
          <button class="vid-btn primary" id="tupPost" onclick="tupPost()">Post update</button>
        </div>
      </div>
    </div>
  </div>`;
  while(w.firstElementChild) document.body.appendChild(w.firstElementChild);
  const drop = document.getElementById('tupDrop');
  const pick = document.getElementById('tupPicker');
  drop.addEventListener('click', () => pick.click());
  drop.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); pick.click(); } });
  pick.addEventListener('change', e => { tupAcceptFiles(e.target.files); pick.value = ''; });
  ['dragenter','dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('is-drag'); }));
  ['dragleave','drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('is-drag'); }));
  drop.addEventListener('drop', e => tupAcceptFiles(e.dataTransfer && e.dataTransfer.files));
}

/* ══════════════════════════════════════════════════════════════════
   VIDEO TO SCOPE — Step 1 origination flow
   Upload → Analyzing → Complete. Three overlays, one state object.

   The flow stops at Complete on purpose. "Review scope" closes out and
   leaves the draft where it was; seeing the drafted tasks is Step 2 in
   the demo picker, not something this modal fakes into the sidebar.

   Validation is real, not staged: type, size and duration all come off
   the file itself, duration by loading metadata into a detached video
   element. A codec the browser can't decode still uploads — we just
   can't show its length, and rejecting on that would fail files the
   backend would accept.
   ══════════════════════════════════════════════════════════════════ */
const VID_MAX_FILES   = 10;
/* 2 GB, matching what the requirements say. The check was 500 MB while the
   copy now promises 2 gig — a file between the two would have been accepted
   by the rules and refused by the validator. */
const VID_MAX_BYTES   = 2 * 1024 * 1024 * 1024;   // 2 GB per file
const VID_MAX_SECONDS = 120;                 // 2 minutes per file
const VID_TYPES = ['video/mp4','video/quicktime','video/webm','video/x-m4v'];
const VID_EXTS  = ['mp4','mov','webm','m4v'];
const VID_ADDRESS = '3484 South Main Street';

let VID_FILES = [];       // staged rows for this batch
let __vidSeq   = 0;
let __vidTimers = [];

function _vidFmtSize(b){
  const mb = b / 1048576;
  if(mb >= 1024) return (mb/1024).toFixed(1) + ' GB';
  if(mb < 1)     return Math.max(1, Math.round(b/1024)) + ' KB';
  return (mb < 10 ? mb.toFixed(1) : Math.round(mb)) + ' MB';
}
function _vidFmtDur(sec){
  if(!isFinite(sec) || sec <= 0) return '';
  const m = Math.floor(sec/60), ss = Math.round(sec%60);
  return m + ':' + String(ss).padStart(2,'0');
}
function _vidExt(name){ return String(name||'').split('.').pop().toLowerCase(); }

/* Reads duration without playing anything. Resolves to null when the
   browser can't decode the container — MOV in particular. */
function _vidReadDuration(file){
  return new Promise(resolve => {
    let url = '';
    try{ url = URL.createObjectURL(file); }catch(e){ return resolve(null); }
    const v = document.createElement('video');
    let done = false;
    const finish = d => {
      if(done) return; done = true;
      try{ URL.revokeObjectURL(url); }catch(e){}
      resolve(d);
    };
    v.preload = 'metadata';
    v.onloadedmetadata = () => finish(isFinite(v.duration) ? v.duration : null);
    v.onerror = () => finish(null);
    setTimeout(() => finish(null), 4000);   // never hang the row on a bad decode
    v.src = url;
  });
}

/* ── DOM ──────────────────────────────────────────────────────────
   Built on first open rather than shipped in the body, so the three
   overlays cost nothing on the stages that never reach them. */
function _vidEnsureDom(){
  if(document.getElementById('vidOv')) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = `
  <div class="vid-ov" id="vidOv" role="dialog" aria-modal="true" aria-label="Upload walkthrough videos">
    <div class="vid-modal">
      <button class="vid-close" onclick="closeVideoUpload()" aria-label="Close">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      <div class="vid-head">
        <span class="vid-eyebrow">Scope Origination</span>
        <h2>Upload walkthrough videos</h2>
        <p>Kai analyzes the footage and drafts a scope for your review.</p>
      </div>
      <div class="vid-body">
        <div class="vid-dz" id="vidDz" tabindex="0" role="button" aria-label="Choose videos or photos">
          <svg class="vid-dz-icon" viewBox="0 0 24 24"><path d="M12 16V4M12 4l-5 5M12 4l5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
          <div class="vid-dz-title">Drag and drop videos or photos</div>
          <div class="vid-dz-sub">or <span class="vid-dz-browse">browse files</span> to upload</div>
          ${''/* Requirements are stated once, on the empty state that sends
                 you here. Repeating them inside the picker restated the
                 terms at the moment someone had already accepted them, and
                 anything a file actually fails is reported per row. */}
        </div>
        <input type="file" id="vidPicker" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v,image/jpeg,image/png,image/heic,.jpg,.jpeg,.png,.heic" multiple hidden>
        <div class="vid-list" id="vidList"></div>
        <!-- The choice lands here once the files are in, so upload and
             intent are one dialog rather than two. -->
        <div class="vid-intent" id="vidIntent"></div>
      </div>
      <div class="vid-foot">
        <span class="vid-hint" id="vidHint"></span>
        <div class="vid-btn-row">
          <button class="vid-btn ghost" onclick="closeVideoUpload()">Cancel</button>
          <!-- No Upload button. Files upload as they are dropped and the
               choice appears when they land, so the only thing left to
               press is the decision itself. -->
        </div>
      </div>
    </div>
  </div>

  <div class="vid-ov" id="vidAnOv" role="dialog" aria-modal="true" aria-label="Analyzing">
    <div class="vid-analyze">
      <div class="vid-an-eyebrow">${VID_ADDRESS}</div>
      <div class="vid-an-title" id="vidAnTitle">Organizing your scope</div>
      <div class="vid-spin">
        <svg viewBox="0 0 82 81" aria-hidden="true">
          <path class="kai-roof" d="M81.4865 36.3526V54.5871L40.7206 13.7178L0.0193846 54.5225V36.288L36.2169 0H45.2243L81.4865 36.3526Z"/>
          <path class="kai-base" d="M81.48 80.8274H0V68.2403H81.48V80.8274Z"/>
        </svg>
      </div>
      <div class="vid-track"><i id="vidAnBar"></i></div>
      <div class="vid-an-meta"><span id="vidAnStep">Reading the footage</span><span id="vidAnPct">0%</span></div>
    </div>
  </div>

  <div class="vid-ov" id="vidDoneOv" role="dialog" aria-modal="true" aria-label="Scope ready">
    <div class="vid-confirm">
      <div class="vid-hero">
        <span class="vid-eyebrow">Capture complete · ${VID_ADDRESS}</span>
        <h2>Your scope is ready to review.</h2>
        <p>Kai analyzed the footage, drafted tasks into the rooms in your scope, and pulled frames from the video onto them.</p>
      </div>
      <div class="vid-cbody">
        <div class="vid-cap">Captured in the field</div>
        <div class="vid-stats" id="vidStats"></div>
        <div class="vid-capby" id="vidCapBy"></div>
        <div class="vid-jump-cap" id="vidJumpCap" hidden>Jump to a group</div>
        <div class="vid-jump" id="vidJump" hidden></div>
        <button class="vid-cta" onclick="vidFinish()">Review scope →</button>
      </div>
    </div>
  </div>`;
  while(wrap.firstElementChild) document.body.appendChild(wrap.firstElementChild);

  const dz = document.getElementById('vidDz');
  const picker = document.getElementById('vidPicker');
  dz.addEventListener('click', () => { if(!dz.classList.contains('is-full')) picker.click(); });
  dz.addEventListener('keydown', e => {
    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); dz.click(); }
  });
  picker.addEventListener('change', e => { vidAcceptFiles(e.target.files); picker.value = ''; });
  ['dragenter','dragover'].forEach(ev => dz.addEventListener(ev, e => {
    e.preventDefault(); if(!dz.classList.contains('is-full')) dz.classList.add('is-drag');
  }));
  ['dragleave','drop'].forEach(ev => dz.addEventListener(ev, e => {
    e.preventDefault(); dz.classList.remove('is-drag');
  }));
  dz.addEventListener('drop', e => {
    if(dz.classList.contains('is-full')) return;
    vidAcceptFiles(e.dataTransfer && e.dataTransfer.files);
  });
}

/* ── open / close ── */
/* Kept for the review, which does take the page. The shell dims its own nav
   so the takeover doesn't stop at the iframe edge. */
function _vidScrim(on){
  try{ window.parent && window.parent.postMessage({type:'kai-photo-overlay', open:!!on}, '*'); }catch(e){}
}
function _vidShow(id){
  ['vidOv','vidAnOv','vidDoneOv'].forEach(k => {
    const el = document.getElementById(k);
    if(el) el.classList.toggle('is-open', k === id);
  });
  document.body.style.overflow = id ? 'hidden' : '';
  /* The upload picker and the analysing panel are dialogs — they float over
     the page rather than taking it, so the shell stays lit. Only the review,
     which is full-bleed, dims the nav, and it raises that itself. Dimming
     from here meant the shell receded the moment the picker opened. */
}
/* Two entry points, one flow. 'origin' is Step 1, where the video builds the
   scope from nothing. 'add' is every later stage, where a scope already
   exists and the footage extends it. Only the copy and the summary differ —
   the picker, the validation and the drafting modal are identical, because
   from the user's side it's the same act. */
let VID_MODE = 'origin';
const VID_COPY = {
  origin: {eyebrow:'Scope origination', title:'Upload walkthrough videos',
           sub:'Kai analyzes the footage and drafts a scope for your review.'},
  add:    {eyebrow:'Add to scope',      title:'Upload videos or photos',
           sub:'Kai analyzes any footage and adds to the scope you already have. Photos go straight to the reel.'},
};
/* ── What to do with a dropped video ───────────────────────────────────
   A dropped clip has two possible intents and the drop location cannot
   tell them apart: it might be a record to keep on that row, or it might
   be footage for Kai to read. Asking once, at the moment of the drop, is
   what separates them — and it is why the drop location never has to be
   trusted as an instruction.

   Say yes and the footage always goes through the same split, wherever it
   was dropped. The output still lands where the content belongs — video
   about one task edits that task — but if it wanders into another room,
   that room gets flagged too. Nobody has to have known in advance. */
let V2G_INTENT_TARGET = null;
/* Rooms Kai is still splitting out of the upload. */
let V2G_ORG = null;
/* Is there anything to attach a clip to yet? Groups with tasks, or footage
   already split — either means a row exists that a video can simply sit on. */
function _v2gCanStore(){
  if(typeof V2G_LIVE !== 'undefined' && V2G_LIVE) return true;
  if((typeof TASKS !== 'undefined') && TASKS.length > 0) return true;
  /* A first upload onto an empty scope has somewhere to go after all.
     Splitting the walkthrough by room is what creates the rows, and the
     split does not depend on Kai reading the audio — so Just add lands a
     clip on each group, marked Not run, with Run sitting on every one of
     them. Withholding the option here forced a decision about drafting on
     someone who had only meant to bank the footage. */
  if(typeof v2gInit === 'function'){
    const v = v2gInit();
    return !!(v && v.groups && v.groups.length);
  }
  return false;
}

/* The three cards, shared by the standalone chooser and the upload modal
   so there is one definition of the choice. */
function v2gIntentCardsHtml(){
  return `<div class="v2gi-opts${_v2gCanStore() ? ' is-two' : ' is-one'}">
      <!-- "Just add" needs somewhere to add it to. On a scope with no groups
           and no tasks there is no row to attach a clip to, so the choice is
           only how Kai should read it. Create a task by hand and the option
           appears. -->
      ${_v2gCanStore() ? `<button class="v2gi-opt" onclick="v2gPickIntent('store')">
        <span class="v2gi-ico"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="8" width="17" height="16"/><path d="M21 13l7-4v14l-7-4"/></svg></span>
        <span class="v2gi-opt-n">Just add</span>
        <!-- On a first upload there is no "here" yet: the clip is split by
             room either way, and what is being declined is only the
             reading. Later, the drop location is the answer. -->
        <span class="v2gi-opt-s">${(typeof V2G_LIVE !== 'undefined' && V2G_LIVE)
          ? 'Adds it here. Run later.' : 'Organize. Run later.'}</span>
      </button>` : ''}
      <button class="v2gi-opt" onclick="v2gPickIntent('run')">
        <span class="v2gi-tag">Fastest</span>
        <span class="v2gi-ico"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 3L6 18h9l-1 11 12-15h-9z"/></svg></span>
        <span class="v2gi-opt-n">Run Kai AI</span>
        <span class="v2gi-opt-s">Builds the scope now.</span>
      </button>
      <!-- No "Add audio first". The question at the drop is what to do with
           the footage, and recording is not a third answer to it — it is
           something you do to a group once the clips are on their rows,
           which is exactly where Just add leaves you. v2gPickIntent still
           takes 'audio' so the recording mode has a way in. -->
    </div>`;
}

function v2gAskIntent(target){
  V2G_INTENT_TARGET = target || 'scope';
  let el = document.getElementById('v2gIntent');
  if(!el){
    el = document.createElement('div');
    el.id = 'v2gIntent';
    el.className = 'v2gi-scrim';
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="v2gi-card" role="dialog" aria-label="What should Kai do with this video?">
    <div class="v2gi-hd">
      <div class="v2gi-t">What should Kai do with this video?</div>
      <button class="v2gi-x" onclick="v2gCloseIntent()" aria-label="Cancel">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg>
      </button>
    </div>
    ${v2gIntentCardsHtml()}
    </div>
  </div>`;
  el.classList.add('on');
}
function v2gCloseIntent(){
  const el = document.getElementById('v2gIntent');
  if(el) el.classList.remove('on');
}

/* ── Recording mode ──────────────────────────────────────────────────
   Choosing "Add audio first" is a statement of what they are about to do,
   and recording happens in the panel — so the panel opens rather than
   making them click to confirm something they just said. It stays open as
   they move between groups, swapping to each group's clip, because the
   loop is record → run → next group seven times and closing it each time
   would mean reopening it each time. Minimising ends the mode.

   Run Kai AI deliberately does not do this: they asked not to be involved,
   and a panel over a third of the editor would cover the walk they chose
   to watch. */
let V2G_RECMODE = false;
function v2gOpenForRecording(){
  V2G_RECMODE = true;
  /* Audio expanded, everything else folded — it is the reason the panel
     is open. */
  if(typeof POV_OPEN !== 'undefined') POV_OPEN = {audio:true, stills:false, details:false};
  setTimeout(v2gSyncRecPanel, 120);
}
function v2gSyncRecPanel(){
  const room = (typeof selGroupKey !== 'undefined' && selGroupKey) ? selGroupKey : null;
  if(!room) return;
  const g = (typeof v2gFor === 'function') ? v2gFor(room) : null;
  if(!g || !g.vidId) return;
  const open = (() => { const m = document.getElementById('poModal'); return !!m && m.classList.contains('is-open'); })();
  /* Recording mode has to be able to open the panel, not only follow one
     that is already open — "Add audio first" was setting the mode and then
     returning here to find nothing to sync, so the choice did nothing
     visible and the recorder stayed two clicks away. Closing the panel is
     still what ends the mode, so this cannot fight the user. */
  if(!open){
    if(!V2G_RECMODE) return;
    if(typeof POV_OPEN !== 'undefined') POV_OPEN = {audio:true, stills:false, details:false};
    if(typeof openVideoModal === 'function') openVideoModal(g.vidId);
    return;
  }
  /* Follow in recording mode, and also whenever the panel is sitting on
     the property walkthrough: clicking into a room from the scope view is
     a request to work on that room, and leaving the whole-property clip
     loaded meant the audio for the room you just opened was two more
     clicks away — find its tile, open it. Once you are on a group's own
     clip, navigating away without recording mode leaves it alone. */
  const cur = (typeof VIDEOS !== 'undefined' && typeof poVideoId !== 'undefined')
    ? VIDEOS.find(x => x.id === poVideoId) : null;
  const onScopeClip = !!cur && !!cur.scope;
  if(!V2G_RECMODE && !onScopeClip) return;
  if(typeof poVideoId !== 'undefined' && poVideoId === g.vidId) return;   // already showing it
  /* Land on audio — it is why the panel followed you here. */
  if(typeof POV_OPEN !== 'undefined') POV_OPEN = {audio:true, stills:false, details:false};
  if(typeof openVideoModal === 'function') openVideoModal(g.vidId);
  /* Clicking a room on the walkthrough is a request to watch that room,
     so it plays rather than waiting for a second click on the transport. */
  setTimeout(() => { if(typeof POV !== 'undefined' && POV && !POV.playing && typeof povToggle === 'function') povToggle(); }, 90);
}

function v2gPickIntent(kind){
  /* Full-flow demo, step 2: on the crawl job Kai organises the upload,
     then each group lands and Kai reads it. Both cards lead there. */
  if(typeof IS_CRAWL !== 'undefined' && IS_CRAWL && typeof vidRunAnalyze === 'function'){
    v2gCloseIntent(); VID_MODE = 'origin'; vidRunAnalyze(); return;
  }
  v2gCloseIntent();
  /* The cards can live in the upload modal now, so that closes too. */
  if(typeof closeVideoUpload === 'function' && document.querySelector('#vidIntent.on')) closeVideoUpload();
  v2gInit();

  /* A first upload and a later one are different events. The first splits
     an empty scope and drafts it; a later one arrives against tasks that
     already exist, so it updates, contradicts and duplicates them — which
     is what produces the flags and the banners. v2gAddFootage already
     carries that second-batch spec; the chooser only decides whether to
     run it, record first, or leave it alone. */
  const isSecond = (typeof TASKS !== 'undefined') && TASKS.some(t => t._v2g);

  if(kind === 'store'){
    /* Declined, not discarded. The tiles read Not run and Run is still
       there, so changing their mind later costs one click. */
    const firstBatch = !isSecond && !V2G_LIVE;
    if(typeof v2gSyncVideos === 'function') v2gSyncVideos();
    V2G_LIVE = true;
    if(firstBatch){
      /* The split still happens and is still worth watching — it is the
         one thing Kai did do. Same reveal as a run, without the reading:
         rooms resolve one at a time instead of a whole property appearing
         between two frames. Stays on the scope view, where the result of
         a sort is legible. */
      V2G_ORG = new Set(V2G.groups.map(g => g.room));
      const _n = V2G.groups.length;
      if(typeof kaiTick === 'function') kaiTick({phase:'organizing', done:0, total:_n, pct:null});
      if(typeof renderAll === 'function') renderAll();
      V2G.groups.forEach((g, i) => setTimeout(() => {
        V2G_ORG.delete(g.room);
        if(!V2G_ORG.size) V2G_ORG = null;
        if(typeof kaiTick === 'function'){
          if(V2G_ORG) kaiTick({done: i + 1});
          else kaiTickEnd('Split into ' + _n + ' groups · not read by Kai');
        }
        if(typeof renderAll === 'function') renderAll();
      }, 260 * (i + 1)));
      return;
    }
    /* A later batch has real work to do even when Kai is not reading it:
       the clip has to be attached to its groups and those groups have to
       say they are carrying footage nobody has read. v2gAddFootage is what
       does that — skipping it meant Just add closed the modal and changed
       nothing at all. */
    if(isSecond && typeof v2gAddFootage === 'function'){
      const n = v2gAddFootage({quiet:true});
      if(typeof toast === 'function')
        toast('New video on ' + n + (n === 1 ? ' group' : ' groups') + ' · not read by Kai');
      return;
    }
    if(typeof renderAll === 'function') renderAll();
    if(typeof toast === 'function') toast('Video added · not read by Kai');
    return;
  }

  if(isSecond){
    v2gAddFootage();                       // marks the groups, lands on the first
  } else {
    V2G.groups.forEach(g => { g.add = {walk:'initial'}; });
    if(typeof v2gSyncVideos === 'function') v2gSyncVideos();
    V2G_LIVE = true;
    /* The split lands instantly, but a whole property appearing in the rail
       between two frames reads as though it was always there. Rooms clear
       one at a time so you can see Kai working through the footage — the
       data is identical either way, a second and a half later. */
    V2G_ORG = new Set(V2G.groups.map(g => g.room));
    const _orgN = V2G.groups.length;
    if(typeof kaiTick === 'function') kaiTick({phase:'organizing', done:0, total:_orgN, pct:null});
    if(typeof renderAll === 'function') renderAll();
    V2G.groups.forEach((g, i) => setTimeout(() => {
      V2G_ORG.delete(g.room);
      if(!V2G_ORG.size) V2G_ORG = null;
      /* The split hands straight over to the run when there is one, so the
         ticker only closes out here if nothing is going to read them. */
      if(typeof kaiTick === 'function' && KAI_TICK && KAI_TICK.phase === 'organizing'){
        if(V2G_ORG) kaiTick({done: i + 1});
        else if(kind === 'audio') kaiTickEnd('Split into ' + _orgN + ' groups · add audio to run');
      }
      if(typeof renderAll === 'function') renderAll();
    }, 260 * (i + 1)));
    if(kind === 'audio'){
      if(typeof selectGroup === 'function' && typeof ROOMS !== 'undefined') selectGroup(ROOMS[0]);
      if(typeof renderAll === 'function') renderAll();
      v2gOpenForRecording();
      return;
    }
  }

  if(kind === 'audio'){
    if(typeof toast === 'function') toast('New footage on ' + V2G.groups.filter(g => g.add).length + ' groups · add audio to run');
    v2gOpenForRecording();
    return;
  }

  /* Run now: no recording stop. Every group that got footage is read, top
     to bottom, and the walk shows the first one being built rather than
     everything appearing at once. */
  const rooms = V2G.groups.filter(g => g.add).map(g => g.room);
  if(!rooms.length){ if(typeof toast === 'function') toast('Nothing new to read'); return; }
  /* The ticker carries the queue from here — one line that counts through
     the groups, in place of a toast per group. */
  if(typeof kaiQueueStart === 'function') kaiQueueStart(rooms);
  rooms.forEach((room, i) => {
    setTimeout(() => {
      if(i === 0 && typeof selectGroup === 'function') selectGroup(room);
      if(typeof v2gRun === 'function') v2gRun(room);
    }, i * 900);
  });
}

function openVideoUpload(mode){
  _vidEnsureDom();
  VID_MODE = (mode === 'add') ? 'add' : 'origin';
  const c = VID_COPY[VID_MODE];
  const eb = document.querySelector('#vidOv .vid-eyebrow');
  const h2 = document.querySelector('#vidOv .vid-head h2');
  const p  = document.querySelector('#vidOv .vid-head p');
  if(eb) eb.textContent = c.eyebrow;
  if(h2) h2.textContent = c.title;
  if(p)  p.textContent  = c.sub;
  VID_FILES = [];
  __vidNotice = ''; __vidNoticeUntil = 0;
  vidRenderList();
  _vidShow('vidOv');
}
function closeVideoUpload(){
  _vidStopTimers();
  VID_FILES = [];
  _vidShow(null);
}
function _vidStopTimers(){ __vidTimers.forEach(clearInterval); __vidTimers = []; }

/* The manual path was a text link under an "or" divider: build the scope by
   hand instead of uploading. Removed — adding a task from the rail was
   always available and never went through it, so it was a second door onto
   a room the user was already standing in.
*/


/* ── staging files ────────────────────────────────────────────────
   Every dropped file becomes a row. Rejects stay visible with their
   reason so one bad file in a batch of ten doesn't take the rest down
   with it, and so nobody re-picks the same file twice. */
function vidAcceptFiles(fileList){
  const files = Array.prototype.slice.call(fileList || []);
  if(!files.length) return;

  const room = VID_MAX_FILES - VID_FILES.length;
  const take = files.slice(0, Math.max(0, room));
  const overflow = files.length - take.length;
  let dupeCount = 0;

  take.forEach(f => {
    const ext = _vidExt(f.name);
    const typeOk = VID_TYPES.indexOf(f.type) !== -1 || VID_EXTS.indexOf(ext) !== -1;
    const row = {
      id: ++__vidSeq,
      name: f.name || 'video.mp4',
      size: f.size || 0,
      dur: null,
      pct: 0,
      state: 'checking',      // checking | uploading | ready | bad
      reason: '',
    };
    /* Same file twice. Name and size together are as close to an identity
       as we get client-side, and it catches the real case: dragging the
       same walkthrough in again after losing track of what was added. */
    const dupe = VID_FILES.some(x => x.name === row.name && x.size === row.size);
    if(dupe){
      row.state = 'bad';
      row.reason = 'Already added';
      dupeCount++;
    } else if(!typeOk){
      row.state = 'bad';
      row.reason = 'Unsupported format';
    } else if(f.size > VID_MAX_BYTES){
      row.state = 'bad';
      row.reason = _vidFmtSize(f.size) + ' · over the 2 GB limit';
    }
    VID_FILES.push(row);

    if(row.state === 'bad'){ vidRenderList(); return; }

    _vidReadDuration(f).then(d => {
      const r = VID_FILES.find(x => x.id === row.id);
      if(!r) return;
      r.dur = d;
      if(d !== null && d > VID_MAX_SECONDS){
        r.state = 'bad';
        r.reason = _vidFmtDur(d) + ' · over the 2 min limit';
        vidRenderList();
        return;
      }
      _vidStartUpload(r);
    });
  });

  vidRenderList();
  if(dupeCount > 0){
    _vidHintError(dupeCount === 1
      ? 'That video is already in this upload'
      : dupeCount + ' of these are already in this upload');
  } else if(overflow > 0){
    _vidHintError('10 per batch · ' + overflow + ' not added');
  }
}

/* Simulated transfer. The bar is the only part of this flow that isn't
   real — there's no endpoint behind it. */
function _vidStartUpload(row){
  row.state = 'uploading';
  row.pct = 0;
  vidRenderList();
  const t = setInterval(() => {
    const r = VID_FILES.find(x => x.id === row.id);
    if(!r || r.state === 'bad'){ clearInterval(t); return; }
    r.pct += 12 + Math.random() * 18;
    if(r.pct >= 100){
      r.pct = 100; r.state = 'ready'; clearInterval(t);
      /* The upload finishing is the trigger, not a button press. Asking
         them to click Upload on files that have already uploaded made the
         button a formality between them and the only real decision. */
      if(typeof vidMaybeRevealIntent === 'function') vidMaybeRevealIntent();
    }
    vidRenderList();
  }, 180);
  __vidTimers.push(t);
}

function vidRemoveFile(id, ev){
  if(ev) ev.stopPropagation();
  VID_FILES = VID_FILES.filter(x => x.id !== id);
  vidRenderList();
}

function _vidRowSub(r){
  const size = r.size ? _vidFmtSize(r.size) : '';
  const dur  = _vidFmtDur(r.dur);
  if(r.state === 'bad')       return r.reason;
  if(r.state === 'checking')  return 'Checking…';
  if(r.state === 'uploading') return 'Uploading… ' + Math.round(r.pct) + '%';
  return [size, dur, 'Ready'].filter(Boolean).join(' · ');
}

/* A notice has to outlive the next render — rows finish uploading a beat
   after the drop, and the re-render that follows was wiping the reason the
   eleventh file never appeared. Sticky for four seconds instead. */
let __vidNotice = '';
let __vidNoticeUntil = 0;
function _vidHintError(msg){
  __vidNotice = msg;
  __vidNoticeUntil = Date.now() + 4000;
  vidRenderList();
  setTimeout(vidRenderList, 4100);
}

function vidRenderList(){
  const list = document.getElementById('vidList');
  if(!list) return;
  list.innerHTML = VID_FILES.map(r => `
    <div class="vid-row${r.state === 'bad' ? ' is-bad' : ''}">
      <div class="vid-row-top">
        <div class="vid-thumb">
          <svg viewBox="0 0 24 24">${
            r.state === 'bad'
              ? '<path d="M12 7v6M12 16.5v.5" stroke-linecap="round"/><path d="M12 3l9 17H3l9-17z" stroke-linejoin="round"/>'
              : '<rect x="2" y="5" width="14" height="14"/><path d="M16 9l6-3v12l-6-3"/>'
          }</svg>
        </div>
        <div class="vid-info">
          <div class="vid-name">${esc(r.name)}</div>
          <div class="vid-sub">${esc(_vidRowSub(r))}</div>
        </div>
        <button class="vid-x" onclick="vidRemoveFile(${r.id}, event)" aria-label="Remove ${esc(r.name)}">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="vid-bar"><i style="width:${r.state === 'ready' ? 100 : (r.state === 'uploading' ? Math.round(r.pct) : 0)}%"></i></div>
    </div>`).join('');

  const ready = VID_FILES.filter(r => r.state === 'ready').length;
  const bad   = VID_FILES.filter(r => r.state === 'bad').length;
  const busy  = VID_FILES.some(r => r.state === 'uploading' || r.state === 'checking');

  const btn = document.getElementById('vidAnalyzeBtn');
  if(btn) btn.disabled = !(ready > 0 && !busy);

  const dz = document.getElementById('vidDz');
  if(dz) dz.classList.toggle('is-full', VID_FILES.length >= VID_MAX_FILES);

  const h = document.getElementById('vidHint');
  if(h){
    h.classList.remove('is-bad');
    if(__vidNotice && Date.now() < __vidNoticeUntil){
      h.textContent = __vidNotice;
      h.classList.add('is-bad');
    }
    else if(!VID_FILES.length){ h.textContent = ''; }
    else if(busy){ h.textContent = 'Uploading ' + VID_FILES.length + ' of ' + VID_MAX_FILES; }
    else if(bad){
      h.textContent = ready + ' ready · ' + bad + ' can\u2019t be used';
      h.classList.add('is-bad');
    }
    else { h.textContent = ready + ' of ' + VID_MAX_FILES + ' ready'; }
  }
}

/* ── analyzing ── */
/* One intent for the batch, not one per clip: they were dropped together
   and they are one walkthrough as far as the person is concerned. */
/* Every file in, none bad: the choice appears. Waits for all of them,
   because one intent covers the batch. */
function vidMaybeRevealIntent(){
  if(!VID_FILES.length) return;
  if(!VID_FILES.every(f => f.state === 'ready' || f.state === 'bad')) return;
  if(!VID_FILES.some(f => f.state === 'ready')) return;
  vidRevealIntent();
}

function vidRevealIntent(){
  const host = document.getElementById('vidIntent');
  const foot = document.querySelector('#vidOv .vid-foot');
  if(!host || host.classList.contains('on')) return;   // already shown
  host.innerHTML = `<div class="vidi-q">What should Kai do with ${VID_FILES.length === 1 ? 'this video' : 'these videos'}?</div>`
    + v2gIntentCardsHtml();
  host.classList.add('on');
  /* The upload button has done its job; the choice is now the only thing
     left to make. */
  if(foot) foot.classList.add('is-done');
  host.scrollIntoView({block:'nearest', behavior:'smooth'});
}
/* Kept as-is for the older call sites. */
function vidUploadThenAsk(){ vidRevealIntent(); }

function vidRunAnalyze(){
  _vidStopTimers();
  // Drafting vs updating: at Step 1 there is no scope yet, so Kai is
  // writing one. Everywhere after, one already exists and is being added
  // to. Same modal, and the verb has to match which of the two is true.
  const _anT = document.getElementById('vidAnTitle');
  /* The first pass stitches the uploads and splits them across the groups.
     It is organising footage, not scoping — that happens per group, later. */
  if(_anT) _anT.textContent = (VID_MODE === 'add') ? 'Updating your scope' : 'Organizing your scope';
  _vidShow('vidAnOv');
  const bar = document.getElementById('vidAnBar');
  const pctEl = document.getElementById('vidAnPct');
  const stepEl = document.getElementById('vidAnStep');
  /* What it is actually doing, in order, rather than a spinner and a
     percentage that could mean anything. Five steps across the run. */
  const VID_STEPS = (VID_MODE === 'add')
    ? ['Reading the new footage', 'Matching it to the walkthrough',
       'Finding the rooms it covers', 'Placing it against the groups', 'Updating the scope']
    : ['Reading the footage', 'Stitching the uploads together',
       'Listening for the rooms', 'Splitting the video by group',
       'Matching the groups to your scope'];
  let pct = 0, step = -1;
  bar.style.width = '0'; pctEl.textContent = '0%';
  if(stepEl) stepEl.textContent = VID_STEPS[0];
  const t = setInterval(() => {
    pct += 1.6;
    const si = Math.min(VID_STEPS.length - 1, Math.floor(pct / (100 / VID_STEPS.length)));
    if(si !== step){ step = si; if(stepEl) stepEl.textContent = VID_STEPS[si]; }
    if(pct >= 100){
      clearInterval(t);
      bar.style.width = '100%'; pctEl.textContent = '100%';
      setTimeout(() => {
        if(VID_MODE === 'add'){
          /* No review overlay. The footage joins the groups it belongs to
             and the editor is where it gets worked, same as the first pass. */
          closeVideoUpload();
          if(typeof v2gAddFootage === 'function') v2gAddFootage();
          return;
        }
        /* Origin: Kai's first pass is done — the uploads are stitched and
           split against the groups. Hand straight to the editor rather than
           a separate review surface: from here it is just a scope. */
        closeVideoUpload();
        /* Full-flow demo: on the crawl job the walkthrough arrives group by
           group and Kai builds the scope as each one lands. */
        if(typeof IS_CRAWL !== 'undefined' && IS_CRAWL){
          try{ window.parent.postMessage({type:'kai-walk-uploaded'}, '*'); }catch(e){}
          return;
        }
        v2gInit();
        if(typeof VIDEOS !== 'undefined') VIDEOS.length = 0;   // the seeded demo videos are not this walkthrough
        v2gSyncVideos();
        V2G_LIVE = true;
        /* Step 2 is footage and nothing else. Stills, notes and tasks are
           what the second pass produces, so anything the template seeded
           comes off — otherwise a group looks scoped before it has been read. */
        if(typeof PHOTOS !== 'undefined') PHOTOS = PHOTOS.filter(p => p.kind === 'unsorted');
        if(typeof USER_NOTES !== 'undefined') USER_NOTES = {};
        const first = (typeof ROOMS !== 'undefined' && ROOMS[0]) ? ROOMS[0] : null;
        if(first && typeof selectGroup === 'function') selectGroup(first);
        else if(typeof renderAll === 'function') renderAll();
        if(typeof toast === 'function') toast('Video split across ' + V2G.groups.length + ' groups');
      }, 600);
      return;
    }
    bar.style.width = pct + '%';
    pctEl.textContent = Math.round(pct) + '%';
  }, 90);
  __vidTimers.push(t);
}

/* ── complete ─────────────────────────────────────────────────────
   Video count and total length are real, off the batch. Rooms comes
   from the scope's own group list, so it's labelled "in scope" rather
   than "covered" — the groups exist from the template whether or not
   the footage reached them.

   Task count is the one hardcode. This flow doesn't populate the
   sidebar, so there's nothing live to count, and the number has to
   match Step 2 · Populated draft, which is where the demo goes next.
   If that seed changes, change this with it. */
const VID_SEED_TASK_COUNT = 10;

function vidShowComplete(){
  // Both modes write into the same dialog, so origin has to put the copy
  // back rather than assume it. Opening add mode and then origin in one
  // session was showing add's headline over origin's numbers.
  document.querySelector('#vidDoneOv .vid-eyebrow').textContent = 'Capture complete · ' + VID_ADDRESS;
  document.querySelector('#vidDoneOv .vid-hero h2').textContent = 'Your scope is ready to review.';
  document.querySelector('#vidDoneOv .vid-hero p').textContent =
    'Kai analyzed the video, drafted tasks into the groups in your scope, and pulled frames onto them.';
  document.querySelector('#vidDoneOv .vid-cap').textContent = 'Captured in the field';
  document.querySelector('#vidDoneOv .vid-cta').textContent = 'Review scope →';
  const _j = document.getElementById('vidJump'); if(_j) _j.hidden = true;
  const _jc = document.getElementById('vidJumpCap'); if(_jc) _jc.hidden = true;

  const ready = VID_FILES.filter(r => r.state === 'ready');
  const totalDur = ready.reduce((n, r) => n + (r.dur || 0), 0);
  const durLabel = totalDur > 0 ? ' · ' + _vidFmtDur(totalDur) : '';
  const rooms = (typeof ROOMS !== 'undefined' && ROOMS.length) ? ROOMS.length : 0;

  document.getElementById('vidStats').innerHTML = `
    <div class="vid-stat">
      <div class="val">${rooms}</div>
      <div class="lab">Groups in scope</div>
    </div>
    <div class="vid-stat">
      <div class="val">${VID_SEED_TASK_COUNT}</div>
      <div class="lab">Tasks drafted</div>
    </div>
    <div class="vid-stat">
      <div class="val">${ready.length}</div>
      <div class="lab">Videos${durLabel}</div>
    </div>`;

  const who = (typeof _pmMe === 'function') ? _pmMe() : 'Field agent';
  document.getElementById('vidCapBy').textContent = 'Uploaded by ' + who + ' · just now · Kai web';

  _vidShow('vidDoneOv');
}

/* ── What the analysis produces (add mode) ────────────────────────
   The real work is a backend job. What matters for the prototype is that
   the scope visibly changes, because a summary that reports six new tasks
   over a sidebar that didn't move is the one thing a client will catch.

   One video per group is how these get shot, so N videos updates N groups.
   Empty groups fill first: watching Bathroom go from nothing to a priced
   task is the whole pitch, and it's a change you can see without hunting.

   Tasks land fully specified — product, quantity, price. That's the value
   claim, and it also shows why provenance can't ride on the status pill:
   these read Scoped, exactly like the tasks a person wrote. */
const VID_DRAFTED = {
  'Bathroom': [
    {name:'Toilet replacement', opt:'Replace : elongated two-piece, comfort height',
     product:'Glacier Bay 2-piece 1.1 GPF/1.6 GPF Dual Flush Elongated Toilet in White',
     qty:'1 ea', rate:'$180', cost:'$389', pcost:'$209', gc:'Apex Carpentry',
     desc:'Remove existing toilet and dispose. Set new wax ring and closet bolts, install replacement unit, reconnect supply and test for leaks.'},
    {name:'Vanity light fixture', opt:'Replace : 3-light bar, brushed nickel',
     product:'Hampton Bay 24 in. 3-Light Brushed Nickel Vanity Light',
     qty:'1 ea', rate:'$95', cost:'$164', pcost:'$69', gc:'Apex Carpentry',
     desc:'Remove existing fixture, verify box is rated and grounded, mount replacement bar and lamp.'},
  ],
  'Primary Bed': [
    {name:'Interior paint', opt:'Repaint : walls and ceiling, one coat primer plus two finish',
     product:'Behr Premium Plus Ultra Interior Eggshell Enamel, 5 gal',
     qty:'420 SF', rate:'$1.85', cost:'$952', pcost:'$175', gc:'Apex Carpentry',
     desc:'Patch nail holes and minor drywall damage, sand, spot prime, then two finish coats on walls and ceiling. Cut in at trim and closet.'},
  ],
  'Bedroom 2': [
    {name:'Carpet replacement', opt:'Replace : plush carpet with 8lb pad',
     product:'Home Decorators Collection Barons Court Textured Carpet',
     qty:'165 SF', rate:'$2.40', cost:'$693', pcost:'$297', gc:'Stone Bros',
     desc:'Pull and dispose existing carpet and pad. Inspect and re-nail loose subfloor, install new tack strip, pad and carpet. Transitions at closet and hall.'},
  ],
  'Garage': [
    {name:'Garage door opener', opt:'Replace : 1/2 HP belt drive with two remotes',
     product:'Chamberlain 1/2 HP Belt Drive Smart Garage Door Opener',
     qty:'1 ea', rate:'$210', cost:'$419', pcost:'$209', gc:'Apex Carpentry',
     desc:'Remove existing opener and rail. Mount new unit, set travel and force limits, program remotes and keypad, verify safety reverse.'},
  ],
  // `stills` names tasks that already exist and get frames attached rather
  // than being created. Kitchen carries both so one upload shows the whole
  // behaviour: Cabinets gains photos, Sink and faucet is new.
  'Kitchen': {
    stills: ['Cabinets', 'Countertops'],
    tasks: [
      {name:'Sink and faucet', opt:'Replace : undermount stainless with pull-down faucet',
       product:'Kraus Standart PRO 30 in. Undermount Single Bowl Stainless Steel Kitchen Sink',
       qty:'1 ea', rate:'$240', cost:'$589', pcost:'$349', gc:'Stone Bros',
       desc:'Remove existing sink and faucet. Set new undermount to the counter fabricator schedule, install faucet and disposal, reconnect supply and drain.'},
    ],
  },
  /* Rooms carry both halves of what a walkthrough produces: `stills` names
     tasks already in the scope that the footage adds evidence to, `tasks`
     are lines Kai drafted from it. Kitchen was the only room with both, so
     the review modal could only ever show one group with a mixed result. */
  'Living Room': {
    stills: ['Flooring', 'Paint'],
    tasks: [
    {name:'Ceiling fan', opt:'Replace : 52 in. fan with light kit',
     product:'Hampton Bay Rockport 52 in. LED Brushed Nickel Ceiling Fan',
     qty:'1 ea', rate:'$130', cost:'$249', pcost:'$119', gc:'Apex Carpentry',
     desc:'Remove existing fixture, confirm box is fan-rated, mount downrod and canopy, wire and balance blades.'},
    {name:'Baseboard repair', opt:'Repair : replace damaged run, paint to match',
     product:'Alexandria Moulding 5/8 in. x 5-1/4 in. Primed MDF Base',
     qty:'38 LF', rate:'$6.50', cost:'$247', pcost:'$112', gc:'Apex Carpentry',
     desc:'Remove damaged baseboard on the exterior wall, replace with matching profile, caulk and paint.'},
    ],
  },
  'Primary Bath': {
    stills: ['Shower wall and floor tile with waterproofing and linear drain', 'Toilet'],
    tasks: [
    {name:'Exhaust fan', opt:'Replace : 110 CFM vented to exterior',
     product:'Broan-NuTone 110 CFM Ceiling Bathroom Exhaust Fan',
     qty:'1 ea', rate:'$165', cost:'$268', pcost:'$103', gc:'Apex Carpentry',
     desc:'Remove existing fan housing. Install replacement, confirm duct runs to exterior termination rather than the attic, seal and test.'},
    {name:'Mirror and medicine cabinet', opt:'Replace : recessed, 24 in.',
     product:'Glacier Bay 24 in. x 30 in. Recessed Medicine Cabinet with Mirror',
     qty:'1 ea', rate:'$120', cost:'$318', pcost:'$198', gc:'Apex Carpentry',
     desc:'Remove surface mirror, cut and frame recess between studs, set cabinet and trim.'},
    ],
  },
};

/* ── Video records ────────────────────────────────────────────────
   Parallel to PHOTOS. A video belongs to one group: the 2 minute cap means
   people shoot room by room, so footage is group-scoped by default. The
   property-level case (a walkthrough spanning several groups) gets room:
   null when it comes up, which the media overlay will file the way it files
   Curbside photos.

   `walk` is derived from the stage the upload happened in, never chosen —
   draft is the initial walk, published is progress, closeout is closeout.
   That's the same taxonomy the photos use, so the overlay reads one field.

   Frame selection lands here later: a video already carries its own id, so
   frames picked from it can point back at it. */
let VIDEOS = [];
let _vidRecId = 0;

/* The upload entry point, rendered into the photo rows.
   Same gate the sidebar toolbar carried: draft with a scope in it, which is
   Step 2. Steps 5-7 come next by widening this; Step 1's empty state already
   offers the action, and Steps 3-4 are out for review.

   Styled as .sec-mod-add so it reads as part of the row's control set rather
   than a fifth kind of button on the same line. */
function videoUploadBtnHtml(){
  /* Adding media is Add, in each media section's own header, next to the
     reel it lands in. A second entry point in the tab bar was the same
     dialog reached from further away. */
  return '';
}

function _vidWalkForStage(){
  const m = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  if(m === 'closeout' || m === 'closeout-approved') return 'close_out';
  if(m === 'work') return 'progress_1';
  return 'initial';
}

function addVideoRecord({name, room, dur, by}){
  /* Same file name in the same room reuses the existing record. Re-uploading
     is the recovery path for something declined in review, so it has to be
     able to add stills to a video that's already in the gallery without
     putting a second copy of the video beside it. */
  const dupe = VIDEOS.find(v => v.name === name && v.room === (room || null));
  if(dupe) return dupe;
  const rec = {
    id: ++_vidRecId,
    name: name || 'walkthrough.mp4',
    room: room || null,
    dur: dur || null,
    walk: _vidWalkForStage(),
    by: by || ((typeof _pmMe === 'function') ? _pmMe() : 'Field agent'),
    at: Date.now(),
  };
  VIDEOS.push(rec);
  return rec;
}

/* Newest first, matching the photos beside them — the most recent upload
   leads its section wherever it lands. */
function videosForGroup(room){
  return VIDEOS.filter(v => v.room === room).sort((a, b) => (b.at || 0) - (a.at || 0));
}

/* No task-level association yet. Videos are shot per group and land on the
   group, so a task has none of its own — returning its group's videos here
   would put the same clip on every task in the room and claim a scope the
   footage doesn't have. Frame selection is what will create a real link:
   once frames are picked from a video onto a task, this can return the
   videos those frames came from. */
function videosForTask(t){ return []; }

/* The count line every media row carries. Zero counts drop out rather than
   printing "0 videos" to say nothing happened, the same rule the group rows
   in the rail follow. */
/* The video currently in the module is not in VIDEOS — it only lands there
   when a newer one replaces it — so every count that asks VIDEOS has to add
   it back or a group with footage on screen reads as having none. */
function _v2gVidCount(room, base){ return base || 0; }
function mediaCountsHtml(photos, videos){
  const parts = [];
  if(photos) parts.push(`${photos} ${photos === 1 ? 'photo' : 'photos'}`);
  if(videos) parts.push(`${videos} ${videos === 1 ? 'video' : 'videos'}`);
  if(!parts.length) return '';
  return ` <span class="sec-mod-count is-static">&bull; ${parts.join(' &bull; ')}</span>`;
}

/* Step 2's tasks came from Step 1's footage, so the groups that have tasks
   already have the video that produced them. Without this the rail reads
   "0 videos" everywhere until someone uploads, which contradicts the story
   the demo just told. */
/* A stable pseudo-random from the room name. Not Math.random: the counts
   have to survive a reload, or the same walkthrough of the prototype tells a
   different story twice and nobody can point at "the room with three". */
function _vidSeedCount(room, hasTasks){
  let h = 0;
  const n = String(room || '');
  for(let i = 0; i < n.length; i++) h = ((h << 5) - h + n.charCodeAt(i)) | 0;
  /* A room with tasks in it was walked — that's how it came to be scoped —
     so it gets 1–3 rather than possibly none. Rooms with nothing scoped get
     0–2, which is where the empty ones come from. It also keeps Kitchen,
     which every demo runs through, from drawing a zero. */
  return hasTasks ? 1 + (Math.abs(h) % 3) : Math.abs(h) % 3;
}

function seedVideos(){
  if(VIDEOS.length) return;
  /* Every room on the rail, not just the ones holding tasks — a room can be
     walked before anything is scoped in it, and those rows were the only
     ones that could never show a video count. */
  const rooms = (typeof ROOMS !== 'undefined' && ROOMS.length)
    ? [...ROOMS]
    : [...new Set(TASKS.map(t => t.room))];
  let i = 0;
  rooms.forEach(room => {
    const count = _vidSeedCount(room, TASKS.some(t => t.room === room));
    for(let k = 0; k < count; k++){
      const base = room.toLowerCase().replace(/\s+/g, '_');
      VIDEOS.push({
        id: ++_vidRecId,
        name: base + (k ? '_walk_' + (k + 1) : '_walk') + '.mov',
        room, dur: 78 + (i % 5) * 11 + k * 7, walk: 'initial',
        by: 'S. Martin',
        // Staggered so a room's videos sort newest-first in a sensible order.
        at: Date.now() - 86400000 - k * 3600000,
      });
      i++;
    }
  });
  linkSeedStills();
}

/* Every video has stills — that's what a video is for here, and a fullsize
   player with an empty strip reads as broken rather than as "this one
   happened to produce none". These tasks came out of the Step 1 walkthrough,
   so its earliest frames are already on them; this names which video they
   came from.

   Separate from seedVideos and idempotent, because PHOTOS is seeded twice:
   once at parse time and again from DOMContentLoaded, and the second pass
   replaces the store. Linking inside seedVideos wrote onto records that were
   about to be thrown away, so every seeded video came back with no stills.

   No addedAt is set. That field is what separates media that arrived in this
   cycle from media that was already here, and it's what the Media added
   filter counts — backdating the seed into it would light up the whole scope
   before anyone uploads anything. */
function linkSeedStills(){
  if(typeof PHOTOS === 'undefined' || !PHOTOS.length || !VIDEOS.length) return;
  /* Deal the room's photos out across its videos rather than giving the first
     one everything. With several videos in a room the old guard — skip if
     this video already has stills — left every video after the first with an
     empty strip, since the first had claimed them all. */
  const byRoom = {};
  VIDEOS.forEach(v => { if(v.room) (byRoom[v.room] = byRoom[v.room] || []).push(v); });
  Object.keys(byRoom).forEach(room => {
    const vids = byRoom[room];
    if(vids.some(v => PHOTOS.some(p => p.videoId === v.id))) return;   // already linked
    /* Task photos first, falling back to the room's own. A room with nothing
       scoped has no task photos at all, and its videos were coming back with
       empty strips — the one thing the fullsize player must never show. */
    let pool = PHOTOS.filter(p => p.room === room && p.kind === 'task' && !p.addedAt);
    if(!pool.length) pool = PHOTOS.filter(p => p.room === room && !p.addedAt);
    if(!pool.length) return;
    const per = Math.max(1, Math.min(3, Math.floor(pool.length / vids.length)));
    vids.forEach((v, vi) => {
      pool.slice(vi * per, vi * per + per)
          .forEach(p => { p.source = 'video'; p.videoId = v.id; });
    });
  });
}

/* Tasks, photos, videos as one run. They were two elements — the task
   count and a separate media span — which meant the separator had to be
   generated on every item to bridge the gap between them, and a group with
   no tasks got a leading bullet with nothing in front of it. One list, and
   the separator is simply "between".

   Any zero count is dropped rather than printed. A group nothing has
   happened to shows its name alone, which is the honest read.

   Photo counts come straight off PHOTOS so they can't drift from what the
   media overlay shows. The video count is the click target: it opens that
   overlay on this group rather than being a second place to look. */
function grpCountsHtml(g){
  const room = g.name;
  const n = g.items.length;
  const photos = (typeof PHOTOS !== 'undefined')
    ? PHOTOS.filter(p => p.room === room && (p.kind === 'group' || p.kind === 'task')).length : 0;
  const vids = _v2gVidCount(room, (typeof VIDEOS !== 'undefined') ? videosForGroup(room).length : 0);
  const parts = [];
  if(n) parts.push(`<span class="grp-approve-caption" title="${n} ${n === 1 ? 'task' : 'tasks'}">${n} ${n === 1 ? 'task' : 'tasks'}</span>`);
  if(photos) parts.push(`<span>${photos} ${photos === 1 ? 'photo' : 'photos'}</span>`);
  { const _sq = (typeof grpSqftLabel === 'function') ? grpSqftLabel(room) : ''; if(_sq) parts.push(`<span>${_sq}</span>`); }
  /* Videos and notes come out. Footage is read in the Media tab and notes
     in the drawer, both a click away from the group page, and in a 240px
     rail four counts wrapped onto a second line — the rail's job is to
     say how big a group is and whether it has been photographed. */
  if(!parts.length) return '';
  return `<span class="grp-counts">${parts.join('')}</span>`;
}

/* Destination for the video count. The media overlay's Videos work is the
   next piece; until it lands this opens the overlay on the group so the
   click already goes to the right surface. */
function openGroupVideos(key){
  const g = (typeof groupTasks === 'function' ? groupTasks(TASKS) : []).find(x => x.key === key);
  if(!g) return;
  if(typeof openPhotoManager === 'function'){ openPhotoManager('group', g.key); return; }
  if(typeof toast === 'function') toast(`${videosForGroup(g.name).length} videos in ${g.name}`);
}

/* The blue row treatment and its +N chip are gone. They marked the group
   but not the work inside it, had to be dismissed group by group, and left
   nothing to look through afterwards. The Media added filter does the same
   job at the level the change actually happened, and clearing it is one
   click rather than seven.
*/

/* Kitchen leads. It's the room with work already in it, so the first video
   shows both halves of what the analysis does: a task Kai adds, and stills
   landing on a task that was already there. Filling an empty room first was
   the easier thing to see but only ever demonstrated the first half. */
function _vidFillOrder(){
  const rooms = (typeof ROOMS !== 'undefined') ? ROOMS.slice() : [];
  const lead = rooms.filter(r => VID_DRAFTED[r] && VID_DRAFTED[r].stills);
  return lead.concat(rooms.filter(r => lead.indexOf(r) === -1));
}

let VID_LAST_RESULT = null;

/* ── Upload review ───────────────────────────────────────────────────
   Kai's reading of the footage, offered for acceptance rather than applied.

   It used to apply everything and then turn on a filter to show what had
   happened — which answers "what changed?" after the fact, when the question
   at that moment is "should this change?". Nothing is written until the
   review is confirmed.

   Three kinds of row, because they carry different consequences:
     new task      — the task and its stills are one decision, so there's no
                     separate control for the frames. Declining loses both.
     existing task — only stills. The task is already in the scope.
     group media   — stills onto the room itself.
   Declining is destructive: nothing goes to Unsorted, and the way back is to
   upload the file again. Said plainly in the modal rather than implied.
   ─────────────────────────────────────────────────────────────────── */
let VID_PLAN = null;
let VID_ACCEPT = new Set();

function _vidBuildPlan(videoCount){
  const order = _vidFillOrder().filter(r => VID_DRAFTED[r]);
  /* A walkthrough covers the property, not a single room, so one file can
     produce updates across several groups — the count of files uploaded was
     capping how much of the house the review could describe. Four is the
     floor so the modal shows a realistic spread; more files reach further. */
  const rooms = order.slice(0, Math.max(1, Math.min(Math.max(videoCount, 4), order.length)));
  const ready = VID_FILES.filter(r => r.state === 'ready');
  const groups = [];

  rooms.forEach((room, i) => {
    const entry = VID_DRAFTED[room] || [];
    const specs = Array.isArray(entry) ? entry : (entry.tasks || []);
    const stillTargets = Array.isArray(entry) ? [] : (entry.stills || []);
    const f = ready[i];
    const g = {
      room,
      videoName: f ? f.name : room.toLowerCase().replace(/\s+/g,'_') + '_walk.mp4',
      videoDur: f ? f.dur : null,
      newTasks: [], existing: [], groupMedia: null,
    };

    stillTargets.forEach(name => {
      const t = TASKS.find(x => x.room === room && x.name === name);
      if(!t) return;
      g.existing.push({key:`ex:${room}:${t.id}`, taskId:t.id, name:t.name, stills:3});
    });

    specs.forEach((spec, k) => {
      g.newTasks.push({key:`nt:${room}:${k}`, spec, name:spec.name, stills:2});
    });

    /* Frames that show the room rather than a specific line of work. They
       exist so a walkthrough of a space nobody has scoped yet still lands
       somewhere, and so the group row has media of its own to accept. */
    g.groupMedia = {key:`gm:${room}`, stills:2};

    if(g.newTasks.length || g.existing.length || g.groupMedia) groups.push(g);
  });
  return {groups};
}

function _vidPlanRows(g){
  return [...g.newTasks, ...g.existing, ...(g.groupMedia ? [g.groupMedia] : [])];
}
function _vidGroupAccepted(g){
  return _vidPlanRows(g).filter(r => VID_ACCEPT.has(r.key)).length;
}
function _vidPlanTotals(){
  let tasks = 0, stills = 0, vids = 0;
  (VID_PLAN ? VID_PLAN.groups : []).forEach(g => {
    const rows = _vidPlanRows(g).filter(r => VID_ACCEPT.has(r.key));
    if(rows.length) vids++;
    rows.forEach(r => { stills += r.stills; if(r.spec) tasks++; });
  });
  return {tasks, stills, vids};
}

/* Applies only what was accepted. A group with nothing accepted gets no
   video record either — a video whose whole analysis was rejected would sit
   in the gallery with an empty stills strip. */
function _vidApplyPlan(){
  if(!VID_PLAN) return {tasksAdded:0, photosAdded:0, groups:[], by:''};
  const walk = 'initial';
  const who = (typeof _pmMe === 'function') ? _pmMe() : 'Field agent';
  let nextId = TASKS.reduce((n,t) => Math.max(n, t.id||0), 0);
  let nextPid = (typeof PHOTOS !== 'undefined')
    ? PHOTOS.reduce((n,p) => Math.max(n, p.id||0), 0) : 0;
  let seed = 400, tasksAdded = 0, photosAdded = 0;
  const perGroup = [];

  VID_PLAN.groups.forEach(g => {
    const rows = _vidPlanRows(g).filter(r => VID_ACCEPT.has(r.key));
    if(!rows.length) return;
    const rec = addVideoRecord({name:g.videoName, room:g.room, dur:g.videoDur, by:who});
    const vid = rec.id;
    let gTasks = 0, gPhotos = 0;

    g.existing.forEach(r => {
      if(!VID_ACCEPT.has(r.key)) return;
      const t = TASKS.find(x => x.id === r.taskId);
      if(!t) return;
      for(let k = 0; k < r.stills; k++){
        PHOTOS.push({id: ++nextPid, seed: seed++, room:g.room, kind:'task', task:t.code,
                     walk, source:'video', by:who, addedAt: Date.now() + (seed % 50), videoId: vid});
        photosAdded++; gPhotos++;
      }
      t.photos = (t.photos || 0) + r.stills;
    });

    g.newTasks.forEach(r => {
      if(!VID_ACCEPT.has(r.key)) return;
      const spec = r.spec;
      const code = g.room.slice(0,3).toUpperCase().replace(/[^A-Z]/g,'X')
                 + '-' + Math.random().toString(16).slice(2,6).toUpperCase();
      TASKS.push({
        id: ++nextId, code, room:g.room, name:spec.name, opt:spec.opt, gc:spec.gc,
        product:spec.product, qty:spec.qty, rate:spec.rate, cost:spec.cost,
        pcost:spec.pcost, photos:r.stills, flags:[], mods:[], status:'pending',
        desc:spec.desc, notes:0, fromVideo:true,
      });
      tasksAdded++; gTasks++;
      for(let k = 0; k < r.stills; k++){
        PHOTOS.push({id: ++nextPid, seed: seed++, room:g.room, kind:'task', task:code,
                     walk, source:'video', by:who, addedAt: Date.now() + (seed % 50), videoId: vid});
        photosAdded++; gPhotos++;
      }
    });

    if(g.groupMedia && VID_ACCEPT.has(g.groupMedia.key)){
      for(let k = 0; k < g.groupMedia.stills; k++){
        PHOTOS.push({id: ++nextPid, seed: seed++, room:g.room, kind:'group', task:null,
                     walk, source:'video', by:who, addedAt: Date.now() + (seed % 50), videoId: vid});
        photosAdded++; gPhotos++;
      }
    }
    perGroup.push({room:g.room, tasks:gTasks, photos:gPhotos});
  });

  VID_LAST_RESULT = {tasksAdded, photosAdded, groups:perGroup, by:who};
  if(typeof renderAll === 'function') renderAll();
  return VID_LAST_RESULT;
}

function _vidApplyAnalysis(videoCount){
  const order = _vidFillOrder().filter(r => VID_DRAFTED[r]);
  const rooms = order.slice(0, Math.max(1, Math.min(videoCount, order.length)));
  const walk = 'initial';
  const who = (typeof _pmMe === 'function') ? _pmMe() : 'Field agent';
  let nextId = TASKS.reduce((n,t) => Math.max(n, t.id||0), 0);
  let nextPid = (typeof PHOTOS !== 'undefined')
    ? PHOTOS.reduce((n,p) => Math.max(n, p.id||0), 0) : 0;
  let seed = 400;
  let tasksAdded = 0, photosAdded = 0;
  const perGroup = [];

  /* Videos are registered before the frames, because a frame carries the id
     of the video it came from and the fullsize player reads that to build
     its strip. Registering after would leave every still pointing at
     nothing. One video per group is the capture pattern, so a room maps to
     exactly one of this batch's records. */
  const _readyNow = VID_FILES.filter(r => r.state === 'ready');
  const _vidByRoom = {};
  rooms.forEach((room, i) => {
    const f = _readyNow[i];
    _vidByRoom[room] = addVideoRecord({name: f ? f.name : room + '.mov', room,
                                       dur: f ? f.dur : null, by: who});
  });
  const vidFor = room => (_vidByRoom[room] ? _vidByRoom[room].id : null);

  rooms.forEach(room => {
    const entry = VID_DRAFTED[room] || [];
    const specs = Array.isArray(entry) ? entry : (entry.tasks || []);
    const stillTargets = Array.isArray(entry) ? [] : (entry.stills || []);
    let gTasks = 0, gPhotos = 0;

    /* Frames onto tasks that already exist. This is the other half of what
       an upload does after Step 1 — most of what a later walkthrough shows
       is work already scoped, so it adds evidence rather than line items. */
    stillTargets.forEach(name => {
      const t = TASKS.find(x => x.room === room && x.name === name);
      if(!t) return;
      for(let k = 0; k < 3; k++){
        PHOTOS.push({id: ++nextPid, seed: seed++, room, kind:'task', task: t.code,
                     walk, source:'video', by: who, addedAt: Date.now() + (seed % 50),
                     videoId: vidFor(room)});
        photosAdded++; gPhotos++;
      }
      t.photos = (t.photos || 0) + 3;
    });

    specs.forEach(spec => {
      const code = room.slice(0,3).toUpperCase().replace(/[^A-Z]/g,'X')
                 + '-' + Math.random().toString(16).slice(2,6).toUpperCase();
      TASKS.push({
        id: ++nextId, code, room, name: spec.name, opt: spec.opt, gc: spec.gc,
        product: spec.product, qty: spec.qty, rate: spec.rate, cost: spec.cost,
        pcost: spec.pcost, photos: 2, flags: [], mods: [], status: 'pending',
        desc: spec.desc, notes: 0, fromVideo: true,
      });
      tasksAdded++; gTasks++;
      // Frames pulled onto the task Kai drafted from them.
      for(let k = 0; k < 2; k++){
        PHOTOS.push({id: ++nextPid, seed: seed++, room, kind:'task', task: code,
                     walk, source:'video', by: who, addedAt: Date.now() + (seed % 50),
                     videoId: vidFor(room)});
        photosAdded++; gPhotos++;
      }
    });
    /* No group-level frames. A frame is evidence of a specific piece of
       work, so it belongs to the task it shows. Filing some at the room
       level split the same upload's output across two places and gave the
       group a marker for media nobody could act on. The video itself is
       what belongs to the group, and it's already filed there. */
    perGroup.push({room, tasks: gTasks, photos: gPhotos});
  });


  VID_LAST_RESULT = {tasksAdded, photosAdded, groups: perGroup, by: who};
  if(typeof renderAll === 'function') renderAll();
  return VID_LAST_RESULT;
}

/* Full-bleed review. Takes the manager's chrome rather than the upload
   modal's — it's a page-sized decision, not a dialog-sized one, and the
   counts that used to sit on their own "Kai analyzed the video" screen have
   moved into its header. That screen reported a decision nobody had made
   yet, so there was nothing for it to report. */
function vidShowReview(){
  /* The analysing panel is done the moment the plan exists — leaving it up
     put a finished progress bar over the thing it was waiting for. It's its
     own element rather than part of #vidOv, so closing the upload overlay
     alone didn't take it with it. */
  if(typeof closeVideoUpload === 'function') closeVideoUpload();
  document.querySelectorAll('.vid-analyze').forEach(el => {
    const host = el.closest('.vid-ov') || el;
    host.classList.remove('is-open');
    if(host === el) el.style.display = 'none';
  });
  const ready = VID_FILES.filter(r => r.state === 'ready');
  VID_PLAN = _vidBuildPlan(ready.length);
  VID_ACCEPT = new Set();
  // Everything accepted to start: the analysis is usually right, so
  // declining is the exception and shouldn't be the work.
  VID_PLAN.groups.forEach(g => _vidPlanRows(g).forEach(r => VID_ACCEPT.add(r.key)));
  _vidReviewEnsureDom();
  document.getElementById('vrOv').classList.add('is-open');
  document.body.style.overflow = 'hidden';
  try{ window.parent && window.parent.postMessage({type:'kai-photo-overlay', open:true}, '*'); }catch(e){}
  vidReviewRender();
}

function vidReviewClose(){
  const ov = document.getElementById('vrOv');
  if(ov) ov.classList.remove('is-open');
  document.body.style.overflow = '';
  _vidScrim(false);
  VID_PLAN = null; VID_ACCEPT = new Set();
  try{ window.parent && window.parent.postMessage({type:'kai-photo-overlay', open:false}, '*'); }catch(e){}
}

function vidReviewToggle(key){
  if(VID_ACCEPT.has(key)) VID_ACCEPT.delete(key); else VID_ACCEPT.add(key);
  vidReviewRender();
}
/* The group control accepts or declines everything under it. Partly accepted
   reads as "not all in", so the next press takes the whole group. */
function vidReviewToggleGroup(room){
  const g = VID_PLAN.groups.find(x => x.room === room);
  if(!g) return;
  const rows = _vidPlanRows(g);
  const all = rows.every(r => VID_ACCEPT.has(r.key));
  rows.forEach(r => all ? VID_ACCEPT.delete(r.key) : VID_ACCEPT.add(r.key));
  vidReviewRender();
}

/* The frames themselves, not just a count. A row saying "3 stills" asks you
   to accept something you can't see; the point of the review is judging what
   Kai pulled, so the pull is what's on screen. Seeded from the row key so a
   given row draws the same swatches each render. */
function _vrThumbsHtml(r, room){
  let h = 0;
  const k = String(r.key);
  for(let i = 0; i < k.length; i++) h = ((h << 5) - h + k.charCodeAt(i)) | 0;
  const out = [];
  for(let i = 0; i < r.stills; i++){
    const bg = (typeof _photoBg === 'function')
      ? _photoBg({seed: Math.abs(h) + i * 37, room}, i) : 'var(--sunken)';
    out.push(`<span class="vr-thumb" style="background:${bg}"></span>`);
  }
  return `<span class="vr-thumbs">${out.join('')}</span>`;
}

function _vrRowHtml(r, kind, room){
  const on = VID_ACCEPT.has(r.key);
  /* Group rows are named for the room. The section header already says these
     are group media, so repeating it in the row wasted the one line that
     could have told you where they land. */
  const label = kind === 'group' ? room : r.name;
  const meta = r.stills + (r.stills === 1 ? ' still' : ' stills');
  /* Name above its frames rather than beside them. The pills that used to
     mark new against updated are gone — the section headers already group
     them, so the tag repeated on every row what the heading said once. */
  return `<div class="vr-row${on ? ' is-on' : ''} is-${kind}">
    <span class="vr-row-main">
      <span class="vr-row-n">${esc(label)}</span>
      ${_vrThumbsHtml(r, room)}
    </span>
    <span class="vr-row-meta">${esc(meta)}</span>
    <button type="button" class="vr-accept" onclick="vidReviewToggle('${esc(r.key)}')">
      ${on ? `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>Accepted` : 'Add'}
    </button>
  </div>`;
}

function vidReviewRender(){
  if(!VID_PLAN) return;
  const t = _vidPlanTotals();
  document.getElementById('vrCounts').innerHTML =
    `<span>${t.vids} ${t.vids === 1 ? 'video' : 'videos'}</span>`
    + `<span>${t.tasks} ${t.tasks === 1 ? 'task added' : 'tasks added'}</span>`
    + `<span>${t.stills} ${t.stills === 1 ? 'still' : 'stills'}</span>`;

  document.getElementById('vrBody').innerHTML = VID_PLAN.groups.map(g => {
    const rows = _vidPlanRows(g);
    const n = _vidGroupAccepted(g);
    const all = n === rows.length;
    const dur = (typeof _vidFmtDur === 'function' && g.videoDur) ? _vidFmtDur(g.videoDur) : '';
    return `<section class="vr-grp${n ? '' : ' is-off'}">
      <div class="vr-grp-hd">
        <span class="vr-grp-lbl"><span class="vr-grp-name">${esc(g.room)}</span></span>
        <span class="vr-grp-n">${n} of ${rows.length} accepted</span>
        <button type="button" class="vr-accept is-grp${all ? ' is-on' : ''}"
          onclick="vidReviewToggleGroup('${esc(g.room)}')">${all ? 'Decline all' : 'Accept all'}</button>
      </div>
      ${g.groupMedia ? `<div class="vr-sub">Group media</div>${_vrRowHtml(g.groupMedia,'group',g.room)}` : ''}
      ${g.newTasks.length ? `<div class="vr-sub">New tasks · ${g.newTasks.length}</div>${g.newTasks.map(r => _vrRowHtml(r,'new',g.room)).join('')}` : ''}
      ${g.existing.length ? `<div class="vr-sub">Updated tasks · ${g.existing.length}</div>${g.existing.map(r => _vrRowHtml(r,'ex',g.room)).join('')}` : ''}
      <div class="vr-src">
        <span class="vr-src-vid" title="${esc(g.videoName)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5l9 5.5-9 5.5z"/></svg>
        </span>
        <span class="vr-src-t">From <b>${esc(g.videoName)}</b>${dur ? ' · ' + esc(dur) : ''}${
          n ? '' : ' — declined, this video will not be added'}</span>
      </div>
    </section>`;
  }).join('');

  /* Nothing accepted anywhere is the same as cancelling, so the confirm is
     blocked and says why rather than quietly adding nothing. */
  const none = t.vids === 0;
  const btn = document.getElementById('vrConfirm');
  btn.disabled = none;
  btn.textContent = none ? 'Nothing accepted' : `Add to scope · ${t.tasks + t.stills} updates`;
  document.getElementById('vrWhy').textContent = none
    ? 'Accept at least one item, or cancel to discard the whole analysis.'
    : 'Anything not accepted is discarded — upload the video again to get it back.';
}

function vidReviewConfirm(){
  if(_vidPlanTotals().vids === 0) return;
  const res = _vidApplyPlan();
  const first = res.groups.length ? res.groups[0].room : null;
  vidReviewClose();
  closeVideoUpload();
  if(first && typeof vidGoToGroup === 'function') vidGoToGroup(first);
  if(typeof toast === 'function'){
    toast(`Added · ${res.tasksAdded} task${res.tasksAdded === 1 ? '' : 's'} · ${res.photosAdded} still${res.photosAdded === 1 ? '' : 's'}`);
  }
}

function _vidReviewEnsureDom(){
  if(document.getElementById('vrOv')) return;
  const w = document.createElement('div');
  w.innerHTML = `
  <div class="vr-ov" id="vrOv" role="dialog" aria-modal="true" aria-label="Review video updates">
    <div class="vr-hd">
      <div class="vr-hd-l">
        <h2>Review updates</h2>
        <div class="vr-counts" id="vrCounts"></div>
      </div>
      <button class="vr-close" onclick="vidReviewClose()" aria-label="Close">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
    <div class="vr-body" id="vrBody"></div>
    <div class="vr-foot">
      <span class="vr-why" id="vrWhy"></span>
      <div class="vr-foot-btns">
        <button class="vid-btn ghost" onclick="vidReviewClose();closeVideoUpload()">Cancel</button>
        <button class="vid-btn primary" id="vrConfirm" onclick="vidReviewConfirm()">Add to scope</button>
      </div>
    </div>
  </div>`;
  while(w.firstElementChild) document.body.appendChild(w.firstElementChild);
}

/* ── Summary, add mode ────────────────────────────────────────────
   Doubles as the way in. The modal is the only notice that anything
   changed, so each group it lists is a button: it closes and takes you to
   that group rather than leaving you to find it. */
function vidShowCompleteAdd(){
  const ready = VID_FILES.filter(r => r.state === 'ready');
  const totalDur = ready.reduce((n, r) => n + (r.dur || 0), 0);
  const res = _vidApplyAnalysis(ready.length);

  // Groups, then tasks, then photos — containers before their contents, so
  // the row reads from the largest unit of change down to the smallest.
  document.getElementById('vidStats').innerHTML = `
    <div class="vid-stat">
      <div class="val">${res.groups.length}</div>
      <div class="lab">Groups updated</div>
    </div>
    <div class="vid-stat">
      <div class="val">${res.tasksAdded}</div>
      <div class="lab">Tasks added</div>
    </div>
    <div class="vid-stat">
      <div class="val">${res.photosAdded}</div>
      <div class="lab">Photos added</div>
    </div>`;

  const durTxt = totalDur > 0 ? ' · ' + _vidFmtDur(totalDur) : '';
  document.getElementById('vidCapBy').textContent =
    `From ${ready.length} ${ready.length === 1 ? 'video' : 'videos'}${durTxt} · uploaded by ${res.by} · just now`;

  document.querySelector('#vidDoneOv .vid-hero h2').textContent = 'Your scope has been updated.';
  document.querySelector('#vidDoneOv .vid-hero p').textContent =
    'Kai analyzed the video, added tasks to the groups it covered, and pulled frames onto them.';
  document.querySelector('#vidDoneOv .vid-eyebrow').textContent = 'Analysis complete · ' + VID_ADDRESS;
  document.querySelector('#vidDoneOv .vid-cap').textContent = 'What changed';
  document.querySelector('#vidDoneOv .vid-cta').textContent = "See what's been updated";

  _vidShow('vidDoneOv');
}

/* Close out and land on the group. selectGroup already handles expanding
   and scrolling, so this is just routing. */
function vidGoToGroup(room){
  closeVideoUpload();
  const g = (typeof groupTasks === 'function' ? groupTasks(TASKS) : [])
    .find(x => x.name === room || x.key === room);
  if(g && typeof selectGroup === 'function') selectGroup(g.key);
}

/* In origin mode Step 1 stays an empty draft — the drafted tasks are Step 2
   in the demo picker, so the CTA just closes.

   In add mode the CTA says "See what's been updated", so it has to actually
   take you there. The jump list did this job before it was removed; with it
   gone the button is the only route left, and a button that named a
   destination and then dropped you where you already were would be worse
   than the list it replaced. */
/* In origin mode Step 1 stays an empty draft, so the CTA just closes.

   In add mode it says "See what's been updated", so it turns the filter on
   and the rail reduces to the tasks the upload touched. The filter is a
   normal one from here — clearing it in the dropdown puts the whole scope
   back, which is why this replaced the blue row treatment: that had to be
   dismissed row by row and left nothing behind to look through. */
/* No longer turns on the Media added filter. Review is where you decide what
   lands, so arriving in a filtered scope afterwards answered a question that
   had already been asked and answered. The filter is still in the dropdown
   for anyone who wants it. */
function vidFinish(){
  closeVideoUpload();
}

/* Watches the rail's own width rather than the viewport's — the user drags
   this panel, so the breakpoint that matters is the panel's, not the
   window's. */
(function(){
  const sb = document.querySelector('.sidebar');
  if(!sb || typeof ResizeObserver === 'undefined') return;
  const NARROW = 470;
  new ResizeObserver(es => {
    for(const e of es) sb.classList.toggle('is-narrow', e.contentRect.width < NARROW);
  }).observe(sb);
})();

