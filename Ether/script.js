// Utilities and local storage
const $ = s => document.querySelector(s), enc = encodeURIComponent;
const ld = (k, d) => { try {
    const v = localStorage.getItem('ether.' + k);
    return v ? JSON.parse(v) : d;
} catch (e) { return d; } };
const sv = (k, v) => { try {
    localStorage.setItem('ether.' + k, JSON.stringify(v));
    return true;
} catch (e) {
    toast('Storage is full or blocked, so this will not be remembered');
    return false;
} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Artist photos and default pins
const DEF = { m1: [{ n: 'Pearl hair clips', x: 27, y: 18 }, { n: 'Velvet hair bows', x: 21, y: 24 }, { n: 'Beaded bracelet', x: 31, y: 38 }, { n: 'Pink vinyl skirt', x: 34, y: 58 }, { n: 'Buckled platform boots', x: 77, y: 62 }], m2: [{ n: 'Chain headpiece', x: 50, y: 12 }, { n: 'Moon charm jewelry', x: 51, y: 26 }, { n: 'Layered chain necklace', x: 46, y: 45 }, { n: 'Chainmail top', x: 45, y: 62 }, { n: 'Cross pendant', x: 47, y: 87 }] };
const ARTIST = { name: 'Yeule', photos: [
    { src: 'assets/images/model-01-photo.jpg', alt: 'Editorial photo 1', lines: 'assets/images/model-01-lines.png', pins: DEF.m1 },
    { src: 'assets/images/model-02-photo.jpg', alt: 'Editorial photo 2', lines: 'assets/images/model-02-lines.png', pins: DEF.m2 }] };
const BRANDS = ['Mowalola', 'Rick Owens', 'KNWLS'];

// Collage assets
const PIECES = [{ id: 'k1', name: 'Black floral tank', src: 'assets/images/black-floral-tank.png' }, { id: 'k2', name: 'Fur-hem jeans', src: 'assets/images/fur-hem-jeans.png' }, { id: 'k3', name: 'Sequin lace cami', src: 'assets/images/sequin-lace-cami.png' }, { id: 'k4', name: 'Cherry blossom jacket', src: 'assets/images/cherry-blossom-jacket.png' }, { id: 'k5', name: 'Denim mermaid skirt', src: 'assets/images/denim-mermaid-skirt.png' }, { id: 'k6', name: 'Leopard lace cami', src: 'assets/images/leopard-lace-cami.png' }];
const BD = 'assets/images/collage-background.jpg';

// Application state
const S = { cp: ld('pieces', []), cv: ld('cv', [{ id: 'k1', x: 27, y: 30, w: 34, r: -5, z: 1 }, { id: 'k5', x: 72, y: 32, w: 32, r: 3, z: 2 }, { id: 'k4', x: 50, y: 79, w: 38, r: 0, z: 3 }]), sel: -1, bd: ld('bd', true), raw: null, cut: null,
    model: ld('model', ''), models: ld('models', []), pins: ld('pins', {}), lc: {}, tag: '', pm: false, px: false,
    fp: null, slide: 0, scan: ld('scan', false) };
if (!Array.isArray(S.cv)) S.cv = [];
if (!Array.isArray(S.cp)) S.cp = [];
if (!Array.isArray(S.models)) S.models = [];
if (!S.pins || typeof S.pins !== 'object' || Array.isArray(S.pins)) S.pins = {};
S.models = S.models.filter(m => m && m.id && (m.photo || m.src));
if (!S.models.some(m => m.id === S.model)) S.model = S.models[0] ? S.models[0].id : '';
const curModel = () => S.models.find(m => m.id === S.model);

// Shared UI helpers
function toast(m) { const t = $('#tt'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }
function chips(list, cur, act) { return `<div class="chips">${list.map(x => { const v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return `<button class="chip${S.scan ? ' on' : ''}" data-act="scan" aria-pressed="${S.scan}">${S.scan ? 'TURN OFF BLUE LINE' : 'TURN ON BLUE LINE'}</button>`; }).join('')}</div>`; }

// Model preview and shopping links
const pinsOf = id => S.pins[id] || DEF[id] || [];
const FIND = (n, t) => (t ? 'https://www.depop.com/search/?q=' : 'https://www.google.com/search?tbm=shop&q=') + enc(n);
const lks = n => `<a class="lk" target="_blank" rel="noopener" href="${FIND(n, 1)}">THRIFT</a> <a class="lk" target="_blank" rel="noopener" href="${FIND(n, 0)}">BUY</a>`;

// Find: pins, popups and the selected piece
const pinBtns = (pins, side) => pins.map((q, i) => `<button class="pin${S.fp && S.fp.side === side && S.fp.i === i ? ' sel' : ''}" style="left:${q.x}%;top:${q.y}%" data-act="pin" data-side="${side}" data-i="${i}" aria-label="${esc(q.n)}"></button>`).join('');
const pinAt = (side, i) => side === 'a' ? ARTIST.photos[S.slide % ARTIST.photos.length].pins[i] : pinsOf(S.model)[i];
const popup = side => {
    const f = S.fp;
    if (!f || f.side !== side) return '';
    const q = pinAt(side, f.i);
    if (!q) return '';
    return `<div class="pop" style="left:${q.x}%;top:${q.y}%"><button class="pop-x" data-act="closepin" aria-label="Close">×</button><b>${esc(q.n)}</b><br>${lks(q.n)}${side === 'm' ? '<br><button class="chip" style="margin-top:8px" data-act="rmpin">REMOVE PIN</button>' : ''}</div>`;
};
function selPiece() {
    const q = S.fp && pinAt(S.fp.side, S.fp.i);
    return q ? { q, from: S.fp.side === 'a' ? 'FROM THE ARTIST PHOTO' : 'FROM YOUR PHOTO' } : null;
}
const tagBar = () => `<div class="row"><input id="tg" class="inp" style="margin:0" placeholder="Piece name, like Platform boots" value="${esc(S.tag)}" aria-label="Piece name"><button class="chip${S.pm ? ' on' : ''}" data-act="pm">${S.pm ? 'TAP THE PHOTO' : 'ADD PIN'}</button></div><p class="hint">Type a name, tap ADD PIN, then tap the photo.</p>`;

function shrink(f, max, keep) { return new Promise(ok => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL(keep && f.type === 'image/png' ? 'image/png' : 'image/jpeg', .82)); }; im.onerror = () => ok(null); im.src = r.result; }; r.onerror = () => ok(null); r.readAsDataURL(f); }); }
function lineSrc(s) { return new Promise(ok => { const im = new Image(); im.onload = () => { const w = 480, h = Math.round(im.height * w / im.width), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h), g = new Float32Array(w * h), m = new Float32Array(w * h); for (let i = 0; i < w * h; i++) g[i] = d.data[i * 4] * .3 + d.data[i * 4 + 1] * .59 + d.data[i * 4 + 2] * .11; let mx = 1; for (let y = 1; y < h - 1; y++) for (let q = 1; q < w - 1; q++) { const i = y * w + q, gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1], gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1], v = Math.hypot(gx, gy); m[i] = v; if (v > mx) mx = v; } const o = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { o.data[i * 4] = 124; o.data[i * 4 + 1] = 200; o.data[i * 4 + 2] = 255; o.data[i * 4 + 3] = Math.max(0, Math.min(1, m[i] / mx * 3.4 - .12)) * 255; } x.putImageData(o, 0, 0); ok(c.toDataURL('image/png')); }; im.onerror = () => ok(null); im.src = s; }); }
function imgSrc(m) { if (S.scan) { if (m.src) return m.src; if (S.lc[m.id]) return S.lc[m.id]; if (S.lc[m.id] === undefined) { S.lc[m.id] = null; lineSrc(m.photo).then(u => { S.lc[m.id] = u; render(); }); } } return m.photo || m.src; }

