/* Kapka: dvě koule na vodorovné ose y, které nahoře i dole spojuje oblouk o poloměru arc, jenž se obou dotýká zvenku. */
const ball = (x, r, y = 0) => `M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0a${r} ${r} 0 0 1 ${-2 * r} 0z`;
const drop = (x1, r1, x2, r2, arc, y = 0) => {
  const d = x2 - x1, D1 = arc + r1, D2 = arc + r2, cx = (D1 * D1 - D2 * D2 + d * d) / (2 * d || 1), cy = Math.sqrt(Math.max(0, D1 * D1 - cx * cx));
  let p = ball(x1, r1, y) + ball(x2, r2, y);
  if (d > Math.abs(r1 - r2) + .01 && cy > arc) { // dál od sebe už se koule nespojí
    const ax = x1 + cx * r1 / D1, ay = cy * r1 / D1, bx = x2 + (cx - d) * r2 / D2, by = cy * r2 / D2;
    p += `M${ax} ${y - ay}A${arc} ${arc} 0 0 0 ${bx} ${y - by}L${bx} ${y + by}A${arc} ${arc} 0 0 0 ${ax} ${y + ay}z`;
  }
  return p;
};

/* Časová osa: kapka při posunu stéká od kroku ke kroku a každý krok vyplní, když k němu doteče */
(() => {
  const ol = document.querySelector('.way ol');
  if (!ol || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = [...ol.children], R = 15, TIP = 6;
  ol.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><path transform="rotate(90)"/></svg>');
  const path = ol.querySelector('path'), clamp = x => Math.max(0, Math.min(1, x));
  let nodes = [], tip = -20, on = false;
  const measure = () => { nodes = items.filter(li => li.offsetHeight > 20).map(li => ({ li, y: li.offsetTop + R })); wake(); };
  const goal = () => {
    const last = nodes.at(-1).y, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    return end ? last : Math.max(-20, Math.min(last, innerHeight * .66 - ol.getBoundingClientRect().top));
  };
  const draw = () => {
    let p = '', near = null;
    for (const n of nodes) {
      n.li.classList.toggle('on', tip >= n.y - 3);
      const r = R * clamp((tip - n.y + R) / R) + 2.5 * Math.exp(-(((tip - n.y - 6) / 18) ** 2)) * (tip > n.y - R ? 1 : 0);
      if (r > .5) { p += ball(n.y, r); if (n.y <= tip) near = { y: n.y, r }; }
    }
    const r = TIP * clamp((tip + 20) / 20), first = nodes[0].y;
    if (tip > first) p += `M${first} -1H${tip}V1H${first}z`;
    p += near ? drop(near.y, near.r, tip, r, 16) : ball(tip, r);
    path.setAttribute('d', p);
  };
  const loop = () => {
    if (!nodes.length) { on = false; return; }
    const to = goal(), d = to - tip; tip = Math.abs(d) < .4 ? to : tip + d * .11; draw();
    if (tip !== to) requestAnimationFrame(loop); else on = false;
  };
  const wake = () => { if (!on) { on = true; requestAnimationFrame(loop); } };
  ol.classList.add('live'); new ResizeObserver(measure).observe(ol); measure();
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', measure);
})();

/* Fotky a Ceník v menu rozbalí výběr kategorií, otevřený je vždycky nejvýš jeden */
(() => {
  const nav = document.querySelector('.tabs'), btns = [...nav?.querySelectorAll('[data-menu]') ?? []], sub = b => document.getElementById(b.dataset.menu);
  if (!btns.length) return;
  let cur = null;
  const set = b => {
    cur = b; document.documentElement.classList.toggle('menu', !!b);
    for (const x of btns) { sub(x).classList.toggle('open', x === b); x.setAttribute('aria-expanded', x === b); }
  };
  for (const b of btns) {
    b.setAttribute('role', 'button'); b.setAttribute('aria-controls', b.dataset.menu);
    b.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); set(cur === b ? null : b); });
    b.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); set(cur === b ? null : b); } });
  }
  set(null);
  document.addEventListener('click', e => { if (cur && (!nav.contains(e.target) || e.target.closest('.sub a')?.pathname === '/tomoszek-nahled/cenik' && location.pathname === '/tomoszek-nahled/cenik')) set(null); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur) { const b = cur; set(null); b.focus(); } });
  for (const t of ['touchmove', 'wheel']) document.addEventListener(t, e => { if (cur && !nav.contains(e.target)) set(null); }, { passive: true });
  addEventListener('pageshow', e => e.persisted && set(null));
})();

