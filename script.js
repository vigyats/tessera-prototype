/* ==========================================================================
   GRAFFITI - SCIT College Fest
   Interactive JavaScript - Three.js 3D + Scroll Reveals + UI
   ========================================================================== */

/* ---------- PRELOADER ---------- */
const preloader = document.getElementById('preloader');
const pctEl = document.getElementById('preloader-pct');
const bar = document.getElementById('preloader-bar');
let load = 0;
const loadInterval = setInterval(() => {
  load += 4;
  if (load > 100) load = 100;
  pctEl.textContent = load + '%';
  bar.style.width = load + '%';
  if (load >= 100) {
    clearInterval(loadInterval);
    setTimeout(() => {
      preloader.style.opacity = '0';
      setTimeout(() => preloader.remove(), 800);
    }, 350);
  }
}, 35);

/* ---------- CUSTOM CURSOR ---------- */
const cursorDot = document.querySelector('.cursor-dot');
const cursorOutline = document.querySelector('.cursor-outline');
window.addEventListener('mousemove', (e) => {
  cursorDot.style.left = e.clientX + 'px';
  cursorDot.style.top = e.clientY + 'px';
  cursorOutline.animate(
    { left: e.clientX + 'px', top: e.clientY + 'px' },
    { duration: 500, fill: 'forwards' }
  );
});
const hoverEls = document.querySelectorAll('a, button, .event-card, .gallery-item, .tl-item, .team-card, .sponsor-item, .btn, .nav-link, .feature');
hoverEls.forEach(el => {
  el.addEventListener('mouseenter', () => document.body.classList.add('cursor-active'));
  el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-active'));
});

/* ---------- NAVBAR SCROLL ---------- */
const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link');
window.addEventListener('scroll', () => {
  if (window.scrollY > 60) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
  let current = '';
  document.querySelectorAll('section').forEach(sec => {
    if (pageYOffset >= sec.offsetTop - 250) current = sec.getAttribute('id');
  });
  navLinks.forEach(l => {
    l.classList.remove('active');
    if (l.getAttribute('href') === '#' + current) l.classList.add('active');
  });
});

/* ---------- HAMBURGER ---------- */
const hamburger = document.getElementById('hamburger');
const navLinksContainer = document.querySelector('.nav-links');
let menuOpen = false;
hamburger.addEventListener('click', () => {
  menuOpen = !menuOpen;
  navLinksContainer.style.display = menuOpen ? 'flex' : 'none';
  navLinksContainer.style.flexDirection = 'column';
  navLinksContainer.style.position = 'absolute';
  navLinksContainer.style.top = '70px';
  navLinksContainer.style.right = '20px';
  navLinksContainer.style.background = 'rgba(5,5,7,0.97)';
  navLinksContainer.style.padding = '24px';
  navLinksContainer.style.borderRadius = '24px';
  navLinksContainer.style.border = '1px solid rgba(212,175,55,0.3)';
  navLinksContainer.style.boxShadow = 'var(--shadow-lg)';
  hamburger.querySelectorAll('span').forEach((s, i) => {
    if (menuOpen) {
      s.style.transform = i === 0 ? 'rotate(45deg) translate(6px,6px)' : i === 1 ? 'opacity:0' : 'rotate(-45deg) translate(6px,-6px)';
    } else { s.style.transform = 'none'; s.style.opacity = '1'; }
  });
});
navLinks.forEach(l => l.addEventListener('click', () => {
  menuOpen = false;
  navLinksContainer.style.display = 'none';
  hamburger.querySelectorAll('span').forEach(s => { s.style.transform = 'none'; s.style.opacity = '1'; });
}));

/* ---------- SCROLL REVEAL ---------- */
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('active');
  });
}, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

/* ---------- THREE.JS 3D HERO (Graffiti Torus Knot) ---------- */
let scene, camera, renderer, logoMesh, ring, particles, clock, mouse;
const palette = [0xd4af37, 0xff6b00, 0xc41e3a, 0x00838f, 0x146c9e, 0xf5e6d3];