// Collage rendering
let collageName = '';
let piecePage = 0;
let collageLooks = ld("collageLooks", []);
if (!Array.isArray(collageLooks)) collageLooks = [];
collageLooks = collageLooks.filter(l => l && Array.isArray(l.pieces));
const pc = id => PIECES.concat(S.cp).find(p => p.id === id);
S.cv = S.cv.filter(q => pc(q.id));
const cvH = () => S.cv.map((q, i) => `<img class="pc${i === S.sel ? ' sel' : ''}" data-i="${i}" alt="${esc(pc(q.id).name)}" draggable="false" src="${pc(q.id).src}" style="left:${q.x}%;top:${q.y}%;width:${q.w}%;transform:translate(-50%,-50%) rotate(${q.r}deg);z-index:${q.z}">`).join('');
const mark = () => document.querySelectorAll('.pc').forEach(el => el.classList.toggle('sel', +el.dataset.i === S.sel));
const cvDraw = () => {
    const e = $('#cvin'); if (e) e.innerHTML = cvH();
    const empty = document.querySelector('.cv-empty'), box = $('#cv');
    if (empty && S.cv.length > 0) empty.remove();
    else if (!empty && box && S.cv.length === 0) box.insertAdjacentHTML('beforeend', '<div class="cv-empty"><p>Drag a piece here, or click one from the library to add it.</p></div>');
};
const cvSave = () => sv('cv', S.cv);

function piecePages() {
    const total = Math.ceil((PIECES.length + S.cp.length) / 4);
    if (total <= 1) return '';
    return Array.from({length: total}, (_, i) =>
        `<button class="chip${i === piecePage ? ' on' : ''}" data-act="piecepage" data-v="${i}" aria-label="Pieces page ${i+1}">${i+1}</button>`
    ).join('');
}

function saveCollageLook() {
    if (!S.cv.length) return toast('Add a few pieces first');
    const look = { name: collageName.trim() || ('LOOK ' + String(Math.max(0, ...collageLooks.map(l => l.number || 0)) + 1).padStart(2, '0')), number: Math.max(0, ...collageLooks.map(l => l.number || 0)) + 1, bd: S.bd, pieces: S.cv.map(q => ({...q, src: pc(q.id).src, name: pc(q.id).name })) };
    const next = [look, ...collageLooks];
    if (sv('collageLooks', next)) { collageLooks = next; toast('LOOK SAVED! Find it in Looks.'); }
}
function savedCollage(l) {
    return `<div class="look-preview saved-collage">${l.bd ? `<img class="bdi" src="${BD}" alt="">` : ''}${l.pieces.map(q => `<img class="pc" src="${esc(q.src)}" alt="${esc(q.name)}" style="left:${q.x}%;top:${q.y}%;width:${q.w}%;transform:translate(-50%,-50%) rotate(${q.r}deg);z-index:${q.z}">`).join('')}</div>`;
}