/* Úvodní animace. Příslib se splní ve chvíli, kdy začne odcházet, a teprve pak se rozhýbe feed. Vrací, jestli člověk viděl šipky. */
const uvod = new Promise(done => {
  const root = document.documentElement, box = document.querySelector('.intro'), logo = document.querySelector('.logo');
  logo?.addEventListener('click', e => { // logo vrací na začátek i s úvodem
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    try { sessionStorage.removeItem('uvod'); sessionStorage.removeItem('feed:/tomoszek-nahled/'); } catch {}
  });
  if (!box || !root.classList.contains('uvod')) { root.classList.remove('uvod'); box?.remove(); return done(); }
  try { sessionStorage.setItem('uvod', 1); sessionStorage.removeItem('feed:/tomoszek-nahled/'); } catch {}
  const img = box.querySelector('img'), svg = box.querySelector('svg'), skip = ['pointerdown', 'wheel', 'keydown'];
  const feed = document.getElementById('feed'), strip = feed.querySelector('.strip'), ms = 850;
  const ways = [feed.children.length > 1 && 'dolu', strip.children.length > 1 && 'vpravo'].filter(Boolean), guide = matchMedia('(max-width: 899px)').matches && ways.length;
  let timer, step = 0;
  const fly = () => { // logo letí z prostředku na své místo v rohu
    const a = svg.getBoundingClientRect(), b = [...logo.children].map(i => i.getBoundingClientRect()).find(r => r.width);
    svg.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }], { duration: ms, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'forwards' });
  };
  const leave = wait => { // tma odejde a místo loga z úvodu zůstane logo stránky
    step = 2; root.classList.add('konec'); done(guide);
    svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, delay: wait, fill: 'forwards' });
    setTimeout(() => root.classList.remove('uvod', 'foto', 'konec', 'sipky'), ms + 260);
    setTimeout(() => logo.style.opacity = 1, wait); setTimeout(() => { logo.style.opacity = ''; box.remove(); }, ms + 600);
  };
  // na telefonu po úvodu zůstane fotka ztmavená se šipkami, dokud se člověk poprvé neposune nebo neklepne
  const show = () => {
    const el = box.appendChild(document.createElement('div')); el.className = 'vodi';
    el.innerHTML = ways.map(w => `<span class="${w}"><svg viewBox="0 0 14 72"><path pathLength="1" d="M7 1v69"/><path d="M1.5 64.5 7 70l5.5-5.5"/></svg></span>`).join('');
    root.classList.add('sipky');
    setTimeout(() => { // od téhle chvíle jde prst skrz tmu přímo na fotky
      root.classList.add('volno');
      const off = new AbortController(), opt = { capture: true, passive: true, signal: off.signal }, go = () => { if (step === 2) return; off.abort(); root.classList.remove('volno'); leave(0); };
      const y = feed.scrollTop, x = strip.scrollLeft;
      feed.addEventListener('scroll', () => { if (Math.abs(feed.scrollTop - y) > 6 || Math.abs(strip.scrollLeft - x) > 6) go(); }, opt);
      addEventListener('keydown', go, opt);
      addEventListener('click', e => {
        const hit = [...el.children].find(s => { const r = s.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
        if (hit) { e.preventDefault(); e.stopPropagation(); hit.className === 'dolu' ? feed.scrollTo({ top: feed.clientHeight, behavior: 'smooth' }) : strip.scrollTo({ left: strip.clientWidth, behavior: 'smooth' }); }
        go();
      }, { capture: true, signal: off.signal });
    }, 700);
  };
  const end = () => {
    if (step) return; step = 1; clearTimeout(timer); skip.forEach(t => removeEventListener(t, end));
    fly(); guide ? show() : leave(ms);
  };
  const start = () => { if (step || root.classList.contains('foto')) return; root.classList.add('foto'); timer = setTimeout(end, 3700); };
  skip.forEach(t => addEventListener(t, end, { passive: true })); // klepnutí, posun nebo klávesa úvod přeskočí
  img.decode().then(start, start); setTimeout(start, 2500);
});

