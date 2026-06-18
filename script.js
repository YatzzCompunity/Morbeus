import * as THREE from 'three';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(pointer: coarse)').matches;
let currentLang = localStorage.getItem('morbeus-lang') || 'en';
let translations = {};

/* ─── Lenis smooth scroll ─── */
if (!reduced && window.Lenis) {
  const lenis = new Lenis({ duration: 1.2, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
  if (window.gsap && window.ScrollTrigger) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}

/* ─── Custom cursor ─── */
if (!isTouch) {
  const dot = document.getElementById('cursor-dot');
  const pos = { x: -100, y: -100 };
  const target = { x: -100, y: -100 };
  let hover = false;

  window.addEventListener('mousemove', e => {
    target.x = e.clientX;
    target.y = e.clientY;
  });
  document.addEventListener('mouseover', e => {
    if (e.target.closest('a, button, [data-cursor-hover], .product, .collection, input')) hover = true;
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest('a, button, [data-cursor-hover], .product, .collection, input')) hover = false;
  });

  (function loop() {
    requestAnimationFrame(loop);
    pos.x += (target.x - pos.x) * 0.18;
    pos.y += (target.y - pos.y) * 0.18;
    const s = hover ? 40 : 4;
    dot.style.transform = `translate(${pos.x - s/2}px, ${pos.y - s/2}px)`;
    dot.style.width = s + 'px';
    dot.style.height = s + 'px';
    dot.style.background = hover ? 'transparent' : 'var(--cream)';
    dot.style.border = hover ? '1.5px solid rgba(242, 239, 233, 0.65)' : '0 solid transparent';
    dot.style.mixBlendMode = hover ? 'normal' : 'difference';
  })();
} else {
  const dot = document.getElementById('cursor-dot');
  if (dot) dot.style.display = 'none';
}

/* ─── Hero scramble decode ─── */
(function scramble() {
  const el = document.getElementById('hero-title');
  if (!el) return;
  const TARGET = 'MORBEUS';
  const CHARS = '!<>-_\\/[]{}—=+*^?#________01';
  let iter = 0;
  const max = TARGET.length * 8;
  el.classList.add('is-decoding');
  function tick() {
    el.textContent = TARGET.split('').map((ch, i) =>
      i < iter / 8 ? TARGET[i] : CHARS[Math.floor(Math.random() * CHARS.length)]
    ).join('');
    iter += 1;
    if (iter >= max) {
      el.textContent = TARGET;
      setTimeout(() => el.classList.remove('is-decoding'), 600);
      return;
    }
    setTimeout(tick, 45);
  }
  setTimeout(tick, 300);
})();

/* ─── Reveal on scroll ─── */
const reveals = document.querySelectorAll('.reveal');
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('is-in');
      revealObs.unobserve(e.target);
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
reveals.forEach(r => revealObs.observe(r));

/* ─── Lookbook directional clip reveal ─── */
const looks = document.querySelectorAll('[data-look]');
const dirs = ['inset(0 100% 0 0)', 'inset(0 0 100% 0)', 'inset(0 0 0 100%)', 'inset(100% 0 0 0)'];
looks.forEach((look, i) => { look.style.clipPath = dirs[i % dirs.length]; });
const lookObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      const look = e.target;
      const img = look.querySelector('img');
      look.style.transition = 'clip-path 1.3s cubic-bezier(.16,1,.3,1)';
      look.style.opacity = '1';
      requestAnimationFrame(() => {
        look.style.clipPath = 'inset(0 0 0 0)';
        if (img) img.style.transform = 'scale(1.06)';
      });
      setTimeout(() => { if (img) img.style.transform = ''; }, 1400);
      lookObs.unobserve(look);
    }
  });
}, { threshold: 0.2 });
looks.forEach(l => lookObs.observe(l));

/* ─── Globe words ─── */
function buildGlobe(lang) {
  const globe = document.getElementById('globe');
  if (!globe || !translations.globe) return;
  globe.querySelectorAll('.globe-word').forEach(w => w.remove());
  const WORDS = translations.globe;
  const TOTAL = WORDS.length * 2;
  const step = 360 / TOTAL;
  const radius = 280;
  for (let i = 0; i < TOTAL; i++) {
    const word = WORDS[i % WORDS.length];
    const angle = i * step;
    const isEmber = i === 3 || i === 7;
    const isOutline = i === 1 || i === 5;
    const span = document.createElement('span');
    span.className = 'globe-word' + (isEmber ? ' ember' : '') + (isOutline ? ' outline' : '');
    span.textContent = word;
    span.style.transform = `rotateY(${angle}deg) translateZ(${radius}px)`;
    globe.appendChild(span);
  }
}