// Page templates: Home, Find, Build, Looks
const V = {
    home() {
        return `<div class="page home">
<div class="home-left">
<div class="glitch-title d home-title" data-text="THE ETHER" role="img" aria-label="The Ether">THE ETHER</div>
<p class="sub home-sub">welcome to your world. lets play dress up.</p>
<div class="home-btns"><a class="btn f" href="#find">ENTER</a></div>
</div>
<div class="home-right">
<div class="bf-wrap"><canvas id="bf" role="img" aria-label="A butterfly made of ones and zeros"></canvas></div>
</div>
</div>`;
    },
    find() {
        const n = ARTIST.photos.length, ph = ARTIST.photos[S.slide % n], m = curModel(), sp = selPiece();
        return `<div class="page${S.scan ? '' : ' noscan'}"><h1>FIND</h1><p class="sub">Tap a pin on either photo to see the piece.</p>
<div style="margin-bottom:16px"><button class="chip${S.scan ? ' on' : ''}" data-act="scan" aria-pressed="${S.scan}">${S.scan ? 'BLUE LINE' : 'NO BLUE LINE'}</button><p class="hint" style="margin:6px 0 0">X-ray view with the sliding scan line. Turn it off to see the real photos.</p></div>
<div class="find2">
<div class="pn stack"><span class="tag">FEATURED ARTIST</span><h2 style="font-size:28px">${esc(ARTIST.name.toUpperCase())}</h2>
<div class="show"><button class="arr" data-act="prev" aria-label="Previous photo">&lsaquo;</button><div class="stage"><div class="ph2${S.scan ? ' ln' : ''}"><img src="${esc(S.scan ? ph.lines : ph.src)}" alt="${esc(ph.alt)}">${pinBtns(ph.pins, 'a')}${popup('a')}</div></div><button class="arr" data-act="next" aria-label="Next photo">&rsaquo;</button></div>
<div class="dots">${ARTIST.photos.map((_, i) => `<button class="dot${i === S.slide % n ? ' on' : ''}" data-act="slide" data-i="${i}" aria-label="Photo ${i + 1} of ${n}"></button>`).join('')}</div>
<span class="tag">SEEN IN THESE PHOTOS</span><div class="chips">${ph.pins.map((q, i) => `<button class="chip" data-act="pin" data-side="a" data-i="${i}">${esc(q.n)}</button>`).join('')}</div>
<p class="hint"></p></div>
<div class="pn stack"><span class="tag">COMPARE WITH</span><h2 style="font-size:28px">YOUR MODEL</h2>
<div class="chips">${S.models.map((x, i) => `<button class="chip${x.id === S.model ? ' on' : ''}" data-act="model" data-v="${x.id}">${esc(x.name || 'Model ' + (i + 1))}</button>`).join('')}${m ? '<button class="chip" data-act="delmodel">DELETE PHOTO</button>' : ''}<label class="chip up">+ UPLOAD<input type="file" id="mf" accept="image/*" aria-label="Upload your photo"></label></div>
${m ? `<div class="stage"><div class="ph2${S.pm ? ' pm' : ''}${S.scan ? ' ln' : ''}" id="mimg"><img src="${esc(imgSrc(m))}" alt="${esc(m.name || 'Your photo')}">${pinBtns(pinsOf(m.id), 'm')}${popup('m')}</div></div><button class="chip" data-act="renamemodel" style="margin-top:8px">RENAME THIS MODEL</button>${tagBar()}` : '<p class="hint" style="padding:70px 10px;text-align:center">Upload a photo of an outfit you like, then pin the pieces you spot.</p>'}</div>
</div>
<div class="pn det"><div class="stack"><span class="tag">SELECTED PIECE${sp ? ' / ' + sp.from : ''}</span>${sp ? `<h3 style="font-size:18px">${esc(sp.q.n)}</h3><div class="btnrow"><a class="btn" target="_blank" rel="noopener" href="${FIND(sp.q.n, 1)}">THRIFT</a><a class="btn" target="_blank" rel="noopener" href="${FIND(sp.q.n, 0)}">BUY</a></div>` : '<p class="hint">Tap a pin on either photo to see the piece.</p>'}</div>
<div class="stack"><span class="tag">SUGGESTED STYLE MATCHES</span><p class="hint">Suggested because they fit the look. Not confirmed as worn by the artist.</p><div class="chips">${BRANDS.map(b => `<a class="chip" target="_blank" rel="noopener" href="https://www.google.com/search?q=${enc(b)}">${esc(b)}</a>`).join('')}</div></div>
<div class="stack"><span class="tag">KEEP EXPLORING</span><a class="btn" target="_blank" rel="noopener" href="https://open.spotify.com/search/${enc(ARTIST.name)}">LISTEN TO THE ARTIST</a></div></div></div>`;
    },
    build() {
        return `<div class="page"><h1>BUILD</h1><p class="sub">Upload pictures from Pinterest, then drag, resize and layer them into a fit.</p><div class="build-3col">
<div class="pn stack build-library"><h3>PICTURES</h3>
<div class="grid pgrid2" id="piece-grid">${PIECES.concat(S.cp).slice(piecePage * 4, piecePage * 4 + 4).map(p => `<div class="card" role="button" tabindex="0" draggable="true" data-act="cadd" data-id="${p.id}">${S.cp.some(q => q.id === p.id) ? `<button class="x" data-act="cdel" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">x</button>` : ''}<img src="${p.src}" alt="">${esc(p.name)}</div>`).join('')}</div>
<div class="chips piece-pages">${piecePages()}</div>
<div class="upload-block">
<label class="btn f up2">UPLOAD PIECES<input type="file" id="pf" accept="image/*" multiple aria-label="Upload pieces"></label>
<p class="hint">One piece per image works best. Screenshot from a shopping site, or paste from your clipboard (Ctrl+V).</p>
<label class="hint chk-l"><input type="checkbox" id="rb"> Remove the background (best for one item on a plain background)</label>
<label class="hint" for="pt">Cutout strength</label><input type="range" id="pt" min="12" max="110" value="42" style="width:100%">
</div></div>
<div class="build-canvas"><div id="cv"><img class="bdi" id="bdi" alt="" src="${BD}" style="display:${S.bd ? 'block' : 'none'}"><div id="cvin">${cvH()}</div>${S.cv.length === 0 ? '<div class="cv-empty"><p>Drag a piece here, or click one from the library to add it.</p></div>' : ''}</div></div>
<div class="pn stack build-controls"><h3>CONTROLS</h3>
<div class="chips">
<button class="chip" data-act="cs" data-v="1">BIGGER</button>
<button class="chip" data-act="cs" data-v="-1">SMALLER</button>
<button class="chip" data-act="cr" data-v="-1">ROTATE LEFT</button>
<button class="chip" data-act="cr" data-v="1">ROTATE RIGHT</button>
<button class="chip" data-act="cx">REMOVE</button>
<button class="chip" data-act="cclear">CLEAR</button>
<button class="chip" data-act="cbd">BACKDROP</button>
</div>
<div class="savebar"><input id="collage-name" class="inp" style="margin:0" placeholder="Name your look..." maxlength="80" value="${esc(collageName)}" aria-label="Look name"><button class="btn f" style="width:100%" data-act="csave">SAVE LOOK</button></div>
</div></div></div>`;
    },
    looks() {
        return `<div class="page"><h1>LOOKS</h1><p class="sub">Your saved outfit collages.</p><div class="looks">${collageLooks.map((l, i) => `<div class="pn stack">${savedCollage(l)}<h3>${esc(l.name)}</h3><div class="btnrow"><button class="btn f" data-act="lopen" data-i="${i}">OPEN IN BUILD</button><button class="btn" data-act="deletecollage" data-i="${i}">DELETE</button></div></div>`).join('')}<div class="pn stack" style="text-align:center;border-style:dashed"><h3>NEW LOOK</h3><p class="hint">Create an outfit collage</p><a class="btn" href="#build">+ BUILD ONE</a></div></div></div>`;
    }
};