function init3D() {
  const canvas = document.getElementById('hero3d');
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050507, 0.015);

  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 24);

  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x050507, 1);

  clock = new THREE.Clock();
  mouse = new THREE.Vector2(0, 0);

  // Lights
  const amb = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(amb);
  const p1 = new THREE.PointLight(0xd4af37, 2.5, 90);
  p1.position.set(12, 10, 12);
  scene.add(p1);
  const p2 = new THREE.PointLight(0x00838f, 2, 90);
  p2.position.set(-12, -8, 14);
  scene.add(p2);
  const p3 = new THREE.PointLight(0xff6b00, 1.8, 90);
  p3.position.set(0, 14, 8);
  scene.add(p3);

  // Central torus knot (graffiti swirl)
  const geo = new THREE.TorusKnotGeometry(4.6, 1.7, 240, 40);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x111111, metalness: 0.85, roughness: 0.2, flatShading: true, vertexColors: true
  });
  logoMesh = new THREE.Mesh(geo, mat);
  const colors = [];
  const count = geo.attributes.position.count;
  for (let i = 0; i < count; i++) {
    const c = palette[Math.floor(Math.random() * palette.length)];
    colors.push(c, c, c);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(logoMesh);

  // Wireframe orbit ring
  const ringGeo = new THREE.TorusGeometry(5.8, 0.05, 80, 120);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.3 });
  ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  // Floating geometric particles
  const ptGeo = new THREE.BufferGeometry();
  const ptPos = [];
  for (let i = 0; i < 180; i++) {
    ptPos.push((Math.random() - 0.5) * 55, (Math.random() - 0.5) * 45, (Math.random() - 0.5) * 55);
  }
  ptGeo.setAttribute('position', new THREE.Float32BufferAttribute(ptPos, 3));
  const ptMat = new THREE.PointsMaterial({ color: 0xd4af37, size: 0.16, transparent: true, opacity: 0.75 });
  particles = new THREE.Points(ptGeo, ptMat);
  scene.add(particles);

  window.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    logoMesh.rotation.x = t * 0.22;
    logoMesh.rotation.y = t * 0.16;
    logoMesh.rotation.z = t * 0.08;
    ring.rotation.z = t * 0.09;
    ring.rotation.x = t * 0.05;
    particles.rotation.y = t * 0.04;
    particles.rotation.x = t * 0.02;
    camera.position.x += (mouse.x * 5 - camera.position.x) * 0.04;
    camera.position.y += (-mouse.y * 4 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  animate();
}
init3D();

/* ---------- PARTICLE CANVAS BACKGROUND ---------- */
const pCanvas = document.createElement('canvas');
pCanvas.style.position = 'fixed';
pCanvas.style.top = '0'; pCanvas.style.left = '0';
pCanvas.style.width = '100%'; pCanvas.style.height = '100%';
pCanvas.style.zIndex = '0'; pCanvas.style.pointerEvents = 'none';
document.querySelector('.hero-bg').appendChild(pCanvas);
const pCtx = pCanvas.getContext('2d');
let pW, pH;
function resizeP() { pW = pCanvas.width = window.innerWidth; pH = pCanvas.height = window.innerHeight; }
resizeP();
window.addEventListener('resize', resizeP);
const dots = [];
for (let i = 0; i < 80; i++) {
  dots.push({
    x: Math.random() * pW, y: Math.random() * pH,
    vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7,
    r: Math.random() * 2 + 1,
    c: palette[Math.floor(Math.random() * palette.length)]
  });
}
function drawParticles() {
  pCtx.clearRect(0, 0, pW, pH);
  dots.forEach(d => {
    d.x += d.vx; d.y += d.vy;
    if (d.x < 0 || d.x > pW) d.vx *= -1;
    if (d.y < 0 || d.y > pH) d.vy *= -1;
    pCtx.beginPath();
    pCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    pCtx.fillStyle = '#' + d.c.toString(16).padStart(6, '0');
    pCtx.fill();
  });
  requestAnimationFrame(drawParticles);
}
drawParticles();