/* ─── Language toggle ─── */
async function loadLang(lang) {
  currentLang = lang;
  localStorage.setItem('morbeus-lang', lang);
  document.documentElement.lang = lang;
  
  try {
    const res = await fetch(`${lang}.json`);
    translations = await res.json();
    applyTranslations();
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });
    buildGlobe(lang);
  } catch (err) {
    console.error('Error loading language file:', err);
  }
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const keys = key.split('.');
    let val = translations;
    for (const k of keys) {
      val = val[k];
      if (val === undefined) break;
    }
    if (val !== undefined) {
      el.innerHTML = val;
    }
  });
}

document.querySelectorAll('.lang-btn').forEach(btn => {
  btn.addEventListener('click', () => loadLang(btn.dataset.lang));
});

/* Apply saved language on load */
loadLang(currentLang);

/* ─── WhatsApp product order links ─── */
const WA_NUMBER = '6282314948090';
document.querySelectorAll('.product-quick').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const productKey = link.dataset.productKey;
    const keys = productKey.split('.');
    let productName = translations;
    for (const k of keys) { 
      productName = productName[k]; 
      if (productName === undefined) break; 
    }
    const messageTemplate = translations.wa.order_msg;
    const message = messageTemplate.replace('{product}', productName);
    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  });
});

/* ─── Floating WhatsApp button ─── */
const waFloat = document.getElementById('wa-float');
let waShown = false;
window.addEventListener('scroll', () => {
  if (!waShown && window.scrollY > 400) {
    waFloat.classList.add('visible');
    waShown = true;
  }
});
setTimeout(() => {
  if (!waShown) { waFloat.classList.add('visible'); waShown = true; }
}, 2500);

/* ─── Three.js cube showcase ─── */
const stage = document.getElementById('cube-stage');
if (stage) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  function sizeRenderer() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  sizeRenderer();
  stage.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const key = new THREE.DirectionalLight(0xffeedd, 1.4);
  key.position.set(3, 4, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xc8553d, 0.4);
  fill.position.set(-4, -2, 2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7);
  rim.position.set(-2, 3, -4);
  scene.add(rim);

  const loader = new THREE.TextureLoader();
  const seeds = ['morbeus-cube-front','morbeus-cube-back','morbeus-cube-top','morbeus-cube-bottom','morbeus-cube-left','morbeus-cube-right'];
  const materials = seeds.map(seed => {
    const tex = loader.load(`https://picsum.photos/seed/${seed}/700/700`);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 });
  });

  const cube = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), materials);
  scene.add(cube);

  const state = {
    autoRotating: true, isDragging: false,
    lastX: 0, lastY: 0,
    targetRotX: -0.3, targetRotY: 0.5,
    idleTimer: null,
  };

  function onDown(x, y) {
    state.isDragging = true;
    state.autoRotating = false;
    state.lastX = x; state.lastY = y;
    clearTimeout(state.idleTimer);
    stage.style.cursor = 'grabbing';
  }
  function onMove(x, y) {
    if (!state.isDragging) return;
    const dx = (x - state.lastX) * 0.008;
    const dy = (y - state.lastY) * 0.008;
    state.targetRotY += dx;
    state.targetRotX += dy;
    state.lastX = x; state.lastY = y;
  }
  function onUp() {
    if (!state.isDragging) return;
    state.isDragging = false;
    stage.style.cursor = '';
    state.idleTimer = setTimeout(() => { state.autoRotating = true; }, 2500);
  }

  stage.addEventListener('mousedown', e => onDown(e.clientX, e.clientY));
  window.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
  window.addEventListener('mouseup', onUp);
  stage.addEventListener('touchstart', e => { if (e.touches.length) onDown(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  window.addEventListener('touchmove', e => { if (e.touches.length) onMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  window.addEventListener('touchend', onUp);
  stage.style.cursor = 'grab';

  window.addEventListener('resize', sizeRenderer);

  let currentRotX = -0.3, currentRotY = 0.5;
  function animate() {
    requestAnimationFrame(animate);
    if (state.autoRotating && !reduced) {
      state.targetRotY += 0.004;
      state.targetRotX = -0.3 + Math.sin(Date.now() * 0.0004) * 0.15;
    }
    currentRotX += (state.targetRotX - currentRotX) * 0.08;
    currentRotY += (state.targetRotY - currentRotY) * 0.08;
    cube.rotation.x = currentRotX;
    cube.rotation.y = currentRotY;
    renderer.render(scene, camera);
  }
  animate();

  const cubeObs = new IntersectionObserver(entries => {
    entries.forEach(e => { renderer.context.setVisible(e.isIntersecting); });
  });
  cubeObs.observe(stage);
}