// Navigation
const ALIAS = { collage: 'build', discover: 'find', closet: 'find' };
function curRoute() { let r = (location.hash || '#home').slice(1); r = ALIAS[r] || r; return V[r] ? r : 'home'; }
let bfTimer = null;
function render() {
    const r = curRoute();
    document.body.dataset.route = r;
    clearInterval(bfTimer);
    document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + r));
    try { $('#app').innerHTML = V[r](); glitchIn(); pxGlitch(); if (r === 'home') startButterfly(); }
    catch (err) {
        console.error('Ether: could not draw ' + r, err);
        $('#app').innerHTML = `<div class="page"><div class="pn stack"><h3>SOMETHING WENT WRONG</h3><p class="hint">This tab could not load (${esc(err.message)}). Try another tab, or clear the saved data below and refresh.</p><button class="btn f" data-act="reset">CLEAR SAVED DATA</button></div></div>`;
    }
}

// Ether confirmation dialogs
let pendingConfirmation = null;
function closeDialog(accepted = false) {
    const pending = pendingConfirmation;
    pendingConfirmation = null;
    $('#md').classList.remove('show');
    if (pending) {
        pending.resolve(accepted);
        if (pending.trigger?.isConnected) pending.trigger.focus();
    }
}
function askInApp(title, label, value) {
    if (pendingConfirmation) closeDialog();
    return new Promise(resolve => {
        pendingConfirmation = { resolve: ok => resolve(ok ? $('#ask-in').value : null), trigger: document.activeElement };
        $('#mb').innerHTML = `<h3>${esc(title)}</h3><label class="tag" for="ask-in" style="display:block;margin-top:14px">${esc(label)}</label><input id="ask-in" class="inp" maxlength="40" value="${esc(value)}"><div style="display:flex;gap:12px;margin-top:20px"><button class="btn" style="flex:1" data-act="close">CANCEL</button><button class="btn f" style="flex:1" data-act="confirm-action">SAVE</button></div>`;
        $('#md').classList.add('show');
        const inp = $('#ask-in'); inp.focus(); inp.select();
    });
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'ask-in') { e.preventDefault(); closeDialog(true); } });
function confirmInApp(title, message, action = 'DELETE') {
    if (pendingConfirmation) closeDialog();
    return new Promise(resolve => {
        pendingConfirmation = { resolve, trigger: document.activeElement };
        $('#mb').innerHTML = `<h3>${esc(title)}</h3><p>${esc(message)}</p><div style="display:flex;gap:12px;margin-top:24px"><button class="btn" style="flex:1" data-act="close">CANCEL</button><button class="btn f" style="flex:1" data-act="confirm-action">${esc(action)}</button></div>`;
        $('#md').classList.add('show');
        $('#mb [data-act="close"]').focus();
    });
}