/* ---------- EVENTS ---------- */
const events = [
  { tag: 'MUSIC', title: 'Night Rave', desc: 'The biggest DJ night of the year with laser shows and a massive crowd.', meta: ['Day 1', '8 PM'], color: 'linear-gradient(135deg,#c41e3a,#8e1522)' },
  { tag: 'DANCE', title: 'Groove Battle', desc: 'Street dance crews battle for the championship trophy.', meta: ['Day 2', '6 PM'], color: 'linear-gradient(135deg,#ff6b00,#e8952c)' },
  { tag: 'ART', title: 'Graffiti Jam', desc: 'Live wall painting session on the giant canvas.', meta: ['Day 3', '4 PM'], color: 'linear-gradient(135deg,#00838f,#0a5c63)' },
  { tag: 'DRAMA', title: 'Stage Act', desc: 'One-act plays and monologues by the theater society.', meta: ['Day 1', '5 PM'], color: 'linear-gradient(135deg,#d4af37,#b8860b)' },
  { tag: 'GAMING', title: 'Esports Clash', desc: 'Valorant & BGMI tournaments with cash prizes and pro setups.', meta: ['Day 2', '3 PM'], color: 'linear-gradient(135deg,#146c9e,#0a5c63)' },
  { tag: 'FASHION', title: 'Runway Walk', desc: 'Student designers showcase bold graffiti-inspired outfits.', meta: ['Day 3', '7 PM'], color: 'linear-gradient(135deg,#c41e3a,#ff6b00)' },
  { tag: 'POETRY', title: 'Open Mic', desc: 'Spoken word and poetry slam night under the stars.', meta: ['Day 1', '7 PM'], color: 'linear-gradient(135deg,#00838f,#146c9e)' },
  { tag: 'PHOTO', title: 'Photo Walk', desc: 'Campus photography contest judged by professional juries.', meta: ['Day 2', '5 PM'], color: 'linear-gradient(135deg,#ff6b00,#c41e3a)' }
];
function renderEvents() {
  const grid = document.getElementById('events-grid');
  events.forEach((ev, i) => {
    const card = document.createElement('div');
    card.className = 'event-card reveal';
    card.style.background = ev.color;
    card.innerHTML = `
      <div class="card-media"></div>
      <div class="card-overlay">
        <span class="event-tag">${ev.tag}</span>
        <h3>${ev.title}</h3>
        <p>${ev.desc}</p>
        <div class="event-meta">${ev.meta[0]} &middot; ${ev.meta[1]}</div>
      </div>
    `;
    grid.appendChild(card);
    observer.observe(card);
  });
}
renderEvents();

/* ---------- COUNTDOWN ---------- */
const target = new Date(); target.setDate(target.getDate() + 18);
const cd = {
  days: document.getElementById('cd-days'),
  hours: document.getElementById('cd-hours'),
  mins: document.getElementById('cd-mins'),
  secs: document.getElementById('cd-secs')
};
function updateCountdown() {
  const diff = target.getTime() - new Date().getTime();
  if (diff <= 0) {
    document.getElementById('countdown').innerHTML = '<h2>The fest has begun!</h2>';
    return;
  }
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  cd.days.textContent = String(d).padStart(2, '0');
  cd.hours.textContent = String(h).padStart(2, '0');
  cd.mins.textContent = String(m).padStart(2, '0');
  cd.secs.textContent = String(s).padStart(2, '0');
}
setInterval(updateCountdown, 1000);
updateCountdown();


/* ---------- GALLERY ---------- */
const gallery = [
  { color: 'linear-gradient(135deg,#d4af37,#b8860b)', cap: 'College Fest 2025', emoji: '🎓' },
  { color: 'linear-gradient(135deg,#c41e3a,#8e1522)', cap: 'Night Rave', emoji: '🎧' },
  { color: 'linear-gradient(135deg,#ff6b00,#e8952c)', cap: 'Groove Battle', emoji: '💃' },
  { color: 'linear-gradient(135deg,#00838f,#0a5c63)', cap: 'Graffiti Jam', emoji: '🎨' },
  { color: 'linear-gradient(135deg,#146c9e,#0a5c63)', cap: 'DJ Night', emoji: '🎶' },
  { color: 'linear-gradient(135deg,#c41e3a,#ff6b00)', cap: 'Stage Act', emoji: '🎭' }
];
function renderGallery() {
  const grid = document.getElementById('gallery-grid');
  const modal = document.getElementById('gallery-modal');
  const modalImg = document.getElementById('modal-img');
  const modalCap = document.getElementById('modal-cap');
  const closeModal = document.getElementById('close-modal');
  gallery.forEach((item) => {
    const el = document.createElement('div');
    el.className = 'gallery-item reveal';
    el.style.background = item.color;
    el.innerHTML = `
      <div class="item-media"></div>
      <div style="position:absolute;top:24px;left:24px;font-size:2.6rem;filter:drop-shadow(0 2px 12px rgba(0,0,0,0.6));">${item.emoji}</div>
      <div class="item-cap">${item.cap}</div>
    `;
    el.addEventListener('click', () => {
      modalImg.src = '';
      modalImg.style.display = 'none';
      modalCap.textContent = item.cap;
      modalCap.style.color = '#fff';
      modalCap.style.fontSize = '1.7rem';
      modalCap.style.marginTop = '24vh';
      modal.classList.add('active');
    });
    grid.appendChild(el);
    observer.observe(el);
  });
  closeModal.addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
}
renderGallery();

