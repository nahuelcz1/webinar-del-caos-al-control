(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  root.classList.add('js');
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
    if (e.target.closest('input,textarea')) return;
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