// Button actions
document.addEventListener('click', async (e) => {
    if (e.target.id === 'md') return closeDialog();
    const im = e.target.closest('#mimg');
    if (im && S.pm && !e.target.closest('.pin,.pop')) {
        const n = (S.tag || '').trim();
        if (!n) { S.pm = false; render(); return toast('Type the piece name first'); }
        const r = im.getBoundingClientRect(), id = S.model, l = pinsOf(id).slice();
        l.push({ x: +((e.clientX - r.left) / r.width * 100).toFixed(1), y: +((e.clientY - r.top) / r.height * 100).toFixed(1), n });
        S.pins[id] = l; sv('pins', S.pins); S.tag = ''; S.pm = false; render();
        return;
    }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act, v = b.dataset.v, i = +b.dataset.i;
    switch (a) {
        case 'pin': { const side = b.dataset.side; S.fp = (S.fp && S.fp.side === side && S.fp.i === i) ? null : { side, i }; render(); break; }
        case 'closepin': S.fp = null; render(); break;
        case 'prev': case 'next': { const n = ARTIST.photos.length; S.slide = (S.slide + (a === 'next' ? 1 : n - 1)) % n; if (S.fp && S.fp.side === 'a') S.fp = null; S.px = true; render(); break; }
        case 'slide': S.slide = i; if (S.fp && S.fp.side === 'a') S.fp = null; S.px = true; render(); break;
        case 'scan': S.scan = !S.scan; sv('scan', S.scan); S.px = true; render(); break;
        case 'model': S.model = v; S.fp = null; S.pm = false; sv('model', v); S.px = true; render(); break;
        case 'pm': { const t = $('#tg'); S.tag = t ? t.value : S.tag; S.pm = !S.pm; render(); break; }
        case 'renamemodel': {
            const m = curModel();
            if (!m) break;
            const name = await askInApp('RENAME', 'Name this model or photo', m.name || 'Model ' + (S.models.indexOf(m) + 1));
            if (name === null) break;
            const trimmed = name.trim().slice(0, 40);
            if (!trimmed) { toast('Name can\u2019t be empty'); break; }
            m.name = trimmed;
            sv('models', S.models);
            render();
            toast('Renamed to "' + trimmed + '"');
            break;
        }
        case 'piecepage': {
            piecePage = +v;
            render();
            break;
        }
        case 'delmodel': {
            const id = S.model;
            if (!curModel()) break;
            if (!await confirmInApp('DELETE PHOTO?', 'This photo and all its pins will be removed.')) break;
            S.models = S.models.filter(m => m.id !== id); delete S.pins[id]; delete S.lc[id];
            S.model = S.models[0] ? S.models[0].id : ''; S.fp = null; S.pm = false; S.tag = '';
            sv('models', S.models); sv('pins', S.pins); sv('model', S.model); render();
            break;
        }
        case 'rmpin': {
            if (!S.fp || S.fp.side !== 'm') break;
            if (!await confirmInApp('REMOVE PIN?', 'This pin will be removed from your photo.')) break;
            const l = pinsOf(S.model).slice(); l.splice(S.fp.i, 1);
            S.pins[S.model] = l; sv('pins', S.pins); S.fp = null; render();
            break;
        }
        case 'cadd': {
            const z = Math.max(0, ...S.cv.map(q => q.z)) + 1;
            S.cv.push({ id: b.dataset.id, x: 50, y: 50, w: 34, r: 0, z });
            S.sel = S.cv.length - 1; cvSave(); cvDraw(); toast('Added. Drag it where you want it.');
            break;
        }
        case 'cs': case 'cr': case 'cx': {
            const q = S.cv[S.sel];
            if (!q) { toast('Tap a piece on the canvas first'); break; }
            if (a === 'cs') q.w = Math.max(8, Math.min(100, q.w * (+v > 0 ? 1.12 : .89)));
            else if (a === 'cr') q.r += +v * 8;
            else { S.cv.splice(S.sel, 1); S.sel = -1; }
            cvSave(); cvDraw();
            break;
        }
        case 'cclear':
            if (!S.cv.length) break;
            if (!await confirmInApp('CLEAR COLLAGE?', 'All pieces will be removed from the canvas. Your library and saved looks will stay.', 'CLEAR')) break;
            S.cv = []; S.sel = -1; cvSave(); cvDraw();
            break;
        case 'cbd': { S.bd = !S.bd; sv('bd', S.bd); const e2 = $('#bdi'); if (e2) e2.style.display = S.bd ? 'block' : 'none'; break; }
        case 'csave': saveCollageLook(); break;
        case 'lopen': {
            const l = collageLooks[i];
            if (!l) break;
            S.cv = l.pieces.filter(q => pc(q.id)).map(({ id, x, y, w, r, z }) => ({ id, x, y, w, r, z }));
            S.bd = l.bd; S.sel = -1; collageName = l.name; cvSave(); sv('bd', S.bd);
            const missing = l.pieces.length - S.cv.length;
            location.hash = '#build';
            if (missing) toast(missing + ' deleted piece(s) could not be restored in this look.');
            break;
        }
        case 'deletecollage': {
            if (!await confirmInApp('DELETE LOOK?', 'This saved look will be removed from your gallery.')) break;
            const next = collageLooks.filter((_, j) => j !== i);
            if (sv('collageLooks', next)) { collageLooks = next; render(); }
            break;
        }
        case 'cdel': {
            if (!await confirmInApp('DELETE PIECE?', 'This uploaded piece will be removed from your library and current collage.')) break;
            S.cp = S.cp.filter(p => p.id !== b.dataset.id);
            S.cv = S.cv.filter(q => q.id !== b.dataset.id); S.sel = -1;
            sv('pieces', S.cp);
            const total = Math.ceil((PIECES.length + S.cp.length) / 4);
            piecePage = Math.max(0, Math.min(piecePage, total - 1));
            cvSave(); render();
            break;
        }
        case 'reset': {
            if (!await confirmInApp('CLEAR SAVED DATA?', 'This removes your uploads, pins and saved looks from this browser.', 'CLEAR')) break;
            try { Object.keys(localStorage).filter(k => k.startsWith('ether.')).forEach(k => localStorage.removeItem(k)); } catch (x) { }
            location.reload();
            break;
        }
        case 'fx': FX = !FX; sv('fx', FX); applyFx(); break;
        case 'close': closeDialog(); break;
        case 'confirm-action': closeDialog(true); break;
    }
});

