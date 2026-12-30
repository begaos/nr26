/* Juego del regalo de Natalia */
{
  const ATTEMPTS = 17, PASS = 0.8, SEGURA = 0.22;
  let segLeft = 0; // «¿Segura?» que quedan en este intento (2 o 3)
  const app = document.getElementById('app');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- estado guardado en el teléfono ----------
  const KEY = 'nf-regalo-2026';
  let st = { used: 0, won: false, muted: false, best: 0 };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sin almacenamiento */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* nada */ } };
  const left = () => Math.max(0, ATTEMPTS - st.used);

  // ---------- datos cifrados ----------
  let D = null;
  async function load() {
    const k = ['6e61742d726f7361', '2d32303236212a2b', '4e61746f6e69612d', '6368616d70616721'].join('');
    const key = await crypto.subtle.importKey('raw', new Uint8Array(k.match(/../g).map((h) => parseInt(h, 16))), 'AES-GCM', false, ['decrypt']);
    const b = Uint8Array.from(atob(window.__D), (c) => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12));
    D = JSON.parse(new TextDecoder().decode(plain));
  }

  // ---------- sonido (sintetizado, sin archivos) ----------
  let ac = null, master = null, musicTimer = null;
  function audio() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = st.muted ? 0 : 1; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function bell(m, t, dur = 1.1, vol = 0.09) { // caja de música
    for (const [mult, g] of [[1, 1], [3.01, 0.18], [5.4, 0.06]]) {
      const o = ac.createOscillator(), e = ac.createGain();
      o.type = 'sine'; o.frequency.value = mtof(m) * mult;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * g, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + dur / mult);
      o.connect(e); e.connect(master); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  // Jingle Bells (dominio público), estribillo
  const E = 76, G = 79, C = 72, Dn = 74, F = 77;
  const SONG = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [Dn, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5],
    [E, 1], [Dn, 1], [Dn, 1], [E, 1], [Dn, 2], [G, 2], [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [Dn, .5], [E, 4],
    [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5], [G, 1], [G, 1], [F, 1], [Dn, 1], [C, 4], [0, 4]];
  const BASS = { 0: 48, 8: 48, 16: 53, 20: 48, 24: 50, 28: 55, 32: 48, 40: 48, 48: 53, 52: 48, 56: 55, 60: 48 };
  function startMusic() {
    if (!audio() || musicTimer) return;
    const beat = 0.34; let i = 0, t = ac.currentTime + 0.1, b = 0;
    musicTimer = setInterval(() => {
      while (t < ac.currentTime + 0.5) {
        const [m, len] = SONG[i];
        if (m) bell(m, t, 1.2, 0.07);
        if (BASS[b] !== undefined) bell(BASS[b], t, 1.8, 0.05);
        t += len * beat; b += len; i++;
        if (i >= SONG.length) { i = 0; b = 0; }
      }
    }, 120);
  }
  function stopMusic() { clearInterval(musicTimer); musicTimer = null; }
  function tap() { if (audio()) bell(88, ac.currentTime, 0.4, 0.05); }
  function fanfare() {
    if (!audio()) return;
    const t = ac.currentTime + 0.05;
    [72, 76, 79, 84].forEach((m, i) => bell(m, t + i * 0.11, 1.4, 0.12));
    [84, 88, 91].forEach((m) => bell(m, t + 0.5, 2.6, 0.09));
    for (let k = 0; k < 14; k++) bell(91 + Math.floor(Math.random() * 12), t + 0.6 + k * 0.09, 0.6, 0.04);
  }
  function wahwah() {
    if (!audio()) return;
    const t0 = ac.currentTime + 0.05;
    [[67, 0.42], [66, 0.42], [65, 0.42], [64, 1.3]].reduce((t, [m, d], i) => {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), e = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = mtof(m - 12);
      f.type = 'lowpass'; f.Q.value = 6;
      f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1400, t + d * 0.3); f.frequency.linearRampToValueAtTime(450, t + d);
      if (i === 3) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = 6; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); }
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.09, t + 0.04); e.gain.setValueAtTime(0.09, t + d - 0.08); e.gain.linearRampToValueAtTime(0, t + d);
      o.connect(f); f.connect(e); e.connect(master); o.start(t); o.stop(t + d + 0.02);
      return t + d;
    }, t0);
  }
  const muteIcon = () => st.muted
    ? '<svg viewBox="0 0 24 24"><path d="M16.5 12A4.5 4.5 0 0014 8v2.18l2.45 2.45c.03-.2.05-.41.05-.63zM19 12c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0021 12c0-4.28-3-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 003.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 8v8a4.47 4.47 0 002.5-4zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';
  const muteBtn = document.createElement('button');
  muteBtn.className = 'mute'; muteBtn.setAttribute('aria-label', 'Silenciar o activar sonido');
  const paintMute = () => { muteBtn.innerHTML = muteIcon(); muteBtn.setAttribute('aria-pressed', String(st.muted)); };
  muteBtn.onclick = () => { st.muted = !st.muted; save(); paintMute(); if (audio()) master.gain.setTargetAtTime(st.muted ? 0 : 1, ac.currentTime, 0.05); };
  paintMute(); document.body.appendChild(muteBtn);

  // ---------- nieve y destellos ----------
  const snow = document.getElementById('snow'), sx = snow.getContext('2d');
  let flakes = [];
  function sizeCanvas(c) { const r = devicePixelRatio || 1; c.width = innerWidth * r; c.height = innerHeight * r; c.getContext('2d').setTransform(r, 0, 0, r, 0, 0); }
  function initSnow() {
    sizeCanvas(snow);
    flakes = Array.from({ length: Math.round(innerWidth / 7) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 1 + Math.random() * 2.6, s: 0.25 + Math.random() * 0.7,
      d: Math.random() * Math.PI * 2, gold: Math.random() < 0.22, tw: Math.random() * 6,
    }));
  }
  function drawSnow(t) {
    sx.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flakes) {
      f.y += f.s; f.x += Math.sin(t / 1500 + f.d) * 0.3;
      if (f.y > innerHeight + 5) { f.y = -5; f.x = Math.random() * innerWidth; }
      if (f.gold) {
        const a = 0.35 + 0.35 * Math.sin(t / 400 + f.tw);
        sx.fillStyle = `rgba(214,175,100,${a})`;
        sx.beginPath(); const r = f.r * 1.4;
        sx.moveTo(f.x, f.y - r * 2); sx.lineTo(f.x + r * 0.5, f.y - r * 0.5); sx.lineTo(f.x + r * 2, f.y); sx.lineTo(f.x + r * 0.5, f.y + r * 0.5);
        sx.lineTo(f.x, f.y + r * 2); sx.lineTo(f.x - r * 0.5, f.y + r * 0.5); sx.lineTo(f.x - r * 2, f.y); sx.lineTo(f.x - r * 0.5, f.y - r * 0.5); sx.fill();
      } else {
        sx.fillStyle = 'rgba(255,255,255,.9)'; sx.shadowColor = 'rgba(196,112,123,.35)'; sx.shadowBlur = 4;
        sx.beginPath(); sx.arc(f.x, f.y, f.r, 0, 7); sx.fill(); sx.shadowBlur = 0;
      }
    }
    if (!reduced) requestAnimationFrame(drawSnow);
  }
  initSnow(); requestAnimationFrame(drawSnow);
  addEventListener('resize', () => { initSnow(); sizeCanvas(conf); });

  // ---------- confeti ----------
  const conf = document.getElementById('confetti'), cx = conf.getContext('2d');
  sizeCanvas(conf);
  function confetti() {
    if (reduced) return;
    const cols = ['#d98e96', '#c4707b', '#e4c98f', '#c6a15b', '#f3d6d2', '#ffffff'];
    const ps = Array.from({ length: 170 }, (_, i) => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 60, y: innerHeight * 0.62, vx: (Math.random() - 0.5) * 13, vy: -8 - Math.random() * 11,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: cols[i % cols.length], heart: i % 9 === 0,
    }));
    const t0 = performance.now();
    (function frame(t) {
      cx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of ps) {
        p.vy += 0.22; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c;
        if (p.heart) { cx.beginPath(); cx.moveTo(0, 3); cx.bezierCurveTo(-8, -3, -4, -10, 0, -5); cx.bezierCurveTo(4, -10, 8, -3, 0, 3); cx.fill(); }
        else cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.a * 2)));
        cx.restore();
      }
      if (t - t0 < 5500) requestAnimationFrame(frame); else cx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  // ---------- caja de regalo (SVG) ----------
  let gN = 0;
  function gift(cls = '') {
    const id = 'g' + (++gN);
    return `<svg class="gift ${cls}" viewBox="0 0 200 210" aria-hidden="true"><defs>
      <linearGradient id="${id}b" x1="0" x2="1"><stop offset="0" stop-color="#e9b3b9"/><stop offset=".5" stop-color="#df9ea6"/><stop offset="1" stop-color="#c97f89"/></linearGradient>
      <linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#f0c2c7"/><stop offset=".5" stop-color="#e6aab1"/><stop offset="1" stop-color="#d28d96"/></linearGradient>
      <linearGradient id="${id}r" x1="0" x2="1"><stop offset="0" stop-color="#e9cf95"/><stop offset=".5" stop-color="#d2ad66"/><stop offset="1" stop-color="#b98f47"/></linearGradient></defs>
      <ellipse cx="100" cy="204" rx="78" ry="6" fill="#6e3446" opacity=".12"/>
      <rect x="28" y="96" width="144" height="106" rx="8" fill="url(#${id}b)"/>
      <rect x="88" y="96" width="24" height="106" fill="url(#${id}r)"/>
      <rect x="28" y="96" width="144" height="10" fill="#000" opacity=".08"/>
      <g class="lid">
        <path d="M100,62 C80,30 52,34 58,52 C62,64 84,66 100,64Z" fill="url(#${id}r)"/>
        <path d="M100,62 C120,30 148,34 142,52 C138,64 116,66 100,64Z" fill="url(#${id}r)"/>
        <path d="M100,64 C88,72 80,86 76,94 L86,96 C90,86 96,76 100,68Z M100,64 C112,72 120,86 124,94 L114,96 C110,86 104,76 100,68Z" fill="#b98f47"/>
        <rect x="20" y="66" width="160" height="34" rx="7" fill="url(#${id}l)"/>
        <rect x="88" y="66" width="24" height="34" fill="url(#${id}r)"/>
        <circle cx="100" cy="64" r="9" fill="#d2ad66"/><circle cx="97" cy="61" r="3" fill="#fff" opacity=".5"/>
      </g></svg>`;
  }

  // ---------- pantallas ----------
  function show(html, cls = '') { app.innerHTML = `<div class="screen ${cls}">${html}</div>`; app.scrollTop = 0; }

  function home() {
    if (st.won) return won(false);
    if (left() <= 0) return locked();
    show(`${gift('wobble')}
      <h1 class="script hello">Natalia</h1>
      <p class="sub">Tu regalo de Navidad te espera</p>
      <div class="card"><ul class="rules">
        <li><i>1</i><span>Tu regalo está escondido detrás de <b>10 grupos de preguntas</b>.</span></li>
        <li><i>2</i><span>Responde <b>Sí o No</b>, o elige una de dos opciones.</span></li>
        <li><i>3</i><span>Si aciertas <b>el 80 %</b> o más, podrás abrir tu regalo.</span></li>
        <li><i>4</i><span>Tienes <b>${ATTEMPTS} intentos</b>. Cada uno empieza desde cero y todo cambia de orden.</span></li>
        <li><i>5</i><span>Ojo: a veces te voy a preguntar <b>«¿Segura?»</b></span></li>
      </ul></div>
      <span class="pill">${left() === 1 ? 'Te queda 1 intento' : `Intentos disponibles: ${left()}`}</span>
      <button class="gold" id="go">Empezar</button>`, 'home');
    document.getElementById('go').onclick = () => { audio(); tap(); startMusic(); play(); };
  }

  // muestra una pregunta y espera la respuesta
  function screenQ(gi, text, opts, segura) {
    return new Promise((resolve) => {
      const dots = Array.from({ length: 10 }, (_, i) => `<span class="${i < gi ? 'done' : i === gi ? 'now' : ''}"></span>`).join('');
      const long = opts.some((o) => o.length > 6);
      show(`${gift('wobble mini')}<div class="dots" aria-label="Grupo ${gi + 1} de 10">${dots}</div>
        <p class="qnum">${segura ? '' : `Grupo ${gi + 1} de 10`}</p>
        <div class="card${segura ? ' segura' : ''}" style="${segura ? '' : ''}"><div class="${segura ? 'segura' : ''}"><p class="q swap" role="heading" aria-level="2">${esc(text)}</p>
        <div class="opts">${opts.map((o, i) => `<button class="opt${long ? ' long' : ''}" data-i="${i}">${esc(o)}</button>`).join('')}</div></div></div>`);
      let done = false;
      app.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
        if (done) return; done = true; tap(); b.classList.add('hit');
        setTimeout(() => resolve(opts[+b.dataset.i]), 260);
      });
    });
  }
  // pregunta con posible «¿Segura?» (1 de cada 4); si dice No, vuelve a la pregunta
  async function ask(gi, q, yesNo) {
    const opts = yesNo ? ['Sí', 'No'] : shuffle(q.o.slice());
    let offered = false;
    for (;;) {
      const a = await screenQ(gi, q.t, opts, false);
      if (!offered && segLeft > 0 && Math.random() < SEGURA) {
        segLeft--;
        offered = true;
        const s = await screenQ(gi, '¿Segura?', ['Sí', 'No'], true);
        if (s === 'No') continue;
      }
      return a;
    }
  }
  const isYN = (q) => q.o[0] === 'Sí' && q.o[1] === 'No';

  async function runGroup(g, gi) {
    if (g.k === 'one') return (await ask(gi, g.q, isYN(g.q))) === g.q.c;
    if (g.k === 'chain') {
      for (const q of g.q) if ((await ask(gi, q, isYN(q))) !== q.c) return false;
      return true;
    }
    // varias preguntas, una sola verdadera; orden al azar
    for (const q of shuffle(g.q.slice())) {
      const a = await ask(gi, { t: q.t, o: ['Sí', 'No'] }, true);
      if (a === 'Sí') return q.v;
    }
    await ask(gi, { t: g.trap, o: ['Sí', 'No'] }, true); // trampa: responda lo que responda, falla
    return false;
  }

  async function play() {
    const groups = shuffle(D.groups.slice());
    segLeft = Math.random() < 0.5 ? 2 : 3;
    let ok = 0;
    for (let i = 0; i < groups.length; i++) if (await runGroup(groups[i], i)) ok++;
    const pct = ok / groups.length;
    st.used++; st.best = Math.max(st.best, pct);
    if (pct >= PASS) st.won = true;
    save();
    stopMusic();
    show(`${gift('shake')}<p class="msg">Contando tus respuestas…</p>`);
    await sleep(reduced ? 300 : 2300);
    if (pct >= PASS) won(true, pct); else lost(pct);
  }

  function lost(pct) {
    wahwah();
    const n = left();
    if (n <= 0) return locked(pct);
    // bolsa barajada: no se repite ningún mensaje hasta haber salido todos,
    // y el primero de cada vuelta nunca es igual al último mostrado
    if (!Array.isArray(st.bag) || !st.bag.length) {
      let bag;
      do { bag = shuffle([...D.lose.keys()]); } while (D.lose.length > 1 && bag[0] === st.lastMsg);
      st.bag = bag;
    }
    const mi = st.bag.shift(); st.lastMsg = mi; save();
    const m = D.lose[mi];
    show(`<p class="pct">${Math.round(pct * 100)}<small>%</small></p>
      <p class="left">Necesitas 80 % para abrirlo</p>
      <div class="card"><p class="msg">${esc(m)}</p></div>
      ${n <= 5 ? `<div class="warn">${esc(D.few)}</div>` : ''}
      <span class="pill">Te ${n === 1 ? 'queda 1 intento' : `quedan ${n} intentos`}</span>
      <button class="gold" id="again">Intentar otra vez</button>`);
    document.getElementById('again').onclick = () => { tap(); startMusic(); play(); };
  }

  // código de Bernardo: sólo se guarda su huella (SHA-256), no el código
  const BERNARDO = 'e6ba005eb3e1de359f30aa747b560e178b9d650ad973cacf69eb60bcabff3d91', BONUS = 9;
  const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  async function checkCode(x) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nf-bernardo|' + norm(x)));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('') === BERNARDO;
  }
  function locked(pct) {
    show(`${gift()}
      ${pct !== undefined ? `<p class="pct">${Math.round(pct * 100)}<small>%</small></p>` : ''}
      <div class="card"><p class="msg lock">${esc(D.locked)}</p></div>
      <button class="link" id="havecode">Tengo un código de Bernardo</button>
      <form class="card code" id="codeform" hidden>
        <label for="code">Código de Bernardo</label>
        <input id="code" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
        <p class="err" id="err" aria-live="polite"></p>
        <button class="gold" type="submit">Usar código</button>
      </form>`);
    const form = document.getElementById('codeform'), inp = document.getElementById('code'), err = document.getElementById('err');
    document.getElementById('havecode').onclick = (e) => { e.target.hidden = true; form.hidden = false; inp.focus(); };
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!inp.value.trim()) return;
      if (await checkCode(inp.value)) {
        st.used = ATTEMPTS - BONUS; save(); fanfare();
        show(`${gift('wobble')}<p class="script" style="font-size:52px">¡Bernardo cedió!</p>
          <div class="card"><p class="msg">Tienes ${BONUS} intentos más. Esta vez sí, ¿verdad?</p></div>
          <button class="gold" id="cont">Continuar</button>`);
        document.getElementById('cont').onclick = () => { tap(); home(); };
      } else {
        wahwah(); err.textContent = 'Ese no es el código de Bernardo.';
        form.classList.remove('no'); void form.offsetWidth; form.classList.add('no'); inp.select();
      }
    };
  }

  function won(animate, pct) {
    show(`<div class="stage${animate ? '' : ' open reveal'}" id="stage">
        <div class="burst"></div>${gift()}
        <div class="polaroid"><img src="${D.photo}" alt="Natalia y Sergio"><p>Navidad 2026</p></div></div>
      <p class="final" id="final" aria-live="polite">${animate ? '' : esc(D.win)}</p>
      ${pct !== undefined ? `<span class="pill">${Math.round(pct * 100)} % · ¡Lo lograste!</span>` : ''}
      ${animate ? '' : '<button class="link" id="replay">Abrir el regalo otra vez</button>'}`);
    if (!animate) { document.getElementById('replay').onclick = () => { audio(); won(true); }; return; }
    const stage = document.getElementById('stage'), g = stage.querySelector('.gift');
    g.classList.add('shake');
    setTimeout(() => { g.classList.remove('shake'); stage.classList.add('open'); fanfare(); confetti(); }, reduced ? 50 : 900);
    setTimeout(() => stage.classList.add('reveal'), reduced ? 100 : 1500);
    setTimeout(async () => {
      const el = document.getElementById('final'); const txt = D.win;
      for (let i = 1; i <= txt.length; i++) {
        el.innerHTML = esc(txt.slice(0, i)) + '<span class="c"></span>';
        await sleep(reduced ? 0 : 38);
      }
      el.textContent = txt;
    }, reduced ? 200 : 2900);
  }

  load().then(home).catch(() => show('<div class="card"><p class="msg">No se pudo cargar tu regalo. Revisa tu conexión e intenta otra vez.</p></div>'));
}
