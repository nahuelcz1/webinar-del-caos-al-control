(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  root.classList.add('js');
  let genyCapture = false; // true mientras se está tocando el teléfono en vivo
  const body = document.body;
  const deck = $('#deck'), slides = $$('.slide'), N = slides.length;
  const reduce = false; // las animaciones se muestran siempre, aunque Windows tenga desactivados los efectos de animación
  let cur = -1;

  /* retraso escalonado para las entradas de cada slide */
  slides.forEach(s => $$('[data-a]', s).forEach((el, k) => el.style.setProperty('--d', Math.min(80 + k * 70, 900) + 'ms')));

  /* índices para animaciones escalonadas */
  $$('.chain li').forEach((el, k) => el.style.setProperty('--li', k));
  $$('.pipe li').forEach((el, k) => el.style.setProperty('--pi', k));
  $$('.timeline .dot').forEach((el, k) => el.style.setProperty('--ti', k));
  $$('.isl').forEach((el, k) => el.style.setProperty('--n', k));

  /* títulos que aparecen palabra por palabra */
  $$('[data-words]').forEach(h => {
    let wi = 0;
    const wrap = (node, accent) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          let text = n.textContent;
          // un signo pegado a la palabra anterior (", RR.HH." o "momento.”") viaja con esa palabra y no puede quedar solo al inicio de la línea
          const prev = n.previousSibling, glued = text.match(/^\S+/);
          const lastW = prev && prev.nodeType === 1 && [...prev.querySelectorAll('.w')].pop();
          if (glued && lastW) {
            const pu = document.createElement('span');
            pu.className = 'punct'; pu.textContent = glued[0];
            lastW.appendChild(pu); text = text.slice(glued[0].length);
          }
          const frag = document.createDocumentFragment();
          text.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const sp = document.createElement('span');
            sp.className = 'w' + (accent ? ' accent' : ''); sp.style.setProperty('--wi', wi++); sp.textContent = part;
            frag.appendChild(sp);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          const isAcc = n.classList.contains('accent');
          if (isAcc) n.classList.remove('accent');
          wrap(n, accent || isAcc);
        }
      });
    };
    wrap(h, false);
    h.style.setProperty('--wd', h.closest('.s-hero') ? '120ms' : '80ms');
  });

  /* puntos */
  const dots = $('#dots');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Ir a la diapositiva ${i + 1}: ${s.dataset.title}`);
    b.onclick = () => go(i);
    dots.appendChild(b);
  });
  const dotBtns = $$('button', dots);

  /* al pasar por un punto aparece el título de ese slide */
  const dotTip = document.createElement('div');
  dotTip.className = 'dot-tip'; dotTip.setAttribute('aria-hidden', 'true'); document.body.appendChild(dotTip);
  const showTip = (b, i) => {
    dotTip.innerHTML = `<b>${i + 1}</b>`; dotTip.append(' ' + slides[i].dataset.title);
    const r = b.getBoundingClientRect();
    dotTip.style.left = (r.left + r.width / 2) + 'px'; dotTip.style.top = (r.top - 12) + 'px';
    dotTip.classList.add('on');
  };
  dotBtns.forEach((b, i) => {
    b.addEventListener('pointerenter', () => showTip(b, i)); b.addEventListener('focus', () => showTip(b, i));
    b.addEventListener('pointerleave', () => dotTip.classList.remove('on')); b.addEventListener('blur', () => dotTip.classList.remove('on'));
  });

  /* pasar el mouse por una cifra la vuelve a contar */
  $$('.stat-card, .case-nums > div').forEach(c => {
    let last = 0;
    c.addEventListener('pointerenter', () => { const now = Date.now(); if (now - last > 2500) { last = now; count(c); } });
  });

  /* vista general */
  const ov = $('#overview'), ovGrid = $('#ovGrid');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'ov-i' + (s.classList.contains('dark') ? ' dk' : '');
    b.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><span></span>`;
    $('span', b).textContent = s.dataset.title;
    b.onclick = () => { openOv(false); go(i); };
    ovGrid.appendChild(b);
  });
  const ovBtns = $$('.ov-i', ovGrid);
  function openOv(open) {
    ov.hidden = !open;
    if (open) { ovBtns.forEach((b, k) => b.classList.toggle('cur', k === cur)); ovBtns[cur].focus(); ovBtns[cur].scrollIntoView({ block: 'center' }); }
    else $('#gridBtn').focus();
  }
  $('#gridBtn').onclick = () => openOv(true);
  $('#ovClose').onclick = () => openOv(false);

  /* cifras que cuentan */
  function count(slide) {
    $$('.stat', slide).forEach(el => {
      const t = el.dataset.t || (el.dataset.t = el.textContent.trim());
      const m = t.match(/^([^\d]*)([\d.,]+)(.*)$/); if (!m || reduce) return;
      const raw = m[2], dec = raw.includes(',') ? raw.split(',')[1].length : 0;
      const val = parseFloat(raw.replace(/\./g, '').replace(',', '.'));
      const fmt = v => v.toLocaleString('es-PY', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      const t0 = performance.now() + 350, dur = 1200;
      const step = n => { const p = Math.max(0, Math.min(1, (n - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
        el.textContent = m[1] + fmt(val * e) + m[3]; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  function countRange(slide) {
    $$('.range', slide).forEach(el => {
      const a = +el.dataset.from, b = +el.dataset.to; if (reduce) return;
      const t0 = performance.now() + 350, dur = 1200;
      const step = n => { const p = Math.max(0, Math.min(1, (n - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(a * e) + ' – ' + Math.round(b * e); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  /* navegación */
  function go(i, instant) {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === cur) return;
    const prev = cur; cur = i;
    if (instant) { deck.style.transition = 'none'; requestAnimationFrame(() => deck.style.transition = ''); }
    deck.style.transform = `translateX(${-i * 100}vw)`;
    slides.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.setAttribute('aria-hidden', k !== i); s.inert = k !== i; });
    slides[i].scrollTop = 0;
    body.classList.toggle('is-dark', slides[i].classList.contains('dark'));
    dotBtns.forEach((b, k) => b.setAttribute('aria-current', k === i));
    $('#counter').textContent = `${i + 1} / ${N}`;
    $('#progress').style.width = ((i + 1) / N * 100) + '%';
    $('#prevBtn').disabled = i === 0; $('#nextBtn').disabled = i === N - 1;
    $('#status').textContent = `Diapositiva ${i + 1} de ${N}: ${slides[i].dataset.title}`;
    if (prev !== -1) clearInk();
    count(slides[i]); countRange(slides[i]);
    if (prev !== -1 && !reduce) { const s = slides[i]; s.classList.remove('entering'); void s.offsetWidth; s.classList.add('entering'); setTimeout(() => s.classList.remove('entering'), 950); }
    try { history.replaceState(null, '', '#' + (i + 1)); } catch (e) {}
  }
  const next = () => go(cur + 1), prev = () => go(cur - 1);
  $('#nextBtn').onclick = next; $('#prevBtn').onclick = prev;

  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select')) return;
    if (genyCapture) return; // mientras usás el teléfono en vivo, el teclado es para la app
    if (!ov.hidden) { if (e.key === 'Escape') openOv(false); return; }
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' '].includes(k)) { if (k === ' ' && e.target.closest('button')) return; e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(N - 1); }
    else if (k === 'g' || k === 'G') openOv(true);
    else if (k === 'f' || k === 'F') $('#fsBtn').click();
    else if (k === 'm' || k === 'M') toggleMarker();
    else if (k === 'Escape' && body.classList.contains('drawing')) toggleMarker(false);
  });

  /* rueda / trackpad horizontal */
  let wheelLock = 0;
  addEventListener('wheel', e => {
    if (!ov.hidden || Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 30) return;
    if (e.target.closest && e.target.closest('.geny-phone')) return;
    const now = Date.now(); if (now < wheelLock) return; wheelLock = now + 900;
    e.deltaX > 0 ? next() : prev();
  }, { passive: true });

  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n) go(n - 1); });
  addEventListener('resize', () => { deck.style.transition = 'none'; deck.style.transform = `translateX(${-cur * 100}vw)`; requestAnimationFrame(() => deck.style.transition = ''); sizeInk(); });

  /* pantalla completa */
  $('#fsBtn').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch (e) {} };

  /* controles: se ocultan solos, salvo que estén fijados */
  const pin = $('#pinBtn');
  pin.onclick = () => { const on = !body.classList.contains('pinned'); body.classList.toggle('pinned', on); pin.setAttribute('aria-pressed', on); };
  let idleT; const wake = () => { body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => body.classList.add('idle'), 2600); };
  ['mousemove', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, wake, { passive: true })); wake();

  /* switch Antes / Con Punto OK */
  $$('.sw').forEach(sw => sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', on);
    sw.closest('.flip').classList.toggle('is-on', on);
  }));

  /* pestañas de casos */
  const tabs = $$('[role=tab]');
  function selTab(t, focus) {
    const from = tabs.findIndex(x => x.getAttribute('aria-selected') === 'true'), to = tabs.indexOf(t);
    if (from === to) return;
    tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      const pnl = $('#' + x.getAttribute('aria-controls')); pnl.hidden = !on;
      if (on) { pnl.style.setProperty('--dir', to > from ? 1 : -1); pnl.classList.remove('enter'); void pnl.offsetWidth; pnl.classList.add('enter'); } });
    if (focus) t.focus();
  }
  tabs.forEach((t, i) => {
    t.onclick = () => selTab(t);
    t.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); selTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* "Ver" en los roles */
  $$('.more').forEach(b => b.onclick = () => {
    const card = b.closest('.role'), open = !card.classList.contains('open');
    card.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
  });

  /* índice para las listas del slide 19 */
  $$('.sc-cols li').forEach(li => li.style.setProperty('--k', [...li.parentNode.children].indexOf(li)));

  /* slide 17: el tablero cambia un poco cada 5 segundos, como si fueran datos en vivo */
  const dashSlide = $('.dash') && $('.dash').closest('.slide');
  if (dashSlide) {
    const punct = $('[data-live="punct"]', dashSlide), aus = $('[data-live="aus"]', dashSlide), bars = $$('.bar[data-base]', dashSlide);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const tween = (el, from, to, fmt) => {
      const t0 = performance.now(), dur = 900;
      const step = n => { const p = Math.min(1, (n - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    let pv = 94, av = 3, bv = bars.map(b => +b.dataset.base);
    setInterval(() => {
      if (!dashSlide.classList.contains('is-active')) return;
      const np = clamp(pv + Math.round((Math.random() - .5) * 4), 90, 97);
      const na = clamp(av + Math.round((Math.random() - .5) * 2.4), 1, 6);
      tween(punct, pv, np, v => Math.round(v) + '%'); tween(aus, av, na, v => String(Math.round(v)));
      pv = np; av = na;
      const nb = bv.map((v, k) => clamp(v + Math.round((Math.random() - .5) * 3), Math.max(1, +bars[k].dataset.base - 3), +bars[k].dataset.base + 3));
      const max = Math.max(...nb, 12);
      bars.forEach((b, k) => { tween($('b', b), bv[k], nb[k], v => String(Math.round(v))); $('i', b).style.setProperty('--v', (nb[k] / max).toFixed(3)); });
      bv = nb;
    }, 5000);
  }

  /* slide 14: turnos con una hora que avanza (o que se mueve con el mouse) */
  const shRows = $('#shRows');
  if (shRows) {
    const shSlide = shRows.closest('.slide'), rows = $$('.sh-row', shRows), nowEl = $('#shNow');
    const clock = $('#shClock'), countEl = $('#shCount'), info = $('#shInfo'), weekEl = $('#shWeek'), hand = $('.sh-clock i', shSlide);
    const defInfo = info.innerHTML;
    $$('.sh-track i', shRows).forEach(b => {
      const s = +b.dataset.s, e = +b.dataset.e;
      b.style.setProperty('--l', (s - 6) / 15 * 100 + '%'); b.style.setProperty('--w', (e - s) / 15 * 100 + '%');
    });
    let t = 6, scrub = null, week = 1, prevT = performance.now();
    const fmt = h => { const m = Math.floor(h * 60 / 5) * 5; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
    const setWeek = w => {
      week = w; weekEl.textContent = w === 1 ? 'Semana 1 · mañana' : 'Semana 2 · tarde';
      $$('.rot', shRows).forEach(b => b.classList.toggle('off', +b.dataset.week !== w));
    };
    const hourAt = x => { const tr = $('.sh-track', rows[0]).getBoundingClientRect(); return Math.max(6, Math.min(21, 6 + (x - tr.left) / tr.width * 15)); };
    function render(h) {
      const tr = $('.sh-track', rows[0]).getBoundingClientRect(), rr = shRows.getBoundingClientRect();
      nowEl.style.left = (tr.left - rr.left + (h - 6) / 15 * tr.width) + 'px';
      clock.textContent = fmt(h); hand.style.setProperty('--hand', (h / 12 * 360 + 180) + 'deg');
      let n = 0;
      rows.forEach(r => {
        let working = false;
        $$('.sh-track i', r).forEach(b => {
          const on = !b.classList.contains('off') && h >= +b.dataset.s && h < +b.dataset.e;
          b.classList.toggle('on', on); if (on) working = true;
        });
        r.classList.toggle('working', working); if (working) n++;
      });
      countEl.textContent = n;
    }
    function loop(now) {
      const dt = Math.min(100, now - prevT); prevT = now;
      if (shSlide.classList.contains('is-active')) {
        if (scrub === null) {
          t += dt / 1000 * 1.25;               // un día completo (06 a 21 h) en 12 segundos
          if (t >= 21) { t = 6; setWeek(week === 1 ? 2 : 1); }
        }
        render(scrub ?? t);
      }
      requestAnimationFrame(loop);
    }
    const showInfo = html => { if (info.innerHTML !== html) info.innerHTML = html; };
    shRows.addEventListener('pointermove', e => {
      scrub = hourAt(e.clientX);
      const row = e.target.closest('.sh-row');
      rows.forEach(r => r.classList.toggle('hl', r === row));
      shRows.classList.toggle('hovering', !!row);
      showInfo(row ? row.dataset.info : defInfo);
    });
    shRows.addEventListener('pointerleave', () => {
      if (scrub !== null) t = scrub; scrub = null;
      rows.forEach(r => r.classList.remove('hl')); shRows.classList.remove('hovering'); showInfo(defInfo);
    });
    rows.forEach(r => {
      r.addEventListener('focus', () => { r.classList.add('hl'); shRows.classList.add('hovering'); showInfo(r.dataset.info); });
      r.addEventListener('blur', () => { r.classList.remove('hl'); shRows.classList.remove('hovering'); showInfo(defInfo); });
    });
    setWeek(1); requestAnimationFrame(loop);
  }

  /* slide "app en vivo": teléfono de Genymotion SaaS dentro de la página.
     El token de la API NO está en el código: se carga desde el panel ⚙ y queda solo en este navegador. */
  const genyPhone = $('#genyPhone');
  if (genyPhone && $('#genyStart')) {   // Genymotion quedó desactivado: el slide muestra el celular real compartido
    const GENY = 'https://api.geny.io/cloud';
    const PLAYER = 'https://cdn.jsdelivr.net/npm/@genymotion/device-web-player@4.2.1/dist/';
    const store = {
      get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
      set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
      del: k => { try { localStorage.removeItem(k); } catch (e) {} }
    };
    const startBtn = $('#genyStart'), stopBtn = $('#genyStop'), gear = $('#genyGear'), cfg = $('#genyCfg');
    const tokenIn = $('#genyToken'), recipeSel = $('#genyRecipe'), statusEl = $('#genyStatus');
    const screenEl = $('#genyScreen'), idleTxt = $('#genyIdleTxt');
    let player = null, busy = false;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const status = (txt, kind) => { statusEl.textContent = txt; statusEl.className = 'geny-status' + (kind ? ' ' + kind : ''); };
    const token = () => store.get('geny_token'), recipe = () => store.get('geny_recipe');

    async function api(path, opts = {}) {
      const r = await fetch(GENY + path, {
        method: opts.method || 'GET',
        headers: { 'x-api-token': token(), 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: opts.body ? JSON.stringify(opts.body) : undefined
      });
      if (!r.ok) {
        let msg = ''; try { const j = await r.json(); msg = j.message || j.detail || j.error || ''; } catch (e) {}
        throw new Error(r.status === 401 || r.status === 403 ? 'el token no es válido' : `error ${r.status}${msg ? ': ' + msg : ''}`);
      }
      return r.status === 204 ? null : r.json().catch(() => null);
    }

    async function loadRecipes() {
      if (!token()) return;
      recipeSel.innerHTML = '<option value="">Cargando recipes…</option>';
      try {
        const data = await api('/v3/recipes/?page_size=100');
        const list = (data && data.results) || [];
        recipeSel.innerHTML = list.length ? '' : '<option value="">No hay recipes en esta cuenta</option>';
        list.forEach(rc => { const o = document.createElement('option'); o.value = rc.uuid; o.textContent = rc.name; recipeSel.appendChild(o); });
        const saved = recipe();
        // la recipe "PuntoOK webinar" (Android 14 con GApps y la app) siempre tiene prioridad
        const own = list.filter(rc => /puntook/i.test(rc.name)).sort((x, y) => String(y.created_at || y.updated_at || '').localeCompare(String(x.created_at || x.updated_at || '')))[0]; // si hay varias, la más nueva
        if (own) recipeSel.value = own.uuid;
        else if (saved && list.some(rc => rc.uuid === saved)) recipeSel.value = saved;
        else { const pick = list.find(rc => /android 14\.0 - genymotion phone/i.test(rc.name)) || list.find(rc => /android 15/i.test(rc.name)); if (pick) recipeSel.value = pick.uuid; }
        return recipeSel.value || '';
      } catch (e) { recipeSel.innerHTML = `<option value="">No se pudieron cargar (${e.message})</option>`; throw e; }
    }

    let pendingStart = false;   // true cuando el panel se abrió desde "Encender" (primera vez)
    const saveBtn = $('#genySave');
    const openCfg = (open, simple) => {
      cfg.hidden = !open; gear.setAttribute('aria-expanded', open);
      cfg.classList.toggle('simple', !!simple); saveBtn.textContent = simple ? 'Guardar y encender' : 'Guardar';
      if (!open) pendingStart = false;
      if (open) { tokenIn.value = token(); if (!simple) loadRecipes().catch(() => {}); setTimeout(() => tokenIn.focus(), 50); }
    };
    gear.onclick = () => openCfg(cfg.hidden);
    // la configuración del token queda oculta durante la presentación; aparece solo si falta el token,
    // o con Ctrl + Shift + G para cambiarlo
    const syncGear = () => { gear.hidden = !!(token() && recipe()) && cfg.hidden; };
    syncGear();
    addEventListener('keydown', e => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'G' || e.key === 'g')) { e.preventDefault(); gear.hidden = false; openCfg(cfg.hidden); syncGear(); }
    });
    tokenIn.addEventListener('change', () => { store.set('geny_token', tokenIn.value.trim()); if (!cfg.classList.contains('simple')) loadRecipes().catch(() => {}); });
    // guardar: valida el token, elige la recipe sola si no hay una y, si venía de "Encender", enciende directo
    cfg.addEventListener('submit', async e => {
      e.preventDefault();
      const tk = tokenIn.value.trim();
      if (!tk) { status('Pegá el token de Genymotion.', 'err'); tokenIn.focus(); return; }
      store.set('geny_token', tk);
      saveBtn.disabled = true; status('Verificando el token…');
      try {
        const chosen = (!cfg.classList.contains('simple') && recipeSel.value) || await loadRecipes();
        if (!chosen) throw new Error('no se encontró un teléfono Android para usar');
        store.set('geny_recipe', chosen);
      } catch (err) {
        store.del('geny_token');   // un token que no funciona no se guarda: se vuelve a pedir
        status('No se pudo usar ese token: ' + err.message + '. Revisá que esté completo.', 'err');
        return;
      } finally { saveBtn.disabled = false; }
      const go = pendingStart;
      openCfg(false); syncGear();
      status('Listo: el token quedó guardado en este navegador.');
      if (go) start();
    });
    $('#genyForget').onclick = () => { store.del('geny_token'); store.del('geny_recipe'); tokenIn.value = ''; recipeSel.innerHTML = '<option value="">Cargá el token para ver tus recipes</option>'; gear.hidden = false; status('Token borrado de este navegador.'); };

    function loadPlayer() {
      if (window.genyDeviceWebPlayer) return Promise.resolve();
      return new Promise((ok, fail) => {
        const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = PLAYER + 'css/device-renderer.min.css'; document.head.appendChild(css);
        const js = document.createElement('script'); js.src = PLAYER + 'js/device-renderer.min.js';
        js.onload = ok; js.onerror = () => fail(new Error('no se pudo cargar el reproductor de Genymotion'));
        document.head.appendChild(js);
      });
    }

    const setBusy = b => { busy = b; startBtn.disabled = b; };
    const showStop = on => { stopBtn.hidden = !on; };

    async function start() {
      if (busy) return;
      if (!token()) {   // primera vez en este navegador: pide solo el token y después enciende directo
        openCfg(true, true); pendingStart = true;
        status('Pegá el token de Genymotion que te pasaron. Se guarda en este navegador y no se vuelve a pedir.');
        return;
      }
      // revisa las recipes en cada encendido: así toma "PuntoOK webinar" apenas existe, también en el navegador del presentador
      try { const r = await loadRecipes(); if (r) store.set('geny_recipe', r); }
      catch (e) {
        if (/token no es v/.test(e.message)) {   // el token se borró o venció en Genymotion: lo olvida y pide uno nuevo
          store.del('geny_token'); openCfg(true, true); pendingStart = true;
          status('El token guardado ya no sirve. Pegá un token nuevo de Genymotion.', 'err');
          return;
        }
      }
      if (!recipe()) { gear.hidden = false; openCfg(true); status('Elegí el teléfono (recipe) y tocá Guardar.', 'err'); return; }
      setBusy(true); genyPhone.classList.add('booting'); idleTxt.textContent = 'Encendiendo…';
      try {
        let inst = null;
        const saved = store.get('geny_instance');
        if (saved) {   // si ya hay un teléfono encendido, lo reutiliza (no paga dos)
          try { inst = await api('/v1/instances/' + saved); } catch (e) { inst = null; }
          if (inst && !['ONLINE', 'BOOTING', 'CREATING', 'STARTING'].includes(inst.state)) inst = null;
        }
        if (!inst) {
          status('Pidiendo un teléfono a Genymotion…');
          inst = await api(`/v1/recipes/${recipe()}/start-disposable`, { method: 'POST', body: { instance_name: 'webinar-puntook', rename_on_conflict: true } });
          store.set('geny_instance', inst.uuid);
        }
        showStop(true);
        const t0 = Date.now();
        while (inst.state !== 'ONLINE') {
          if (['ERROR', 'DELETED', 'DELETING', 'STOPPING', 'EXPIRED', 'RECYCLED'].includes(inst.state)) throw new Error('el teléfono quedó en estado ' + inst.state);
          if (Date.now() - t0 > 6 * 60e3) throw new Error('tardó más de 6 minutos en encender');
          status(`Encendiendo el teléfono… ${Math.round((Date.now() - t0) / 1000)} s (suele tardar 1 o 2 minutos)`);
          await sleep(3000);
          inst = await api('/v1/instances/' + inst.uuid);
        }
        status('Conectando la pantalla…');
        const tk = await api('/v1/instances/access-token', { method: 'POST', body: { instance_uuid: inst.uuid } });
        await loadPlayer();
        connect(inst, tk.access_token);
      } catch (e) {
        genyPhone.classList.remove('booting'); idleTxt.textContent = 'Teléfono apagado';
        status('No se pudo encender: ' + e.message + '.', 'err');
      } finally { setBusy(false); }
    }

    function connect(inst, accessToken) {
      const { DeviceRendererFactory } = window.genyDeviceWebPlayer;
      screenEl.innerHTML = '';
      player = new DeviceRendererFactory().setupRenderer(screenEl, inst.webrtc_url, {
        token: accessToken,
        navbar: true, keyboard: true, mouse: true,
        fileUpload: !!inst.file_upload_url, fileUploadUrl: inst.file_upload_url,   // arrastrá el APK al teléfono para instalarlo
        // camera debe quedar activo: en el reproductor 4.2.1 crea el "mediaManager", que se usa en cada toque;
        // sin él, presionar la pantalla da error y solo llega el "soltar" (no se puede navegar). La barra igual está oculta.
        camera: true,
        battery: false, biometrics: false, clipboard: false, capture: false, diskIO: false,
        gappsInstall: false, fullscreen: false, gamepad: false, gps: false, identifiers: false, keyboardMapping: false,
        network: false, phone: false, power: false, rotation: false, streamResolution: false, streamBitrate: false,
        volume: false, wifi: false, showPhoneBorder: false
      });
      genyPhone.classList.remove('booting'); genyPhone.classList.add('live');
      showStop(true); startBtn.hidden = true; shieldBtn.hidden = false;
      setLocation();
      autoInstall(inst);
    }

    /* ubicación: el teléfono queda en Asunción (como el widget GPS de Genymotion), para que la app pueda marcar */
    const GPS = { latitude: -25.2637, longitude: -57.5759, altitude: 60, accuracy: 5 };
    async function setLocation() {
      for (let i = 0; i < 60; i++) { const v = $('video', screenEl); if (v && v.readyState >= 2) break; await sleep(500); }
      try {
        player.sendData({ channel: 'gps', messages: Object.entries(GPS).map(([k, v]) => `set ${k} ${v}`).concat('enable') });
      } catch (e) {}
    }

    /* escudo de privacidad: desenfoca la pantalla del teléfono para escribir la contraseña sin que se lea.
       Los toques y el teclado siguen llegando a la app. Botón del ojo o Ctrl + Shift + H. */
    const shieldBtn = $('#genyShield');
    const setShield = on => {
      genyPhone.classList.toggle('shielded', on); shieldBtn.setAttribute('aria-pressed', on);
      if (player) status(on ? 'Pantalla oculta: escribí la contraseña tranquilo. Volvé a tocar el ojo (o Ctrl + Shift + H) para mostrarla.' : 'En vivo: usá el mouse como si fuera tu dedo.', 'ok');
    };
    shieldBtn.onclick = () => setShield(!genyPhone.classList.contains('shielded'));
    addEventListener('keydown', e => {
      if (player && e.ctrlKey && e.shiftKey && (e.key === 'H' || e.key === 'h')) { e.preventDefault(); e.stopPropagation(); setShield(!genyPhone.classList.contains('shielded')); }
    }, true);

    /* Cada vez que se conecta, PuntoOK se (re)instala: al terminar, Android la abre sola, así el teléfono
       siempre arranca dentro de la app. El APK está en la carpeta apk/ de tu equipo (excluida del repo).
       Mientras tanto el teléfono muestra "Abriendo PuntoOK…" en vez de Android. */
    // toques simulados sobre la pantalla del teléfono (el reproductor los manda a Android como si fuera el dedo)
    async function unlock(withTap = true) {
      const v = $('video', screenEl); if (!v) return;
      const r = v.getBoundingClientRect(), x = r.left + r.width / 2;
      const ev = (type, y, buttons) => v.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons, view: window }));
      const tap = y => { ev('mousedown', y, 1); ev('mouseup', y, 0); };
      if (withTap) { tap(r.top + r.height * 0.5); await sleep(900); }   // despierta la pantalla
      const y0 = r.top + r.height * 0.85, y1 = r.top + r.height * 0.25;
      ev('mousedown', y0, 1);
      for (let i = 1; i <= 14; i++) { await sleep(25); ev('mousemove', y0 + (y1 - y0) * i / 14, 1); }
      ev('mouseup', y1, 0);                                  // desliza hacia arriba para desbloquear
      await sleep(1200);
    }

    async function autoInstall(inst) {
      if (!inst.file_upload_url) { status('En vivo: usá el mouse como si fuera tu dedo.', 'ok'); return; }
      // mismo teléfono y la app ya instalada (por ejemplo, después de recargar la página):
      // solo se reconecta, sin reinstalar ni tocar la pantalla, así la sesión de PuntoOK sigue abierta
      const key = 'geny_app_' + inst.uuid;
      if (store.get(key)) { status('Reconectado: PuntoOK sigue como la dejaste. Si la pantalla está negra, hacé un clic encima.', 'ok'); return; }
      genyPhone.classList.add('installing'); idleTxt.textContent = 'Abriendo PuntoOK…';
      status('Abriendo PuntoOK en el teléfono… (puede tardar unos segundos)');
      try {
        const r = await fetch('apk/PuntoOK.apk', { cache: 'no-store' });
        if (!r.ok) throw new Error('no se encontró el APK en la carpeta apk/');
        const file = new File([await r.blob()], 'PuntoOK.apk', { type: 'application/vnd.android.package-archive' });
        let input = null, upBtn = null;
        for (let i = 0; i < 40 && !(input && upBtn); i++) {
          input = $('.gm-uploader-plugin input[type="file"]', screenEl); upBtn = $('.gm-uploader-button', screenEl);
          if (!(input && upBtn)) await sleep(250);
        }
        if (!input || !upBtn) throw new Error('el teléfono no acepta archivos');
        // espera a que la pantalla del teléfono esté conectada: antes de eso el reproductor ignora la subida
        for (let i = 0; i < 60; i++) { const v = $('video', screenEl); if (v && v.readyState >= 2) break; await sleep(500); }
        await sleep(1500);
        // si el teléfono está bloqueado (al arrancar o por inactividad), lo despierta y desliza para desbloquearlo.
        // Se hace dos veces y con espera: recién encendido, la pantalla de bloqueo tarda unos segundos en responder.
        await sleep(3000); await unlock(); await sleep(1500); await unlock();
        // el reproductor solo sube con su cuadro abierto: se abre por detrás (está oculto con CSS)
        upBtn.click(); await sleep(400);
        const dt = new DataTransfer(); dt.items.add(file);
        input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
        const modal = $('.gm-uploader-plugin', screenEl), t0 = Date.now();
        while (true) {
          // el reproductor muestra el resultado quitando la clase "hidden" de estas secciones
          const ok = modal && modal.querySelector('.gm-upload-success'), bad = modal && modal.querySelector('.gm-upload-error');
          if (ok && !ok.classList.contains('hidden')) break;
          if (bad && !bad.classList.contains('hidden')) throw new Error('Genymotion no pudo instalarla');
          if (Date.now() - t0 > 3 * 60e3) throw new Error('tardó demasiado');
          await sleep(500);
        }
        const close = $('.gm-uploader-plugin .gm-modal-close-btn', screenEl); if (close) close.click();
        store.set(key, '1');
        // al terminar de instalarse, Android abre la app sola; el aviso "Updated by your admin" puede volver a mostrar
        // la pantalla de bloqueo: se desliza para quitarla (sin tocar, para no apretar nada dentro de la app)
        await sleep(2500); await unlock(false);
        await sleep(4500);
        status('En vivo: usá el mouse como si fuera tu dedo.', 'ok');
      } catch (e) {
        status('No se pudo abrir PuntoOK automáticamente: ' + e.message + '.', 'err');
      } finally {
        genyPhone.classList.remove('installing'); idleTxt.textContent = 'Teléfono apagado';
      }
    }

    async function stop() {
      try { player && player.disconnect(); } catch (e) {}
      player = null; screenEl.innerHTML = ''; genyCapture = false;
      genyPhone.classList.remove('live', 'booting', 'installing', 'shielded'); idleTxt.textContent = 'Teléfono apagado'; startBtn.hidden = false; shieldBtn.hidden = true;
      const id = store.get('geny_instance');
      if (!id) { showStop(false); status('El teléfono está apagado.'); return; }
      status('Apagando el teléfono…'); stopBtn.disabled = true;
      try {
        await api(`/v1/instances/${id}/stop-disposable`, { method: 'POST' });
        store.del('geny_instance'); store.del('geny_app_' + id); showStop(false);
        status('Teléfono apagado: ya no se cobra.');
      } catch (e) {
        status('No se pudo apagar (' + e.message + '). Apagalo desde cloud.geny.io para no seguir pagando.', 'err');
      } finally { stopBtn.disabled = false; }
    }

    startBtn.onclick = start;
    stopBtn.onclick = stop;
    // mientras tocás el teléfono, las flechas y la barra espaciadora van a la app y no cambian de slide
    // el teclado va a la app solo mientras el mouse está sobre el teléfono; al salir, las flechas vuelven a cambiar de slide
    genyPhone.addEventListener('pointerenter', () => { body.classList.add('on-phone'); genyCapture = !!player; });
    genyPhone.addEventListener('pointerleave', () => {
      body.classList.remove('on-phone'); genyCapture = false;
      if (document.activeElement && genyPhone.contains(document.activeElement)) document.activeElement.blur();
    });
    addEventListener('beforeunload', () => { try { player && player.disconnect(); } catch (e) {} });

    // al abrir la página: si quedó un teléfono encendido, avisa para no olvidarse de apagarlo
    if (token() && store.get('geny_instance')) {
      api('/v1/instances/' + store.get('geny_instance')).then(inst => {
        if (inst && ['ONLINE', 'BOOTING', 'CREATING', 'STARTING'].includes(inst.state)) { showStop(true); status('Hay un teléfono encendido: tocá “Encender teléfono” para verlo o “Apagar” para no seguir pagando.'); }
        else store.del('geny_instance');
      }).catch(() => {});
    }
  }

  /* marcador: los trazos se desvanecen solos después de unos segundos */
  const ink = $('#ink'), ctx = ink.getContext('2d'), mBtn = $('#markerBtn');
  const LIFE = 4500, FADE = 1100; let strokes = [], cur_s = null, raf = 0;
  function sizeInk() { const r = devicePixelRatio || 1; ink.width = innerWidth * r; ink.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
  function clearInk() { strokes = []; cur_s = null; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  function render() {
    const now = performance.now();
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    strokes = strokes.filter(st => st === cur_s || now - st.end < LIFE);
    strokes.forEach(st => {
      const age = st === cur_s ? 0 : now - st.end, a = age < LIFE - FADE ? 1 : Math.max(0, (LIFE - age) / FADE);
      ctx.globalAlpha = a; ctx.strokeStyle = '#e5484d'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); st.pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    raf = strokes.length ? requestAnimationFrame(render) : 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(render); };
  function toggleMarker(force) {
    const on = force ?? !body.classList.contains('drawing');
    body.classList.toggle('drawing', on); mBtn.setAttribute('aria-pressed', on);
    if (!on) clearInk();
  }
  mBtn.onclick = () => toggleMarker();
  ink.addEventListener('pointerdown', e => { cur_s = { pts: [[e.clientX, e.clientY]], end: 0 }; strokes.push(cur_s); ink.setPointerCapture(e.pointerId); kick(); });
  ink.addEventListener('pointermove', e => { if (cur_s) { cur_s.pts.push([e.clientX, e.clientY]); kick(); } });
  const endStroke = () => { if (cur_s) { cur_s.end = performance.now(); cur_s = null; kick(); } };
  ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);
  sizeInk();

  /* brillo que sigue al cursor, botones magnéticos y reflejo en las tarjetas */
  if (!reduce) {
    const glow = $('#glow'); let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, gRaf = 0;
    const glowLoop = () => { gx += (tx - gx) * .12; gy += (ty - gy) * .12; glow.style.transform = `translate3d(${gx}px,${gy}px,0)`;
      gRaf = Math.abs(tx - gx) + Math.abs(ty - gy) > .5 ? requestAnimationFrame(glowLoop) : 0; };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY; glow.classList.add('on'); if (!gRaf) gRaf = requestAnimationFrame(glowLoop);
      // parallax suave: las imágenes se corren unos píxeles según dónde está el mouse
      root.style.setProperty('--px', ((e.clientX / innerWidth) - .5).toFixed(3));
      root.style.setProperty('--py', ((e.clientY / innerHeight) - .5).toFixed(3));
      const card = e.target.closest && e.target.closest('.card');
      if (card) { const r = card.getBoundingClientRect(); card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    }, { passive: true });
    document.addEventListener('mouseleave', () => glow.classList.remove('on'));
    $$('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mag-x', ((e.clientX - r.left - r.width / 2) * .3).toFixed(1) + 'px');
        b.style.setProperty('--mag-y', ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mag-x', '0px'); b.style.setProperty('--mag-y', '0px'); });
    });
  }

  /* inicio */
  const start = parseInt(location.hash.slice(1), 10);
  go(start ? start - 1 : 0, true);
})();