/* ---------- TIMELINE ---------- */
const schedule = [
  { time: '10:00 AM', title: 'Registration', desc: 'Welcome desk opens at main gate.' },
  { time: '11:00 AM', title: 'Inauguration', desc: 'Opening ceremony with chief guest.' },
  { time: '1:00 PM', title: 'Lunch Break', desc: 'Food stalls & flea market open.' },
  { time: '3:00 PM', title: 'Workshops', desc: 'Graffiti & art workshops begin.' },
  { time: '6:00 PM', title: 'Cultural Night', desc: 'Dance, drama & music performances.' },
  { time: '9:00 PM', title: 'DJ Night', desc: 'High-energy rave to end day one.' }
];
function renderTimeline() {
  const tl = document.getElementById('timeline');
  schedule.forEach((item) => {
    const el = document.createElement('div');
    el.className = 'tl-item reveal';
    el.innerHTML = `
      <div class="tl-time">${item.time}</div>
      <div class="tl-info"><h4>${item.title}</h4><p>${item.desc}</p></div>
    `;
    tl.appendChild(el);
    observer.observe(el);
  });
}
renderTimeline();

/* ---------- TEAM ---------- */
const team = [
  { name: 'Aarav Sharma', role: 'Fest Head', emoji: '🧑‍💼' },
  { name: 'Sneha Patel', role: 'Events Lead', emoji: '📅' },
  { name: 'Kabir Singh', role: 'Creative Head', emoji: '🎨' },
  { name: 'Diya Nair', role: 'Sponsorship', emoji: '🤝' },
  { name: 'Rohan Mehta', role: 'Tech & Design', emoji: '💻' },
  { name: 'Ira Kapoor', role: 'PR & Media', emoji: '📸' }
];
function renderTeam() {
  const grid = document.getElementById('team-grid');
  team.forEach((m) => {
    const el = document.createElement('div');
    el.className = 'team-card reveal';
    el.innerHTML = `
      <div class="team-avatar">${m.emoji}</div>
      <h4>${m.name}</h4>
      <p>${m.role}</p>
      <div class="team-socials">
        <a><span class="soc">IN</span></a>
        <a><span class="soc">TT</span></a>
        <a><span class="soc">YT</span></a>
      </div>
    `;
    grid.appendChild(el);
    observer.observe(el);
  });
}
renderTeam();

/* ---------- SPONSORS ---------- */
function renderSponsors() {
  const grid = document.getElementById('sponsor-grid');
  const names = ['SCIT', 'TechCorp', 'RedBull', 'CampusKart', 'SoundWave', 'PrintHub'];
  names.forEach((n) => {
    const el = document.createElement('div');
    el.className = 'sponsor-item reveal';
    el.innerHTML = `<div style="width:150px;height:52px;border:2px solid var(--gold);border-radius:12px;display:grid;place-items:center;font-family:Bangers;font-size:1.2rem;color:var(--gold);background:rgba(212,175,55,0.08);">${n}</div>`;
    grid.appendChild(el);
    observer.observe(el);
  });
}
renderSponsors();

/* ---------- CONTACT FORM ---------- */
const contactForm = document.getElementById('contact-form');
contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = contactForm.querySelector('button[type="submit"]');
  const original = btn.textContent;
  btn.textContent = 'Sending...';
  btn.style.opacity = '0.7';
  setTimeout(() => {
    alert('Thanks! Your message has been sent to the GRAFFITI committee.');
    btn.textContent = original;
    btn.style.opacity = '1';
    contactForm.reset();
  }, 1200);
});

console.log('GRAFFITI loaded — SCIT fest mode activated.');

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