(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = calm ? 'auto' : 'smooth';
  if (location.hash) { const d = document.querySelector('details' + CSS.escape(location.hash).replace(/^\\#/, '#')); if (d) d.open = true; }

  const feed = document.getElementById('feed');
  if (!feed) return;
  const offer = feed.matches('.offer'), pricing = offer && location.pathname === '/tomoszek-nahled/cenik'; // ceník a O mně mají stejné ovládání, místo galerií témata a místo fotek texty
  const posts = [...feed.querySelectorAll('.post')];
  let cur = -1;
  // na počítači jdou napřed fotky na šířku, na telefonu platí pořadí z administrace
  const desk = matchMedia('(min-width: 900px)'), given = posts.map(p => [...p.querySelectorAll('.slide')]);
  const sorted = p => {
    const wide = s => s.matches('.land'), list = desk.matches ? [...given[p].filter(wide), ...given[p].filter(s => !wide(s))] : given[p];
    if (list.some((s, i) => s !== s.parentNode.children[i])) list[0].parentNode.append(...list);
    if (!offer) list.forEach((s, i) => { const img = s.querySelector('img'); img.alt = img.alt.replace(/fotka \d+ z/, `fotka ${i + 1} z`); });
    return list;
  };
  const state = posts.map((p, n) => ({ strip: p.querySelector('.strip'), slides: sorted(n), track: p.querySelector('.dots div'), i: 0 }));
  const warm = (p, i) => state[p]?.slides[i]?.querySelector('img')?.setAttribute('loading', 'eager'); // další fotka je připravená dřív, než ji prst přitáhne

  // Aktivní kulička se nafoukne, natáhne k sousední a přelije se do ní. f je poloha posunu, třeba 1,5 = půl cesty mezi 2. a 3. fotkou.
  // Obě kuličky spojuje nahoře i dole oblouk kružnice, která se obou dotýká zvenku, takže přechod je všude hladký.
  const STEP = 14, SIZE = 6, SHOWN = 7, ARC = 6;
  const lead = t => { t = Math.min(1, t / .65); return t * t * (3 - 2 * t); }, size = t => SIZE / 2 + 2.3 * Math.sin(Math.PI * t ** .6);
  const dots = (s, f) => {
    if (!s.track) return;
    if (calm) f = Math.round(f);
    const n = s.slides.length; f = Math.max(0, Math.min(n - 1, f));
    const a = Math.floor(f), t = f - a, x = a * STEP + SIZE / 2;
    s.track.lastElementChild.firstElementChild.setAttribute('d', t ? drop(x + STEP * (1 - lead(1 - t)), size(t), x + STEP * lead(t), size(1 - t), ARC, 3) : ball(x, SIZE / 2, 3));
    // u delších galerií se řada posouvá a krajní kuličky se zmenší, když za nimi jsou další
    const rest = Math.max(0, n - SHOWN), off = Math.max(0, Math.min(rest, f - (SHOWN - 1) / 2));
    s.track.style.transform = `translateX(${-off * STEP}px)`;
    for (let j = 0; j < n; j++) {
      const l = 1 - Math.min(1, off) * Math.max(0, 1 - (j - off)), r = 1 - Math.min(1, rest - off) * Math.max(0, 1 - (off + SHOWN - 1 - j));
      s.track.children[j].style.transform = `scale(${Math.max(0, .45 + .55 * Math.min(l, r))})`;
    }
  };
  const setPhoto = (p, i) => {
    const s = state[p]; s.i = i;
    posts[p].querySelectorAll('[data-go]').forEach(b => { const g = b.dataset.go; b.disabled = g === 'prev' ? !i : g === 'next' ? i === s.slides.length - 1 : g === 'up' ? !p : p === posts.length - 1; });
    const to = offer && posts[p].querySelector('.next span'), name = s.slides[i + 1]?.dataset.name; // šipka říká, co je další
    if (to && name) to.textContent = !i && 'intro' in posts[p].dataset ? to.dataset.first ??= to.textContent : name;
    warm(p, i + 1); warm(p, i + 2);
  };
  const write = document.querySelector('.row a[href="/tomoszek-nahled/kontakt"]');
  const picks = pricing ? [...document.querySelectorAll('.sub-price a')] : []; // výběr v menu vede na tutéž stránku, stačí posunout
  picks.forEach((c, i) => c.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); aimP = aimI = null; feed.scrollTo({ top: i * feed.clientHeight, behavior: smooth }); }));
  const setPost = p => {
    if (p === cur) return;
    cur = p; warm(p, state[p].i); setPhoto(p, state[p].i); warm(p + 1, state[p + 1]?.i); warm(p + 2, 0);
    if (pricing) { picks.forEach((c, i) => i === p ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')); if (write) write.href = '/tomoszek-nahled/kontakt?foceni=' + posts[p].id; } // Napsat předvyplní druh focení
    try { sessionStorage.setItem('feed:' + location.pathname, p); } catch {}
  };
  // výběr kategorie začíná vždycky od první galerie
  document.addEventListener('click', e => { const l = e.target.closest('.sub a, .tag a'); if (l) try { sessionStorage.removeItem('feed:' + l.pathname); } catch {} });
  const index = (pos, size, n) => Math.min(n - 1, Math.max(0, Math.round(pos / size)));
  feed.addEventListener('scroll', () => { setPost(index(feed.scrollTop, feed.clientHeight, posts.length)); }, { passive: true });
  state.forEach((s, p) => s.strip.addEventListener('scroll', () => { if ('intro' in posts[p].dataset) posts[p].style.setProperty('--f', Math.min(1, s.strip.scrollLeft / s.strip.clientWidth).toFixed(3)); dots(s, s.strip.scrollLeft / s.strip.clientWidth); const i = index(s.strip.scrollLeft, s.strip.clientWidth, s.slides.length); if (i !== s.i) setPhoto(p, i); }, { passive: true }));

  // rychlé stisky se sčítají, i když předchozí posun ještě běží
  let aimP = null, aimI = null, idle;
  state.forEach(s => dots(s, 0));
  const go = d => {
    clearTimeout(idle); idle = setTimeout(() => aimP = aimI = null, 700);
    const clamp = (x, n) => Math.max(0, Math.min(n - 1, x));
    if (d === 'prev' || d === 'next') {
      const s = state[cur]; aimI = clamp((aimI ?? s.i) + (d === 'next' ? 1 : -1), s.slides.length);
      s.strip.scrollTo({ left: aimI * s.strip.clientWidth, behavior: smooth });
    } else {
      aimP = clamp((aimP ?? cur) + (d === 'down' ? 1 : -1), posts.length); aimI = null;
      feed.scrollTo({ top: aimP * feed.clientHeight, behavior: smooth });
    }
  };
  addEventListener('keydown', e => {
    const d = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
    if (d && !e.metaKey && !e.altKey && !e.ctrlKey) { e.preventDefault(); go(d); }
  });
  feed.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });
  // přiblížení začne, jakmile se fotka objeví, a vrátí se, až když zmizí, takže při posunu nic neposkočí
  const look = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.intersectionRatio > .005)), { threshold: [0, .01] });
  uvod.then(() => feed.querySelectorAll('.ph').forEach(p => look.observe(p)));
  // po otočení telefonu zůstaň na stejné fotce
  addEventListener('resize', () => { const c = cur; feed.scrollTo({ top: c * feed.clientHeight, behavior: 'instant' }); state.forEach(s => s.strip.scrollTo({ left: s.i * s.strip.clientWidth, behavior: 'instant' })); });

  // když okno přejde mezi telefonem a počítačem, zůstane na očích stejná fotka
  desk.addEventListener('change', () => state.forEach((s, p) => {
    const seen = s.slides[s.i]; s.slides = sorted(p); s.i = s.slides.indexOf(seen); if (p === cur) setPhoto(p, s.i);
    s.strip.scrollTo({ left: s.i * s.strip.clientWidth, behavior: 'instant' }); dots(s, s.i);
  }));

  let saved = 0; try { saved = +sessionStorage.getItem('feed:' + location.pathname) || 0; } catch {}
  if (offer) { // z menu začíná stránka od začátku, na stejné místo vrací jen tlačítko zpět, obnovení nebo odkaz na kategorii
    const at = posts.findIndex(p => '#' + p.id === location.hash);
    if (at >= 0) saved = at; else if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') saved = 0;
  }
  if (saved > 0 && saved < posts.length) feed.scrollTo({ top: saved * feed.clientHeight, behavior: 'instant' });
  setPost(Math.min(saved, posts.length - 1));

  // při první návštěvě fotka jednou uhne a ukáže, že vedle je další
  const hint = offer ? 'swipe-cenik' : 'swipe'; let seen = true; try { seen = localStorage.getItem(hint); localStorage.setItem(hint, 1); } catch {}
  if (!seen && !calm && matchMedia('(max-width: 899px)').matches && state[cur].slides.length > 1) uvod.then(guided => guided || setTimeout(() => state[cur].i === 0 && state[cur].slides.slice(0, 2).forEach(s =>
    s.animate([{ transform: 'none' }, { transform: 'translateX(-22%)', offset: .4 }, { transform: 'translateX(-22%)', offset: .55 }, { transform: 'none' }], { duration: 1300, easing: 'cubic-bezier(.4,0,.2,1)' })), 1500));
})();

