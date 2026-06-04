/* ============================================================
   O OCEANO ENTRE VERSÕES — script.js
   Sistema de: navegação, animações, partículas, áudio
============================================================ */

'use strict';

/* ============================================================
   1. ESTADO GLOBAL
============================================================ */
const state = {
  currentScreen: 'intro',
  audioStarted: false,
  isPlaying: false,
  audioVolume: 0.75,
  audioAnalyser: null,
  audioData: null,
  animationFrameId: null,
  particleSystems: {},        // canvas id -> ParticleSystem
  visitedChapters: new Set(),
};

/* Ordem da narrativa */
const FLOW = ['intro', 'cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6', 'fim'];

/* Configuração de partículas por capítulo */
const PARTICLE_CONFIG = {
  intro: { count: 90,  speed: 0.25, size: 1.4, opacity: 0.25, rain: true,  glow: false },
  cap1:  { count: 70,  speed: 0.20, size: 1.2, opacity: 0.22, rain: true,  glow: false },
  cap2:  { count: 55,  speed: 0.18, size: 1.0, opacity: 0.20, rain: false, glow: false },
  cap3:  { count: 35,  speed: 0.10, size: 0.8, opacity: 0.14, rain: false, glow: false },
  cap4:  { count: 80,  speed: 0.22, size: 1.1, opacity: 0.28, rain: false, glow: true  },
  cap5:  { count: 110, speed: 0.35, size: 0.9, opacity: 0.18, rain: false, glow: false, scatter: true },
  cap6:  { count: 60,  speed: 0.15, size: 1.0, opacity: 0.22, rain: false, glow: true  },
  fim:   { count: 75,  speed: 0.18, size: 1.0, opacity: 0.24, rain: false, glow: true  },
};

/* ============================================================
   2. SISTEMA DE PARTÍCULAS
============================================================ */

class Particle {
  constructor(canvas, cfg) {
    this.canvas = canvas;
    this.cfg = cfg;
    this.reset(true);
  }

  reset(initial = false) {
    const c = this.cfg;
    this.x = Math.random() * this.canvas.width;
    this.y = initial
      ? Math.random() * this.canvas.height
      : (c.rain ? -5 : Math.random() * this.canvas.height);

    this.vx = (Math.random() - 0.5) * 0.3;
    this.vy = c.rain
      ? c.speed * (0.8 + Math.random() * 0.6)
      : (Math.random() - 0.5) * c.speed;

    /* Para partículas de dispersão (cap5) */
    if (c.scatter) {
      const angle = Math.random() * Math.PI * 2;
      const speed = c.speed * (0.5 + Math.random() * 2);
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
    }

    this.size = c.size * (0.5 + Math.random() * 1.2);
    this.opacity = c.opacity * (0.4 + Math.random() * 0.8);
    this.life = 0;
    this.maxLife = 200 + Math.random() * 400;
  }

  update(audioMult = 1) {
    this.x += this.vx * audioMult;
    this.y += this.vy * audioMult;
    this.life++;

    /* Fade in/out */
    const progress = this.life / this.maxLife;
    if (progress < 0.1)       this.currentOpacity = this.opacity * (progress / 0.1);
    else if (progress > 0.85) this.currentOpacity = this.opacity * ((1 - progress) / 0.15);
    else                      this.currentOpacity = this.opacity;

    /* Reposicionamento */
    const w = this.canvas.width, h = this.canvas.height;
    if (this.y > h + 10 || this.y < -10 || this.x < -10 || this.x > w + 10 || this.life > this.maxLife) {
      this.reset();
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.currentOpacity;

    if (this.cfg.glow) {
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#7DD3FC';
    }

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = '#CFE8FF';
    ctx.fill();
    ctx.restore();
  }
}

class ParticleSystem {
  constructor(canvas, cfgKey) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cfgKey = cfgKey;
    this.cfg = PARTICLE_CONFIG[cfgKey] || PARTICLE_CONFIG.intro;
    this.particles = [];
    this.running = false;
    this.rafId = null;

