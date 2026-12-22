/* Nadav Cohen portfolio. Vanilla JS + GSAP/ScrollTrigger + Lenis (all optional:
   every feature degrades to plain HTML/CSS if a library fails to load). */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const mq = q => window.matchMedia(q);
  const RM = mq('(prefers-reduced-motion: reduce)').matches;
  const FINE = mq('(hover: hover) and (pointer: fine)').matches;
  const RTL = document.documentElement.dir === 'rtl';
  const G = window.gsap, ST = window.ScrollTrigger;
  const hasGSAP = !!(G && ST);
  if (hasGSAP) G.registerPlugin(ST);
  const EASE_OUT = 'expo.out';            // closest GSAP built-in to cubic-bezier(.23,1,.32,1)
  const EASE_IO = 'power3.inOut';

  /* ---------------------------------------------------------------- toast */
  const toastEl = $('[data-toast]');
  let toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  /* --------------------------------------------------------- smooth scroll */
  let lenis = null;
  if (!RM && window.Lenis && hasGSAP) {
    lenis = new window.Lenis({ lerp: 0.14, wheelMultiplier: 1.05, autoRaf: false });
    lenis.on('scroll', ST.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }
  const scrollToY = (y, immediate) => {
    if (lenis) lenis.scrollTo(y, { immediate: !!immediate, force: true });
    else window.scrollTo({ top: y, behavior: immediate || RM ? 'auto' : 'smooth' });
  };
  const scrollToEl = (el, immediate) => {
    const y = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(Math.max(0, y), immediate);
  };
  const lockScroll = on => { if (lenis) on ? lenis.stop() : lenis.start(); };

  // same-page hash links
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname) return;
    const target = url.hash && document.getElementById(url.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(target);
    history.pushState(null, '', url.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  const hero = $('[data-hero]');
  const heroVideo = $('[data-hero-video]');

  /* ------------------------------------------------- bar theme + timecode */
  const bar = $('[data-bar]');
  const tcEl = $('[data-tc]');
  const playhead = $('[data-playhead]');
  const zones = $$('[data-tone]');            // document order: a later scene covers an earlier one
  const pad = n => String(n).padStart(2, '0');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      if (playhead) playhead.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      // 1 frame = 6px of scroll at 25fps: the page is a timeline
      if (tcEl) {
        const f = Math.floor(y / 6), s = Math.floor(f / 25);
        tcEl.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f % 25)}`;
      }
      if (bar) {
        const probe = bar.offsetHeight / 2;
        let z = null;
        for (const el of zones) { const r = el.getBoundingClientRect(); if (r.top <= probe && r.bottom >= probe) z = el; }
        const tone = z && z.toneNow ? z.toneNow : z ? z.dataset.tone : 'light';
        bar.dataset.theme = tone;
        const solid = !!z && 'solid' in z.dataset && !document.body.classList.contains('menu-open');
        if (solid) bar.style.setProperty('--bar-bg', getComputedStyle(z).backgroundColor);
        bar.classList.toggle('is-solid', solid);
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ------------------------------------------------------------------ menu */
  const menu = $('[data-menu]');
  const menuBtn = $('[data-menu-btn]');
  function setInert(on) {
    ['main', '.foot'].forEach(s => { const el = $(s); if (el) el.inert = on; });
  }
  function openMenu() {
    if (!menu) return;
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add('is-open'));
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    setInert(true); lockScroll(true);
    const first = $('a', menu); first && first.focus({ preventScroll: true });
  }
  function closeMenu() {
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    setInert(false); lockScroll(false);
  }
  menuBtn && menuBtn.addEventListener('click', () => menu.classList.contains('is-open') ? (closeMenu(), menuBtn.focus()) : openMenu());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) { closeMenu(); menuBtn.focus(); } });
  mq('(min-width: 900px)').addEventListener('change', e => e.matches && closeMenu());

  /* -------------------------------------------------------- language pref */
  $$('[data-lang-link]').forEach(a => a.addEventListener('click', () => {
    try { localStorage.setItem('lang', a.dataset.langLink); } catch (_) {}
  }));

  /* ------------------------------------------------------------- copy mail */
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    btn.classList.add('is-done');
    toast(btn.dataset.copied);
    setTimeout(() => btn.classList.remove('is-done'), 2200);
  }));
  $$('[data-top]').forEach(b => b.addEventListener('click', () => { scrollToY(0); $('#main').focus({ preventScroll: true }); }));

  /* ---------------------------------------------------- view transitions */
  // Name the clicked project's frame so the browser morphs it into the case page.
  document.addEventListener('click', e => {
    const a = e.target.closest('.pn a');
    if (!a) return;
    const media = a.closest('.pn').querySelector('.pn-media');
    if (media && media.dataset.vt) media.style.viewTransitionName = media.dataset.vt;
  });
  window.addEventListener('pageshow', () => $$('.pn-media').forEach(m => (m.style.viewTransitionName = 'none')));

  /* ===================================================================
     HERO: the reel's colour rings open on the film, then the name rises
     =================================================================== */
  const root = document.documentElement;
  if (hero) initHero();

  function initHero() {
    const inner = $('[data-hero-in]', hero), n1 = $('[data-n1]', hero), n2 = $('[data-n2]', hero), foot = $('[data-hero-fade]', hero);
    if (heroVideo) {
      if (RM) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
      else new IntersectionObserver(([en]) => {
        en.isIntersecting && !document.querySelector('dialog[open]') ? heroVideo.play().catch(() => {}) : heroVideo.pause();
      }).observe(hero);
    }
    if (!hasGSAP || RM) { root.classList.remove('intro'); return; }
    if (root.classList.contains('intro')) {
      const rings = $$('.rings i', hero);
      const done = () => { root.classList.remove('intro'); G.set([inner, n1, n2, foot, bar], { clearProps: 'clipPath,transform,opacity' }); try { sessionStorage.setItem('seen', 1); } catch (_) {} };
      // Lead: rings, one after another, each starting while the last still travels. The film is the last ring.
      G.timeline({ onComplete: done })
        .to(rings[0], { scale: 1, duration: 0.85, ease: 'power3.inOut' }, 0.05)
        .to(rings[1], { scale: 1, duration: 0.85, ease: 'power3.inOut' }, 0.2)
        .fromTo(inner, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.95, ease: 'power3.inOut' }, 0.36)
        .fromTo([n1, n2], { yPercent: 110 }, { yPercent: 0, duration: 0.95, ease: EASE_OUT, stagger: 0.07 }, 0.86)
        .fromTo(foot, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out' }, 1.3)
        .fromTo(bar, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out' }, 1.3);
    }
    // the next scene slides over: the film pushes in, the name lifts away
    G.timeline({ scrollTrigger: { trigger: hero.parentElement, start: 'top top', end: () => `+=${window.innerHeight}`, scrub: true, invalidateOnRefresh: true } })
      .to(heroVideo, { scale: 1.12, ease: 'none' }, 0)
      .to($('.hero-content', hero), { yPercent: -18, ease: 'none' }, 0);
  }

  function lazyVideo(v) { if (v && !v.src && v.dataset.src) v.src = v.dataset.src; return v; }

  /* ===================================================================
     STATEMENT: words fill in as you read down
     =================================================================== */
  const say = $('[data-say]');
  if (say && hasGSAP && !RM) {
    const parts = $$('.sw,.chip', say);
    G.timeline({ scrollTrigger: { trigger: say, start: 'top 82%', end: 'bottom 62%', scrub: 0.3 } })
      .fromTo(parts, { opacity: (i, el) => el.classList.contains('chip') ? 0 : 0.14 }, { opacity: 1, ease: 'none', duration: 0.5, stagger: 0.22 }, 0)
      .fromTo($$('.chip', say), { scale: 0.4 }, { scale: 1, ease: 'back.out(1.6)', duration: 0.9, stagger: 0.9 }, 0.4);
  }

  /* ===================================================================
     WORK: native sticky scenes. Scrolling is never captured; each scene
     slides over the last one, which sinks back and dims.
     =================================================================== */
  const stack = $('[data-stack]');
  if (stack) initStack();
  function initStack() {
    const pns = $$('[data-pn]', stack);
    const inn = pns.map(p => $('.pn-in', p));
    const vids = pns.map(p => $('video', p));
    const dims = inn.map(n => { const i = document.createElement('i'); i.className = 'pn-dim'; n.append(i); return i; });
    const titles = pns.map(p => $('.pn-title a', p));
    const topOf = i => stack.getBoundingClientRect().top + window.scrollY + i * pns[0].offsetHeight;
    pns.forEach((p, i) => p.addEventListener('focusin', () => {
      const y = topOf(i); if (Math.abs(window.scrollY - y) > 4 && p.matches(':has(:focus-visible)')) scrollToY(y);
    }));
    if (RM) return;
    let playing = -1;
    const setPlay = k => {
      if (k === playing) return;
      if (vids[playing]) vids[playing].pause();
      playing = k;
      const v = vids[k];
      if (v) { lazyVideo(v); v.play().then(() => v.classList.add('is-on')).catch(() => {}); }
      if (vids[k + 1]) lazyVideo(vids[k + 1]);
    };
    const upd = () => {
      const h = pns[0].offsetHeight, y = window.scrollY - (stack.getBoundingClientRect().top + window.scrollY), p = y / h;
      setPlay(p > -0.75 && p < pns.length - 0.2 ? Math.max(0, Math.min(pns.length - 1, Math.round(p + 0.15))) : -1);
      for (let i = 0; i < pns.length; i++) {
        const c = i < pns.length - 1 ? Math.max(0, Math.min(1, p - i)) : 0;       // how far the next scene covers this one
        const e = Math.max(0, Math.min(1, i - p));                                 // how far this one still has to travel in
        inn[i].style.transform = c ? `scale(${1 - c * 0.08})` : '';
        dims[i].style.opacity = c * 0.6;
        titles[i].style.transform = e ? `translate3d(0,${e * 38}%,0)` : '';
      }
    };
    if (hasGSAP) ST.create({ trigger: stack, start: 'top bottom', end: 'bottom top', onUpdate: upd, onToggle: upd, onRefresh: upd });
    else window.addEventListener('scroll', upd, { passive: true });
    upd();
  }

  /* autoplay muted loops only while on screen */
  if (!RM) {
    const vio = new IntersectionObserver(es => es.forEach(en => {
      const v = en.target;
      if (en.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('is-on')).catch(() => {}); }
      else { v.pause(); }
    }), { threshold: 0.35 });
    $$('video[data-autoplay-view]').forEach(v => vio.observe(v));
  }

  /* ===================================================================
     One entrance per section: the headline rises. Everything else is there.
     =================================================================== */
  if (hasGSAP && !RM) {
    $$('.sec-title,.mika-title').forEach(t => G.fromTo($$('.ln-in', t), { yPercent: 108 }, { yPercent: 0, duration: 1, ease: EASE_OUT, scrollTrigger: { trigger: t, start: 'top 90%', once: true } }));
    // photographs open like a shutter
    $$('.ph-grid .ph-btn').forEach(btn => {
      const img = $('img', btn);
      G.timeline({ scrollTrigger: { trigger: btn, start: 'top 88%', once: true } })
        .fromTo(btn, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
        .fromTo(img, { scale: 1.16 }, { scale: 1, duration: 1.5, ease: EASE_OUT, clearProps: 'transform' }, 0);
    });
    const mm = G.matchMedia();
    // phones ride at different speeds
    mm.add('(min-width: 900px)', () => {
      $$('[data-drift]').forEach((el, i) => G.fromTo(el, { y: [60, 170, 110][i % 3] }, { y: [-30, -80, 0][i % 3], ease: 'none', scrollTrigger: { trigger: '.app-row', start: 'top bottom', end: 'bottom top', scrub: true } }));
    });
    // Mika's covers travel sideways with the page
    const sl = $('[data-slide]');
    if (sl) G.fromTo(sl, { x: 0 }, { x: () => (RTL ? 1 : -1) * Math.max(0, sl.offsetWidth - window.innerWidth + 24), ease: 'none', scrollTrigger: { trigger: sl, start: 'top 88%', end: 'bottom 4%', scrub: true, invalidateOnRefresh: true } });
    // the red dot of the logo grows into the last scene
    const ct = $('[data-contact]'), dot = $('[data-dot]');
    if (ct && dot && document.body.classList.contains('page-home')) {
      G.fromTo(dot, { scale: 0.012 }, { scale: 1, ease: 'power2.in', scrollTrigger: { trigger: ct, start: 'top 70%', end: 'top 2%', scrub: true, onUpdate: s => { ct.toneNow = s.progress > 0.8 ? 'light' : 'dark'; onScroll(); } } });
      G.fromTo($$('.ct-title .ln-in', ct), { yPercent: 108 }, { yPercent: 0, duration: 0.9, ease: EASE_OUT, stagger: 0.09, scrollTrigger: { trigger: ct, start: 'top 34%', toggleActions: 'play none none reverse' } });
    }
  }

  /* ===================================================================
     LIGHTBOX
     =================================================================== */
  const lb = $('[data-lightbox]');
  if (lb) initLightbox();
  function initLightbox() {
    const img = $('[data-lb-img]', lb), cap = $('[data-lb-cap]', lb), count = $('[data-lb-count]', lb);
    let group = [], idx = 0;
    function show(i, dir = 0) {
      idx = (i + group.length) % group.length;
      const b = group[idx];
      const apply = () => {
        img.src = b.dataset.full; img.alt = b.dataset.cap || ''; cap.textContent = b.dataset.cap || '';
        count.textContent = `${idx + 1} / ${group.length}`;
      };
      if (!dir || RM) { apply(); return; }
      img.style.setProperty('--sx', `${(RTL ? -dir : dir) * -24}px`);
      img.classList.add('is-swap');
      setTimeout(() => {
        apply();
        img.style.setProperty('--sx', `${(RTL ? -dir : dir) * 24}px`);
        const done = () => requestAnimationFrame(() => img.classList.remove('is-swap'));
        img.complete ? done() : img.addEventListener('load', done, { once: true });
      }, 180);
    }
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-lb-open]');
      if (!b) return;
      const g = b.closest('[data-gallery]');
      group = g ? $$('[data-lb-open]', g) : [b];
      show(group.indexOf(b));
      $('[data-lb-prev]', lb).hidden = $('[data-lb-next]', lb).hidden = group.length < 2;
      lb.showModal(); lockScroll(true);
    });
    $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
    $('[data-lb-prev]', lb).addEventListener('click', () => show(idx - 1, -1));
    $('[data-lb-next]', lb).addEventListener('click', () => show(idx + 1, 1));
    lb.addEventListener('close', () => lockScroll(false));
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => {
      if (group.length < 2) return;
      // arrows follow reading direction: in Hebrew, left is "next"
      if (e.key === 'ArrowRight') show(idx + (RTL ? -1 : 1), RTL ? -1 : 1);
      if (e.key === 'ArrowLeft') show(idx + (RTL ? 1 : -1), RTL ? 1 : -1);
    });
    let sx = null;
    img.addEventListener('pointerdown', e => { sx = e.clientX; });
    img.addEventListener('pointerup', e => {
      if (sx == null || group.length < 2) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) < 50) return;
      const forward = RTL ? dx > 0 : dx < 0;
      show(idx + (forward ? 1 : -1), forward ? 1 : -1);
    });
  }

  /* ===================================================================
     PLAYER: fullscreen, custom controls, keyboard
     =================================================================== */
  const pl = $('[data-player]');
  if (pl) initPlayer();
  function initPlayer() {
    const v = $('[data-player-video]', pl);
    const tgl = $('[data-pl-toggle]', pl), big = $('[data-pl-toggle-big]', pl);
    const seek = $('[data-pl-seek]', pl), time = $('[data-pl-time]', pl), dur = $('[data-pl-dur]', pl);
    const mute = $('[data-pl-mute]', pl), fs = $('[data-pl-fs]', pl), title = $('[data-player-title]', pl);
    const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };
    let idle, seeking = false;
    const sync = () => {
      const playing = !v.paused && !v.ended;
      pl.classList.toggle('is-playing', playing);
      tgl.setAttribute('aria-label', playing ? tgl.dataset.lPause : tgl.dataset.lPlay);
      pl.classList.toggle('is-muted', v.muted);
      mute.setAttribute('aria-label', v.muted ? mute.dataset.lUnmute : mute.dataset.lMute);
    };
    const progress = () => {
      if (!seeking && v.duration) { seek.value = Math.round((v.currentTime / v.duration) * 1000); }
      seek.style.setProperty('--p', `${seek.value / 10}%`);
      time.textContent = fmt(v.currentTime);
    };
    const wake = () => {
      pl.classList.remove('is-idle'); clearTimeout(idle);
      idle = setTimeout(() => { if (!v.paused) pl.classList.add('is-idle'); }, 2600);
    };
    const toggle = () => (v.paused || v.ended ? v.play() : v.pause());
    function open(btn) {
      v.src = btn.dataset.src; v.poster = btn.dataset.poster || '';
      title.textContent = btn.dataset.title || '';
      seek.value = 0; progress();
      pl.showModal(); lockScroll(true);
      heroVideo && heroVideo.pause();
      v.play().catch(() => sync());
      wake();
    }
    document.addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) open(b); });
    /* deep link from the CV: /#showreel opens the reel straight away */
    const deep = () => { const b = location.hash === '#showreel' && !pl.open && $('.hero-cta [data-play]'); if (b) open(b); };
    window.addEventListener('load', deep); window.addEventListener('hashchange', deep);
    [tgl, big].forEach(b => b.addEventListener('click', toggle));
    $('.player-stage', pl).addEventListener('click', e => { if (e.target === v) toggle(); });
    mute.addEventListener('click', () => { v.muted = !v.muted; sync(); });
    fs.addEventListener('click', () => {
      const el = $('.player-stage', pl);
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    });
    seek.addEventListener('input', () => { seeking = true; if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; progress(); });
    seek.addEventListener('change', () => { seeking = false; });
    v.addEventListener('timeupdate', progress);
    v.addEventListener('loadedmetadata', () => { dur.textContent = fmt(v.duration); });
    ['play', 'pause', 'ended', 'volumechange'].forEach(ev => v.addEventListener(ev, () => { sync(); wake(); }));
    pl.addEventListener('pointermove', wake);
    pl.addEventListener('keydown', e => {
      wake();
      if (e.target === seek && /Arrow/.test(e.key)) return;
      if (e.key === ' ' || e.key === 'k') { if (e.target.tagName !== 'BUTTON' || e.key === 'k') { e.preventDefault(); toggle(); } }
      else if (e.key === 'ArrowRight') { v.currentTime = Math.min(v.duration || 0, v.currentTime + 5); }
      else if (e.key === 'ArrowLeft') { v.currentTime = Math.max(0, v.currentTime - 5); }
      else if (e.key === 'm') { v.muted = !v.muted; }
      else if (e.key === 'f') { fs.click(); }
    });
    $('[data-player-close]', pl).addEventListener('click', () => pl.close());
    pl.addEventListener('close', () => {
      v.pause(); v.removeAttribute('src'); v.load();
      pl.classList.remove('is-playing', 'is-idle'); clearTimeout(idle);
      lockScroll(false);
      if (heroVideo && !RM) heroVideo.play().catch(() => {});
    });
  }

  /* ------------------------------------------------ hash after pin setup */
  window.addEventListener('load', () => {
    if (hasGSAP) ST.refresh();
    if (location.hash) {
      const t = document.getElementById(location.hash.slice(1));
      if (t) requestAnimationFrame(() => scrollToEl(t, true));
    }
  });
})();