/* Na telefonu se dole u názvu pohupuje tenká šipka a naznačuje posun dolů. Zmizí po prvním posunutí a do konce návštěvy se na té stránce nevrátí. */
(() => {
  const feed = document.getElementById('feed'), key = 'dolu:' + (feed?.matches('.offer') ? location.pathname : 'feed');
  let done = !feed || feed.children.length < 2 || !matchMedia('(max-width: 899px)').matches;
  try { done ||= !!sessionStorage.getItem(key); } catch {}
  if (done) return;
  const el = document.createElement('i'), dots = feed.querySelector('.cap .dots');
  el.className = 'flow'; el.ariaHidden = 'true'; el.innerHTML = '<svg viewBox="0 0 14 44"><path d="M7 1v41M1.5 36.5 7 42l5.5-5.5"/></svg>';
  const end = () => {
    if (done || feed.scrollTop < feed.clientHeight * .25) return;
    done = true; feed.removeEventListener('scroll', end); try { sessionStorage.setItem(key, 1); } catch {}
    el.classList.remove('on'); setTimeout(() => el.remove(), 600);
  };
  feed.addEventListener('scroll', end, { passive: true }); end();
  uvod.then(() => setTimeout(() => { if (done) return; dots ? dots.after(el) : feed.querySelector('.cap').append(el); el.offsetWidth; el.classList.add('on'); }, 1400));
})();

/* Logo leží přímo na fotce: na světlém místě je tmavé, na tmavém bílé.
   Z každé fotky se jednou udělá mřížka jasu 32 × 32 a při posunu se z ní jen čte. */