// Keyboard, uploads and drag-and-drop
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDialog(); if (pendingConfirmation && e.key === 'Tab') { const buttons = [...$('#mb').querySelectorAll('button')]; e.preventDefault(); buttons[document.activeElement === buttons[0] ? 1 : 0].focus(); return; } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', e => { if (e.target.id === 'collage-name') collageName = e.target.value; if (e.target.id === 'tg') S.tag = e.target.value; });
document.addEventListener('change', async (e) => {
    const t = e.target, f = t.files && t.files[0];
    if (!f) return;
    if (t.id === 'pf') {
        await addPictures(t.files, !!($('#rb') && $('#rb').checked));
        t.value = '';
    } else if (t.id === 'mf') {
        const u = await shrink(f, 640);
        if (!u) return toast('That file could not be read, try another image');
        const id = 'u' + Date.now();
        S.models.push({ id, name: 'Model ' + (S.models.length + 1), photo: u });
        S.model = id; S.fp = null; S.px = true;
        if (sv('models', S.models)) { sv('model', id); toast('Model added. Type a piece name, tap ADD PIN, then tap the photo.'); }
        render();
    }
});
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('[data-id]'); if (c && e.dataTransfer) e.dataTransfer.setData('text/plain', c.dataset.id); });

// Background removal
function cutout(src, tol) { return new Promise(ok => { const im = new Image(); im.onload = () => { const k = Math.min(1, 420 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h), p = d.data, seen = new Uint8Array(w * h), ref = []; if (p[3] < 250 && p[(w - 1) * 4 + 3] < 250 && p[(h * w - 1) * 4 + 3] < 250) { ok(c.toDataURL('image/png')); return; } for (const [a, b] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3], [w >> 1, 2], [w >> 1, h - 3], [2, h >> 1], [w - 3, h >> 1]]) { const i = (b * w + a) * 4; ref.push([p[i], p[i + 1], p[i + 2]]); } const near = i => { let m = 1e9; for (const r of ref) { const e = (p[i] - r[0]) ** 2 + (p[i + 1] - r[1]) ** 2 + (p[i + 2] - r[2]) ** 2; if (e < m) m = e; } return m < tol * tol * 3; }; const st = []; for (let a = 0; a < w; a++) st.push(a, (h - 1) * w + a); for (let b = 0; b < h; b++) st.push(b * w, b * w + w - 1); while (st.length) { const i = st.pop(); if (seen[i] || !near(i * 4)) continue; seen[i] = 1; const a = i % w; if (a > 0) st.push(i - 1); if (a < w - 1) st.push(i + 1); if (i >= w) st.push(i - w); if (i < w * (h - 1)) st.push(i + w); } for (let i = 0; i < w * h; i++) if (seen[i]) p[i * 4 + 3] = 0; x.putImageData(d, 0, 0); ok(c.toDataURL('image/png')); }; im.onerror = () => ok(null); im.src = src; }); }