/* =========================================================
   "Mostrar mi celular": la pantalla de un celular real (duplicada en la PC con
   AirPlay/LetsView, scrcpy, etc.) se muestra dentro del marco del slide del teléfono.
   Chrome pide elegir la ventana; el recorte se ajusta solo y se puede corregir a mano.
   ========================================================= */
(() => {
  const phone = document.getElementById('genyPhone');
  const box = document.getElementById('mirrorScreen');
  const video = document.getElementById('mirrorVideo');
  const startBtn = document.getElementById('mirrorStart');
  if (!phone || !box || !video || !startBtn) return;
  const stopBtn = document.getElementById('mirrorStop');
  const adjBtn = document.getElementById('mirrorAdj');
  const cfg = document.getElementById('mirrorCfg');
  const ranges = [...cfg.querySelectorAll('input[type=range]')];
  const statusEl = document.getElementById('genyStatus');
  const KEY = 'mirror_crop';
  let stream = null, crop = null, prevStatus = '';

  const loadCrop = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const saveCrop = () => { try { localStorage.setItem(KEY, JSON.stringify(crop)); } catch (e) {} };
  const syncRanges = () => ranges.forEach(r => { r.value = crop[r.dataset.side]; });

  // ubica el video para que el recorte (en % del cuadro capturado) llene la pantalla del marco
  function layout() {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh || !crop) return;
    const W = box.clientWidth, H = box.clientHeight;
    const cx = vw * crop.l / 100, cy = vh * crop.t / 100;
    const cw = vw * (1 - (crop.l + crop.r) / 100), ch = vh * (1 - (crop.t + crop.b) / 100);
    if (cw <= 0 || ch <= 0) return;
    const s = Math.max(W / cw, H / ch);
    video.style.width = vw * s + 'px';
    video.style.height = vh * s + 'px';
    video.style.left = (-cx * s + (W - cw * s) / 2) + 'px';
    video.style.top = (-cy * s + (H - ch * s) / 2) + 'px';
  }

  // recorte automático: saca la barra de título de la ventana y las barras negras alrededor de la pantalla
  function autoCrop() {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return { t: 0, b: 0, l: 0, r: 0 };
    const w = 240, h = Math.max(2, Math.round(vh * w / vw));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(video, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const lum = (x, y) => { const i = (y * w + x) * 4; return 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; };
    let t = 0, b = h - 1, l = 0, r = w - 1;
    // fracción de píxeles de una fila/columna (dentro del recorte actual) que cumplen una condición
    const rowFrac = (y, f) => { let n = 0; for (let x = l; x <= r; x++) if (f(lum(x, y))) n++; return n / (r - l + 1); };
    const colFrac = (x, f) => { let n = 0; for (let y = t; y <= b; y++) if (f(lum(x, y))) n++; return n / (b - t + 1); };
    // 1) barra de título: franja de arriba (hasta 10 % del alto) casi toda del mismo tono que la primera fila
    const ref = lum(Math.round(w / 2), 0), same = v => Math.abs(v - ref) < 22;
    let tb = 0; while (tb < h * 0.1 && rowFrac(tb, same) > 0.85) tb++;
    if (tb > 0 && tb < h * 0.1) t = tb;
    // 2) barras negras: se recortan mientras la línea sea casi toda negra (se repite hasta que no cambie)
    const dark = v => v < 26;
    for (let k = 0, changed = true; changed && k < 6; k++) {
      changed = false;
      while (t < b && rowFrac(t, dark) > 0.97) { t++; changed = true; }
      while (b > t && rowFrac(b, dark) > 0.97) { b--; changed = true; }
      while (l < r && colFrac(l, dark) > 0.97) { l++; changed = true; }
      while (r > l && colFrac(r, dark) > 0.97) { r--; changed = true; }
    }
    const pct = (n, tot) => Math.min(40, Math.max(0, Math.round(n / tot * 1000) / 10));
    return { t: pct(t, h), b: pct(h - 1 - b, h), l: pct(l, w), r: pct(w - 1 - r, w) };
  }

  function setUI(on) {
    phone.classList.toggle('mirror', on);
    startBtn.hidden = on; stopBtn.hidden = !on; adjBtn.hidden = !on;
    if (!on) { cfg.hidden = true; adjBtn.setAttribute('aria-expanded', 'false'); }
  }

  async function start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { statusEl.textContent = 'Este navegador no permite compartir ventanas. Usá Chrome.'; return; }
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, displaySurface: 'window', cursor: 'never' }, audio: false, selfBrowserSurface: 'exclude', surfaceSwitching: 'include' });
    } catch (e) { statusEl.textContent = 'No se eligió ninguna ventana: abrí LetsView y volvé a tocar Encender teléfono.'; return; }
    video.srcObject = stream;
    await video.play().catch(() => {});
    prevStatus = statusEl.textContent;
    setUI(true);
    statusEl.textContent = 'Teléfono encendido.';
    stream.getVideoTracks()[0].addEventListener('ended', stop);
    const saved = loadCrop();
    const go = () => { crop = saved || autoCrop(); syncRanges(); layout(); };
    if (video.videoWidth) setTimeout(go, 300); else video.addEventListener('loadedmetadata', () => setTimeout(go, 300), { once: true });
  }

  function stop() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; video.srcObject = null;
    setUI(false);
    statusEl.textContent = prevStatus || 'El teléfono está apagado.';
  }

  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);
  adjBtn.addEventListener('click', () => { cfg.hidden = !cfg.hidden; adjBtn.setAttribute('aria-expanded', String(!cfg.hidden)); });
  document.getElementById('mirrorDone').addEventListener('click', () => { cfg.hidden = true; adjBtn.setAttribute('aria-expanded', 'false'); });
  document.getElementById('mirrorAuto').addEventListener('click', () => { crop = autoCrop(); syncRanges(); layout(); saveCrop(); });
  ranges.forEach(r => r.addEventListener('input', () => { if (!crop) return; crop[r.dataset.side] = parseFloat(r.value); layout(); saveCrop(); }));
  video.addEventListener('resize', layout);
  addEventListener('resize', layout);
})();