    this.resize();
    this.init();

    this._resizeHandler = this.resize.bind(this);
    window.addEventListener('resize', this._resizeHandler);
  }

  resize() {
    this.canvas.width  = this.canvas.offsetWidth  || window.innerWidth;
    this.canvas.height = this.canvas.offsetHeight || window.innerHeight;
  }

  init() {
    this.particles = Array.from({ length: this.cfg.count }, () => new Particle(this.canvas, this.cfg));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.loop();
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this._resizeHandler);
  }

  /* Multiplicador baseado no áudio */
  getAudioMult() {
    if (!state.audioAnalyser || !state.audioData || !state.isPlaying) return 1;
    state.audioAnalyser.getByteFrequencyData(state.audioData);
    const avg = state.audioData.reduce((a, b) => a + b, 0) / state.audioData.length;
    return 0.85 + (avg / 255) * 0.6;
  }

  loop() {
    if (!this.running) return;
    const ctx = this.ctx;
    const mult = this.getAudioMult();

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.particles.forEach(p => { p.update(mult); p.draw(ctx); });

    this.rafId = requestAnimationFrame(() => this.loop());
  }
}

/* ============================================================
   3. HELPERS DOM
============================================================ */

function $(sel, root = document) { return root.querySelector(sel); }
function $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

function showScreen(id) {
  /* Esconde tudo */
  $$('.screen').forEach(s => {
    s.classList.remove('active');
    /* Para sistemas de partículas das telas inativas */
    const ps = state.particleSystems[s.id];
    if (ps) ps.stop();
  });

  const screen = $(`#${id}`);
  if (!screen) return;

  document.body.classList.add('transitioning');

  setTimeout(() => {
    document.body.classList.remove('transitioning');
    screen.classList.add('active');
    state.currentScreen = id;

    /* Inicia o sistema de partículas da tela ativa */
    const ps = state.particleSystems[id];
    if (ps) ps.start();

    /* Animação de conteúdo do capítulo */
    if (screen.classList.contains('chapter')) {
      animateChapter(screen);
    }

    /* Atualiza nav dots */
    updateNavDots(id);

  }, 650);
}

function updateNavDots(screenId) {
  $$('.nav-dot').forEach(d => d.classList.remove('active'));
  const dot = $(`.nav-dot[data-target="${screenId}"]`);
  if (dot) dot.classList.add('active');
}

/* ============================================================
   4. ANIMAÇÃO DOS CAPÍTULOS
============================================================ */

function animateChapter(section) {
  const id = section.id;
  if (state.visitedChapters.has(id)) return;
  state.visitedChapters.add(id);

  /* Typewriter no título */
  const titleEl = section.querySelector('.chapter-title');
  if (titleEl) {
    const text = titleEl.dataset.text || '';
    titleEl.textContent = '';
    typewriterEffect(titleEl, text, 55, () => {
      titleEl.classList.add('done');
    });
  }

  /* Fade-in sequencial das linhas */
  const lines = section.querySelectorAll('.line');
  lines.forEach((line, i) => {
    setTimeout(() => {
      line.classList.add('visible');
    }, 900 + i * 380);
  });

  /* Exibe botão "continuar" após as linhas */
  const btn = section.querySelector('.btn-next');
  if (btn) {
    setTimeout(() => {
      btn.classList.add('visible');
    }, 900 + lines.length * 380 + 400);
  }
}

function typewriterEffect(el, text, speed = 55, callback) {
  let i = 0;
  const interval = setInterval(() => {
    if (i >= text.length) {
      clearInterval(interval);
      if (callback) callback();
      return;
    }
    el.textContent += text[i];
    i++;
  }, speed);
}

/* ============================================================
   5. SISTEMA DE ÁUDIO
============================================================ */