// Collage pointer interactions
let dr = null;
document.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('.pc'); if (!el) { if (e.target.closest && e.target.closest('#cv')) { S.sel = -1; mark(); } return; } const i = +el.dataset.i; S.sel = i; mark(); const r = $('#cv').getBoundingClientRect(), q = S.cv[i]; dr = { i, el, r, dx: e.clientX - (r.left + q.x / 100 * r.width), dy: e.clientY - (r.top + q.y / 100 * r.height) }; try { el.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
document.addEventListener('pointermove', e => { if (!dr) return; const q = S.cv[dr.i]; q.x = Math.max(0, Math.min(100, (e.clientX - dr.dx - dr.r.left) / dr.r.width * 100)); q.y = Math.max(0, Math.min(100, (e.clientY - dr.dy - dr.r.top) / dr.r.height * 100)); dr.el.style.left = q.x + '%'; dr.el.style.top = q.y + '%'; });
document.addEventListener('pointerup', () => { if (dr) { dr = null; cvSave(); } });
document.addEventListener('drop', e => { const c = e.target.closest && e.target.closest('#cv'); if (!c) return; e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (!pc(id)) return; const r = c.getBoundingClientRect(), z = Math.max(0, ...S.cv.map(q => q.z)) + 1; S.cv.push({ id, x: +((e.clientX - r.left) / r.width * 100).toFixed(1), y: +((e.clientY - r.top) / r.height * 100).toFixed(1), w: 34, r: 0, z }); S.sel = S.cv.length - 1; cvSave(); cvDraw(); });
document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('#cv')) e.preventDefault(); });

// Pictures: upload (several at once) or paste, each lands on the canvas ready to play with
async function addPictures(files, removeBg) {
    const list = [...(files || [])].filter(f => f.type && f.type.startsWith('image/'));
    if (!list.length) return toast('Choose image files');
    toast('Adding ' + list.length + (list.length > 1 ? ' pictures...' : ' picture...'));
    let added = 0;
    for (const f of list.slice(0, 12)) {
        let u = await shrink(f, 800, 1);
        if (u && removeBg) u = (await cutout(u, +($('#pt') ? $('#pt').value : 42))) || u;
        if (!u) continue;
        const id = 'u' + Date.now() + '_' + added;
        let name = (f.name || '').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim().slice(0, 40);
        if (!name || name.toLowerCase() === 'image') name = 'Picture ' + (S.cp.length + 1);
        S.cp.push({ id, name, src: u });
        const z = Math.max(0, ...S.cv.map(q => q.z)) + 1;
        S.cv.push({ id, x: 30 + (added * 9) % 45, y: 35 + (added * 11) % 40, w: 40, r: 0, z });
        added++;
    }
    if (!added) return toast('That file could not be read, try another image');
    S.sel = S.cv.length - 1;
    sv('pieces', S.cp); cvSave();
    piecePage = Math.floor((PIECES.length + S.cp.length - 1) / 4);
    if (curRoute() === 'build') render();
    toast(added + (added > 1 ? ' pictures added. Drag them around.' : ' picture added. Drag it around.'));
}
document.addEventListener('paste', e => {
    if (curRoute() !== 'build') return;
    const files = [...(e.clipboardData && e.clipboardData.files ? e.clipboardData.files : [])].filter(f => f.type && f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    addPictures(files, !!($('#rb') && $('#rb').checked));
});

// Photos in Find glitch when something switches
function pxGlitch() {
    if (!S.px) return;
    S.px = false;
    if (!FX || reduceMotion()) return;
    document.querySelectorAll('.stage .ph2 img').forEach(img => { img.classList.add('pxg'); setTimeout(() => img.classList.remove('pxg'), 650); });
}

// Home page: a butterfly made of ones and zeros (SHARPENED VERSION, BIGGER)
function startButterfly() {
    clearInterval(bfTimer);
    const cv = $('#bf');
    const ctx = cv && cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    const W = Math.max(320, Math.min(700, innerWidth - 80)), H = Math.round(W * .82), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const cell = W / 40, cols = Math.floor(W / cell), rows = Math.floor(H / cell);

    const inE = (x, y, cx, cy, rx, ry, rot) => {
        const dx = x - cx, dy = y - cy;
        const u =  dx * Math.cos(rot) + dy * Math.sin(rot);
        const v = -dx * Math.sin(rot) + dy * Math.cos(rot);
        return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
    };
    const sharpE = (x, y, cx, cy, rx, ry, rot, sharp) => {
        const dx = x - cx, dy = y - cy;
        const u =  dx * Math.cos(rot) + dy * Math.sin(rot);
        const v = -dx * Math.sin(rot) + dy * Math.cos(rot);
        return (u / rx) ** 2 + Math.pow(Math.abs(v / ry), sharp) <= 1;
    };

    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const nx = (c + .5) / cols * 2 - 1, ny = (r + .5) / rows * 2 - 1, ax = Math.abs(nx);
        let kind = '';
        if (ax < .05 && ny > -.42 && ny < .55 && inE(ax, ny, 0, .06, .06, .5, 0)) kind = 'body';
        else if (Math.abs(ny + .42 + (ax * 1.5)) < .035 && ax < .17 && ny < -.4) kind = 'body';
        else if (sharpE(ax, ny, .48, -.28, .50, .20, -.58, 1.45)) kind = sharpE(ax, ny, .55, -.32, .18, .09, -.58, 1.45) && Math.random() < .6 ? '' : 'up';
        else if (sharpE(ax, ny, .36, .38, .34, .17, .68, 1.45)) kind = sharpE(ax, ny, .42, .40, .10, .06, .68, 1.45) && Math.random() < .6 ? '' : 'low';
        if (!kind) continue;
        const col = kind === 'body' ? '#EAF4FF' : kind === 'up' ? `hsl(${190 + ax * 45}, 100%, ${62 - ax * 12}%)` : `hsl(${325 - ax * 35}, 100%, 72%)`;
        cells.push({ nx, ny, ch: Math.random() < .5 ? '0' : '1', col, wing: kind !== 'body' });
    }

    const draw = t => {
        if (document.hidden) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.font = Math.round(cell * 1.15) + 'px VT323, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const flap = reduceMotion() ? 1 : .8 + .2 * Math.cos(t / 380);
        for (const k of cells) {
            if (!reduceMotion() && Math.random() < .03) k.ch = k.ch === '0' ? '1' : '0';
            ctx.fillStyle = k.col;
            ctx.fillText(k.ch, W / 2 + k.nx * (W / 2) * (k.wing ? flap : 1), H / 2 + k.ny * (H / 2));
        }
    };

    draw(0);
    if (!reduceMotion()) { const t0 = Date.now(); bfTimer = setInterval(() => draw(Date.now() - t0), 70); }
}