(() => {
  const feed = document.getElementById('feed'), logo = document.querySelector('.logo');
  if (!feed) return;
  if (feed.matches('.offer')) { logo.dataset.on = 'dark'; return; } // ceník a O mně mají nahoře tmavý přechod
  const N = 32, cv = document.createElement('canvas'), pen = cv.getContext('2d', { willReadFrequently: true }), maps = new WeakMap();
  cv.width = cv.height = N;
  const map = img => {
    if (!maps.has(img)) {
      pen.drawImage(img, 0, 0, N, N); const d = pen.getImageData(0, 0, N, N).data;
      maps.set(img, Float32Array.from({ length: N * N }, (_, i) => (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255));
    }
    return maps.get(img);
  };
  const slides = [...feed.querySelectorAll('.slide')].map(s => { const img = s.querySelector('img'), [x, y] = img.style.objectPosition.split(' ').map(v => parseFloat(v) / 100); return { s, img, x, y }; });
  let queued = false;
  const read = () => {
    queued = false;
    const L = logo.getBoundingClientRect(), near = slides.map(o => ({ ...o, r: o.s.getBoundingClientRect() })).filter(({ r }) => r.left < L.right && r.right > L.left && r.top < L.bottom && r.bottom > L.top);
    let sum = 0, n = 0;
    for (const { img, r, x, y } of near) {
      if (!img.complete || !img.naturalWidth) continue;
      const m = map(img), q = img.getBoundingClientRect(), k = Math.max(q.width / img.naturalWidth, q.height / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
        const px = L.left + L.width * (i + .5) / 12, py = L.top + L.height * (j + .5) / 4;
        if (px < r.left || px >= r.right || py < r.top || py >= r.bottom) continue;
        const u = (px - q.left - (q.width - w) * x) / w, v = (py - q.top - (q.height - h) * y) / h;
        sum += m[Math.min(N - 1, v * N | 0) * N + Math.min(N - 1, u * N | 0)]; n++;
      }
    }
    if (!n) { logo.dataset.on = 'dark'; return; } // fotka se ještě načítá, pod logem je černá
    const lum = sum / n, was = logo.dataset.on;
    logo.dataset.on = lum > (was === 'light' ? .54 : was === 'dark' ? .6 : .57) ? 'light' : 'dark'; // rezerva, aby na hraně neblikalo
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(read); } };
  feed.addEventListener('scroll', ask, { passive: true, capture: true }); feed.addEventListener('load', ask, true); feed.addEventListener('animationend', ask);
  addEventListener('resize', ask); addEventListener('pageshow', ask); ask();
})();

/* Sklo menu, na telefonu dole, na počítači nahoře uprostřed. Safari neumí lámat pozadí přes CSS, proto si výřez stránky pod menu
   (fotku, nebo na ostatních stránkách text a obrázky) překreslíme a ohneme ho v malém shaderu: uprostřed skoro čirý, na hraně se obraz láme.
   Bez WebGL 2 zůstane obyčejné rozostření z CSS. */