function initAudio() {
  const audio = $('#main-audio');
  audio.volume = state.audioVolume;

  /* Web Audio API para análise de frequências */
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      const ctx = new AudioContext();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      state.audioAnalyser = analyser;
      state.audioData = new Uint8Array(analyser.frequencyBinCount);
    }
  } catch (e) {
    /* Web Audio API não disponível — degrada suavemente */
    console.warn('Web Audio API unavailable:', e);
  }

  /* Controles */
  const btnPP = $('#btn-play-pause');
  const volSlider = $('#volume-slider');

  btnPP.addEventListener('click', () => {
    if (audio.paused) {
      audio.play().catch(() => {});
      state.isPlaying = true;
      btnPP.classList.remove('paused');
      btnPP.setAttribute('aria-label', 'Pausar música');
    } else {
      audio.pause();
      state.isPlaying = false;
      btnPP.classList.add('paused');
      btnPP.setAttribute('aria-label', 'Reproduzir música');
    }
  });

  volSlider.addEventListener('input', () => {
    const v = parseFloat(volSlider.value);
    audio.volume = v;
    state.audioVolume = v;
  });

  /* Fade-in suave do volume ao iniciar */
  audio.volume = 0;
  audio.play().then(() => {
    state.isPlaying = true;
    fadeVolume(audio, 0, state.audioVolume, 3000);
  }).catch(() => {
    /* Autoplay bloqueado — aguarda interação */
    state.isPlaying = false;
    btnPP.classList.add('paused');
  });
}

function fadeVolume(audio, from, to, duration) {
  const start = performance.now();
  const diff = to - from;

  function step(now) {
    const elapsed = now - start;
    const t = Math.min(elapsed / duration, 1);
    audio.volume = from + diff * easeInOut(t);
    if (t < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

/* ============================================================
   6. INICIALIZAÇÃO DOS SISTEMAS DE PARTÍCULAS
============================================================ */

function initParticleSystems() {
  /* Canvas na tela de intro */
  const introCanvas = $('#canvas-intro');
  if (introCanvas) {
    state.particleSystems['intro'] = new ParticleSystem(introCanvas, 'intro');
  }

  /* Canvas na tela final */
  const fimCanvas = $('#canvas-fim');
  if (fimCanvas) {
    state.particleSystems['fim'] = new ParticleSystem(fimCanvas, 'fim');
  }

  /* Canvas de cada capítulo */
  $$('.particle-canvas[data-canvas]').forEach(canvas => {
    const chap = canvas.closest('.chapter');
    if (!chap) return;
    const id = chap.id;
    const cfgKey = id; // ex: 'cap1', 'cap2'…
    state.particleSystems[id] = new ParticleSystem(canvas, cfgKey);
  });

  /* Inicia apenas o intro */
  if (state.particleSystems['intro']) {
    state.particleSystems['intro'].start();
  }
}

/* ============================================================
   7. NAVEGAÇÃO
============================================================ */

function navigate(to) {
  if (to === state.currentScreen) return;
  showScreen(to);

  /* Mostra/esconde UI de navegação */
  const isChapter = to.startsWith('cap');
  const isFim     = to === 'fim';

  $('#chapter-nav').classList.toggle('visible', isChapter);
  $('#audio-controls').classList.toggle('visible', isChapter || isFim);
}

function setupNavigation() {
  /* Botão iniciar */
  $('#btn-start').addEventListener('click', () => {
    if (!state.audioStarted) {
      state.audioStarted = true;
      initAudio();
    }
    navigate('cap1');
    $('#chapter-nav').classList.add('visible');
    $('#audio-controls').classList.add('visible');
  });

  /* Botões "continuar" de cada capítulo */
  $$('.btn-next').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.next;
      if (next) navigate(next);
    });
  });

  /* Botão reiniciar */
  $('#btn-restart').addEventListener('click', () => {
    /* Reseta estado */
    state.visitedChapters.clear();

    /* Reseta títulos e linhas de todos os capítulos */
    $$('.chapter-title').forEach(el => {
      el.textContent = '';
      el.classList.remove('done');
    });
    $$('.line').forEach(el => el.classList.remove('visible'));
    $$('.btn-next').forEach(btn => btn.classList.remove('visible'));

    $('#chapter-nav').classList.remove('visible');
    $('#audio-controls').classList.remove('visible');

    navigate('intro');
  });

  /* Nav dots */
  $$('.nav-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const target = dot.dataset.target;
      if (target) navigate(target);
    });
  });

  /* Teclado: seta direita / enter avança */
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'Enter') {
      const currentIndex = FLOW.indexOf(state.currentScreen);
      if (currentIndex >= 0 && currentIndex < FLOW.length - 1) {
        /* Só avança se o botão "continuar" estiver visível (ou se for intro) */
        const current = $(`#${state.currentScreen}`);
        const nextBtn = current?.querySelector('.btn-next.visible');
        const isIntro = state.currentScreen === 'intro';
        if (nextBtn || isIntro) {
          navigate(FLOW[currentIndex + 1]);
        }
      }
    }
  });

  /* Swipe para avançar em touch */
  setupSwipe();
}