// Glitch rain background
function startRain() {
  const cv = document.getElementById('rain');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = window.innerWidth * dpr;
    cv.height = window.innerHeight * dpr;
    cv.style.width = window.innerWidth + 'px';
    cv.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);
  const COLORS = ['#7CC8FF', '#3DA5FF', '#2A6BFF', '#FF8AD8', '#00E5FF'];
  const CHARS = ['0', '1', '0', '1', '0', '1', '\u2588', '\u2593', '\u2591', '|', '\u00b7'];
  const PIECE_COUNT = 60;
  const pieces = [];
  for (let i = 0; i < PIECE_COUNT; i++) {
    pieces.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: 2 + Math.random() * 14,
      speed: 0.3 + Math.random() * 1.5,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      char: Math.random() < 0.5 ? null : CHARS[Math.floor(Math.random() * CHARS.length)],
    });
  }
  function draw() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of pieces) {
      p.y += p.speed;
      if (p.y > window.innerHeight + 20) {
        p.y = -20;
        p.x = Math.random() * window.innerWidth;
      }
      if (Math.random() < 0.004) {
        p.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      }
      if (Math.random() < 0.002) {
        p.char = Math.random() < 0.5 ? null : CHARS[Math.floor(Math.random() * CHARS.length)];
      }
      ctx.fillStyle = p.color;
      if (p.char === null) {
        ctx.fillRect(p.x, p.y, p.size, p.size * 1.5);
      } else {
        ctx.font = Math.round(p.size * 2) + 'px VT323, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.char, p.x, p.y);
      }
    }
    requestAnimationFrame(draw);
  }
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of pieces) {
      ctx.fillStyle = p.color;
      if (p.char === null) ctx.fillRect(p.x, p.y, p.size, p.size * 1.5);
      else {
        ctx.font = Math.round(p.size * 2) + 'px VT323, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.char, p.x, p.y);
      }
    }
    return;
  }
  draw();
}
startRain();

// Glitch layer
let FX = ld('fx', true);
const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function applyFx() {
    document.documentElement.dataset.fx = FX ? 'on' : 'off';
    const b = document.querySelector('.fxbtn');
    if (b) { b.textContent = 'GLITCH: ' + (FX ? 'ON' : 'OFF'); b.setAttribute('aria-pressed', String(FX)); }
}
const GL = '\u2588\u2593\u2592\u2591<>/\\|#@%&*+=';
function scramble(el) {
    if (!el || !FX || reduceMotion()) return;
    const final = el.textContent;
    el.setAttribute('aria-label', final);
    let f = 0;
    const t = setInterval(() => {
        f++;
        if (f >= 14 || !el.isConnected) { clearInterval(t); el.textContent = final; return; }
        const keep = Math.floor(final.length * f / 14);
        el.textContent = final.split('').map((c, i) => i < keep || c === ' ' ? c : GL[Math.floor(Math.random() * GL.length)]).join('');
    }, 35);
}
function glitchIn() {
    try {
        const app = $('#app');
        app.classList.remove('gl-in'); void app.offsetWidth; app.classList.add('gl-in');
        scramble(app.querySelector('.page > .sub'));
    } catch (x) { }
}
(function tearLoop() {
    if (reduceMotion()) return;
    const go = () => {
        if (FX && !dr && !document.hidden) { document.body.classList.add('tear'); setTimeout(() => document.body.classList.remove('tear'), 260); }
        setTimeout(go, 5000 + Math.random() * 9000);
    };
    setTimeout(go, 4000);
})();
applyFx();

addEventListener('hashchange', () => { if (pendingConfirmation) closeDialog(); render(); scrollTo(0, 0); });
render();