(() => {
  const feed = document.getElementById('feed'), root = document.documentElement, phone = matchMedia('(max-width: 899px)');
  if (!document.querySelector('.tabs')) return;
  const out = document.createElement('canvas'), gl = out.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `#version 300 es
    void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    uniform sampler2D scene; uniform vec2 size; uniform float dpr, radius, soft, dim; out vec4 color;
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    vec3 at(vec2 p, float lod){ return textureLod(scene, clamp(p / size, .002, .998), lod).rgb; }
    void main(){
      vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), b = size * .5, c = p - b, e = vec2(1, 0);
      float d = box(c, b, radius);
      vec2 n = vec2(box(c + e.xy, b, radius) - box(c - e.xy, b, radius), box(c + e.yx, b, radius) - box(c - e.yx, b, radius));
      n /= max(length(n), .001);
      // hrana má profil čtvrtky superelipsy, paprsek se na ní láme podle Snellova zákona (index 1,5)
      float bezel = min(22. * dpr, radius * .9), x = clamp(-d / bezel, .004, 1.), q = 1. - x, q4 = q * q * q * q;
      float height = pow(1. - q4, .25), slope = q * q * q * pow(1. - q4, -.75);
      float a = atan(slope), bend = (height * bezel + 30. * dpr) * tan(a - asin(sin(a) / 1.5));
      float flatness = smoothstep(.1, .75, x), blur = mix(.5, soft, flatness) * dpr, lod = max(max(0., log2(blur * .55)), (1. - flatness) * 1.8 + log2(dpr) * .6); // stlačený obraz na hraně by jinak zrnil
      vec3 s = vec3(0);
      for (int i = 0; i < 16; i++) {
        float t = float(i) * 2.39996, r = sqrt((float(i) + .5) / 16.) * blur; vec2 o = p + vec2(cos(t), sin(t)) * r;
        s += vec3(at(o - n * bend * .96, lod).r, at(o - n * bend, lod).g, at(o - n * bend * 1.04, lod).b);
      }
      s /= 16.;
      float l = dot(s, vec3(.2126, .7152, .0722));
      s = max(vec3(0), mix(vec3(l), s, 1.3));
      s = s / (1. + dim * l) * 1.12 + .05;       // světlá místa ztlumí, tmavá nechá
      // světlo zleva shora, slabší odraz vpravo dole
      float side = p.x / size.x, k = dot(n, normalize(vec2(-.5, -.86)));
      float lit = pow(max(k, 0.), 1.4) * mix(.75, .22, side) + pow(max(-k, 0.), 2.) * mix(.12, .5, side) + .07;
      s += lit * smoothstep(-1.5 * dpr, -.4 * dpr, d) + lit * .22 * pow(q, 3.);
      float alpha = clamp(.5 - d, 0., 1.);
      color = vec4(clamp(s, 0., 1.) * alpha, alpha);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray()); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = Object.fromEntries(['size', 'dpr', 'radius', 'soft', 'dim'].map(k => [k, gl.getUniformLocation(prog, k)]));

  const posts = [...(feed?.querySelectorAll('.post') ?? [])].map(el => ({ el, slides: [...el.querySelectorAll('.slide, .bg')].filter(s => s.querySelector('img')).map(s => {
    const img = s.querySelector('img'), [x, y] = img.style.objectPosition.split(' ').map(v => parseFloat(v) / 100); return { s, img, x, y }; }) }));
  const panes = [...document.querySelectorAll('.tabs')].map(el => {
    const lens = document.createElement('canvas'), scene = document.createElement('canvas'); lens.className = 'lens'; el.prepend(lens);
    return { el, lens, scene, ctx: lens.getContext('2d'), pen: scene.getContext('2d', { alpha: false }) };
  });
  const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  let shade = 0;

  // Textová stránka: soupis slov, obrázků, ploch a linek s polohou v dokumentu. Dělá se jednou, při posunu se z něj jen kreslí.
  let page = null;
  const list = () => {
    const items = [], X = scrollX, Y = scrollY, range = document.createRange(), c = panes[0].pen;
    const box = q => ({ left: q.left + X, top: q.top + Y, width: q.width, height: q.height });
    const walk = el => {
      if (el.matches('.sr, .hp, script, svg') || !el.getClientRects().length) return;
      const st = getComputedStyle(el), b = box(el.getBoundingClientRect()), radius = Math.min(parseFloat(st.borderTopLeftRadius) * (st.borderTopLeftRadius.endsWith('%') ? b.width / 100 : 1) || 0, b.width / 2, b.height / 2);
      if (el.tagName === 'IMG') return void items.push({ ...b, img: el, radius, pos: st.objectPosition.split(' ').map(v => parseFloat(v) / 100) });
      if (!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(st.backgroundColor)) items.push({ ...b, fill: st.backgroundColor, radius });
      if (parseFloat(st.borderTopWidth)) items.push({ ...b, height: 1, fill: st.borderTopColor, radius: 0 });
      if (parseFloat(st.borderBottomWidth)) items.push({ ...b, top: b.top + b.height - 1, height: 1, fill: st.borderBottomColor, radius: 0 });
      if (st.display === 'list-item' && st.listStyleType === 'disc') items.push({ left: b.left - 15, top: b.top + parseFloat(st.lineHeight) / 2 - 3, width: 6, height: 6, fill: st.color, radius: 3 });
      const font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const word = (text, q) => { c.font = font; const m = c.measureText(text), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent; items.push({ ...q, text, font, fill: st.color, sx: q.width / (m.width || 1), base: q.top + q.height * up / (up + down) }); };
      for (const n of el.childNodes) {
        if (n.nodeType === 1) walk(n);
        else if (n.nodeType === 3) for (const m of n.data.matchAll(/\S+/g)) { range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); const q = range.getBoundingClientRect(); if (q.width) word(m[0], box(q)); }
      }
      if (el.matches('input, textarea') && el.value) { const size = parseFloat(st.fontSize), top = b.top + parseFloat(st.paddingTop); el.value.split('\n').forEach((t, i) => { c.font = font; if (t) word(t, { left: b.left, top: top + i * size * 1.5 + size * .15, width: c.measureText(t).width, height: size * 1.2 }); }); }
    };
    c.setTransform(1, 0, 0, 1, 0, 0);
    walk(document.getElementById('obsah'));
    return items;
  };
  const paper = (c, R) => {
    page ??= list();
    const X = scrollX, Y = scrollY, A = { left: R.left + X, right: R.right + X, top: R.top + Y, bottom: R.bottom + Y };
    c.save(); c.translate(-X, -Y); c.fillStyle = getComputedStyle(root).backgroundColor; c.fillRect(A.left, A.top, R.width, R.height);
    if (!root.classList.contains('menu')) for (const o of page) { // pod otevřeným výběrem je stránka zakrytá
      if (o.top > A.bottom || o.top + o.height < A.top || o.left > A.right || o.left + o.width < A.left) continue;
      c.fillStyle = o.fill ?? '#000';
      if (o.text) { c.save(); c.globalAlpha = .6; c.font = o.font; c.translate(o.left, o.base); c.scale(o.sx, 1); c.fillText(o.text, 0, 0); c.restore(); continue; }
      c.save(); c.beginPath(); if (o.radius && c.roundRect) c.roundRect(o.left, o.top, o.width, o.height, o.radius); else c.rect(o.left, o.top, o.width, o.height);
      if (!o.img) c.fill();
      else if (o.img.complete && o.img.naturalWidth) { const k = Math.max(o.width / o.img.naturalWidth, o.height / o.img.naturalHeight), w = o.img.naturalWidth * k, h = o.img.naturalHeight * k; c.clip(); c.drawImage(o.img, o.left + (o.width - w) * o.pos[0], o.top + (o.height - h) * o.pos[1], w, h); }
      c.restore();
    }
    c.restore();
    if (!phone.matches) { const f = c.createLinearGradient(0, 0, 0, 110), t = getComputedStyle(root).backgroundColor; f.addColorStop(.62, t); f.addColorStop(1, t.replace('rgb(', 'rgba(').replace(')', ', 0)')); c.fillStyle = f; c.fillRect(R.left, R.top, R.width, R.height); } // záhlaví
    c.fillStyle = 'rgb(0 0 0 / .4)'; c.fillRect(R.left, R.top, R.width, R.height); // text pod sklem nesmí přebít popisky menu
  };
  // stejné přechody jako v CSS na počítači: galerie tmavnou z pravého dolního rohu, ceník a O mně nahoře a dole
  const corner = (c, r, el) => {
    const w = r.width, h = r.height, fill = (x0, y0, x1, y1, stops) => { const f = c.createLinearGradient(x0, y0, x1, y1); for (const [at, a] of stops) f.addColorStop(at, `rgb(0 0 0 / ${a})`); c.fillStyle = f; c.fillRect(r.left, r.top, w, h); };
    if (!feed.matches('.offer')) { const k = w * h / (w * w + h * h); return fill(r.right, r.bottom, r.right - 2 * h * k, r.bottom - 2 * w * k, [[0, .88], [.16, .66], [.34, .3], [.48, .08], [.58, 0]]); }
    fill(0, r.bottom, 0, r.top, [[0, .8], [.28, .38], [.55, 0]]); fill(0, r.top, 0, r.top + 210, [[0, .62], [.476, .3], [1, 0]]);
    const deep = +el.style.getPropertyValue('--f'); if (deep) fill(r.left, 0, r.right, 0, [[0, .86 * deep], [.36, .66 * deep], [.72, 0]]);
  };
  const draw = () => {
    const vh = innerHeight;
    const near = posts.map(p => ({ p, r: p.el.getBoundingClientRect() })).filter(o => o.r.bottom > 0 && o.r.top < vh);
    const shown = near.flatMap(o => o.p.slides.map(s => ({ ...s, r: s.s.getBoundingClientRect() })).filter(s => s.r.right > 0 && s.r.left < innerWidth && s.img.complete && s.img.naturalWidth));
    for (const g of panes) {
      const R = g.el.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1), w = Math.round(R.width * dpr), h = Math.round(R.height * dpr);
      if (!w || R.bottom < 0 || R.top > vh) continue;
      if (g.lens.width !== w || g.lens.height !== h) { g.lens.width = g.scene.width = w; g.lens.height = g.scene.height = h; }
      const c = g.pen; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.setTransform(dpr, 0, 0, dpr, -R.left * dpr, -R.top * dpr);
      if (!feed) paper(c, R);
      for (const { img, r, x, y } of shown) if (hit(r, R)) {
        const q = img.getBoundingClientRect(), k = Math.max(q.width / img.naturalWidth, q.height / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
        c.save(); c.beginPath(); c.rect(r.left, r.top, r.width, r.height); c.clip();
        c.drawImage(img, q.left + (q.width - iw) * x, q.top + (q.height - ih) * y, iw, ih); c.restore();
      }
      for (const { p, r } of near) {
        if (!phone.matches) { corner(c, r, p.el); continue; }
        const top = r.top + r.height * .45, f = c.createLinearGradient(0, r.bottom, 0, top);
        f.addColorStop(0, `rgb(0 0 0 / ${shade})`); f.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = f; c.fillRect(r.left, top, r.width, r.bottom - top);
        const deep = +p.el.style.getPropertyValue('--f'); if (deep) { c.fillStyle = `rgb(0 0 0 / ${.84 * deep})`; c.fillRect(r.left, r.top, r.width, r.height); } // hlubší přechod pod balíčky
      }
      if (out.width < w || out.height < h) { out.width = Math.max(out.width, w); out.height = Math.max(out.height, h); }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g.scene); gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform2f(u.size, w, h); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.radius, Math.min(25, R.height / 2, R.width / 2) * dpr);
      // nahoře pod kapslí není přechod do tmy, proto sklo víc rozostří a ztlumí světlou fotku samo
      gl.uniform1f(u.soft, phone.matches ? 2.6 : 9); gl.uniform1f(u.dim, phone.matches ? .25 : 1.7);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      g.ctx.clearRect(0, 0, w, h); g.ctx.drawImage(out, 0, out.height - h, w, h, 0, 0, w, h);
    }
  };
  // při posunu se kreslí každý snímek, při pomalém přibližování stačí každý druhý, v klidu nic
  let until = 0, slow = 0, odd = false, on = false;
  const loop = () => { if (gl.isContextLost()) { on = false; return; } const now = performance.now(); odd = !odd; if (now < until || odd || now >= slow) draw(); if (now < Math.max(until, slow)) requestAnimationFrame(loop); else on = false; };
  const wake = (ms = 250) => { until = Math.max(until, performance.now() + ms); if (!on) { on = true; requestAnimationFrame(loop); } };
  const setup = () => { root.classList.add('gl'); shade = parseFloat(getComputedStyle(root).getPropertyValue('--shade')) || 0; wake(); };
  document.addEventListener('scroll', () => wake(), { passive: true, capture: true });
  document.addEventListener('load', () => wake(), true);
  if (feed) feed.addEventListener('animationstart', () => { slow = performance.now() + 14200; wake(); });
  else {
    // cokoli změní rozložení nebo barvy, soupis se udělá znovu
    let t; const redo = (ms = 60) => { clearTimeout(t); t = setTimeout(() => { page = null; wake(); }, ms); };
    new ResizeObserver(() => redo()).observe(document.getElementById('obsah'));
    for (const e of ['input', 'change']) document.addEventListener(e, () => redo(450));
    document.fonts?.ready.then(() => redo());
  }
  addEventListener('resize', setup); addEventListener('pageshow', setup); document.fonts?.ready.then(() => wake());
  out.addEventListener('webglcontextlost', () => root.classList.remove('gl'));
  new MutationObserver(() => wake(700)).observe(root, { attributeFilter: ['class'] }); // konec úvodu
  setup(); uvod.then(() => wake(3200)); // i přes úvodní náznak posunu
})();

/* soukromá galerie klienta */
(() => {
  const grid = document.querySelector('[data-client]');
  if (!grid) return;
  const { url, csrf } = grid.dataset, view = document.getElementById('view'), strip = view.querySelector('.strip'), slides = [...strip.children];
  const vh = view.querySelector('[data-view-heart]'), dl = view.querySelector('[data-dl]'), toast = document.querySelector('.toast'), fin = document.getElementById('finish');
  const heart = id => grid.querySelector(`.heart[data-id="${id}"]`);
  let cur = 0, t;
  const say = m => { const box = view.open ? view : document.body; box.append(toast); toast.textContent = m; toast.hidden = false; clearTimeout(t); t = setTimeout(() => toast.hidden = true, 3200); };
  const show = i => {
    cur = i; const s = slides[i];
    view.querySelector('[data-pos]').textContent = `${i + 1} z ${slides.length}`;
    if (dl) dl.href = `${url}/stahnout/${s.dataset.id}`;
    if (vh) vh.setAttribute('aria-pressed', heart(s.dataset.id).getAttribute('aria-pressed'));
    slides[i + 1]?.querySelector('img').setAttribute('loading', 'eager');
  };
  strip.addEventListener('scroll', () => { const i = Math.max(0, Math.min(slides.length - 1, Math.round(strip.scrollLeft / strip.clientWidth))); if (i !== cur) show(i); }, { passive: true });
  view.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); strip.scrollTo({ left: (cur + d) * strip.clientWidth, behavior: 'smooth' }); } });
  const toggle = async id => {
    const h = heart(id), on = h.getAttribute('aria-pressed') !== 'true';
    const set = v => { h.setAttribute('aria-pressed', v); if (vh && slides[cur].dataset.id === id) vh.setAttribute('aria-pressed', v); };
    set(on);
    try {
      const r = await fetch(url + '/vyber', { method: 'POST', body: new URLSearchParams({ csrf, id, on: on ? 1 : 0 }) }), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      const c = document.querySelector('[data-count]'); if (c) c.textContent = d.count;
      const f = document.querySelector('[data-finish]'); if (f) f.disabled = !d.count;
    } catch (e) { set(!on); say(e instanceof TypeError || e instanceof SyntaxError ? 'Výběr se neuložil. Zkontrolujte připojení a zkuste to znovu.' : e.message); }
  };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'), h = e.target.closest('.heart');
    if (h) toggle(h.dataset.id || slides[cur].dataset.id);
    else if (o) { view.showModal(); strip.scrollTo({ left: o.dataset.open * strip.clientWidth, behavior: 'instant' }); show(+o.dataset.open); strip.focus(); }
    else if (e.target.closest('[data-finish]')) fin.showModal();
    else if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
  });
})();