function setupSwipe() {
  let touchStartX = 0;
  let touchStartY = 0;

  document.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', e => {
    const dx = touchStartX - e.changedTouches[0].clientX;
    const dy = Math.abs(touchStartY - e.changedTouches[0].clientY);

    /* Swipe horizontal mínimo de 60px, dominante sobre vertical */
    if (dx > 60 && dx > dy * 1.5) {
      const currentIndex = FLOW.indexOf(state.currentScreen);
      if (currentIndex >= 0 && currentIndex < FLOW.length - 1) {
        const current = $(`#${state.currentScreen}`);
        const nextBtn = current?.querySelector('.btn-next.visible');
        const isIntro = state.currentScreen === 'intro';
        if (nextBtn || isIntro) navigate(FLOW[currentIndex + 1]);
      }
    }
  }, { passive: true });
}

/* ============================================================
   8. ATMOSFERA — fundo responsivo ao áudio
============================================================ */

function startAtmosphereLoop() {
  const screens = $$('.screen.chapter, #fim');

  function update() {
    if (!state.audioAnalyser || !state.audioData || !state.isPlaying) {
      requestAnimationFrame(update);
      return;
    }

    state.audioAnalyser.getByteFrequencyData(state.audioData);
    const avg = state.audioData.reduce((a, b) => a + b, 0) / state.audioData.length;
    const norm = avg / 255; // 0..1

    screens.forEach(screen => {
      if (!screen.classList.contains('active')) return;
      /* Sutil pulso de opacidade no vinheta */
      const intensity = 0.04 + norm * 0.04;
      screen.style.setProperty('--vinheta-opacity', intensity.toFixed(3));
    });

    requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

/* ============================================================
   9. EFEITO DE ILUMINAÇÃO ATMOSFÉRICA (parallax suave do mouse)
============================================================ */

function setupMouseParallax() {
  let mx = 0.5, my = 0.5;
  let cx = 0.5, cy = 0.5;

  document.addEventListener('mousemove', e => {
    mx = e.clientX / window.innerWidth;
    my = e.clientY / window.innerHeight;
  });

  /* Interpolação suave */
  function loop() {
    cx += (mx - cx) * 0.04;
    cy += (my - cy) * 0.04;

    const active = $('.screen.active');
    if (active) {
      const px = (cx - 0.5) * 12; // máx ±6px
      const py = (cy - 0.5) * 10;
      active.style.backgroundPosition = `calc(50% + ${px}px) calc(50% + ${py}px)`;
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

/* ============================================================
   10. BOOT
============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  initParticleSystems();
  setupNavigation();
  startAtmosphereLoop();
  setupMouseParallax();

  /* Tela de intro visível ao carregar */
  $('#intro').classList.add('active');
});
