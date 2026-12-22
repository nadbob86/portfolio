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
    lenis = new window.Lenis({ duration: 1.1, easing: t => 1 - Math.pow(1 - t, 4), autoRaf: false });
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
  const darks = $$('section.dark, footer.dark');
  const pad = n => String(n).padStart(2, '0');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      // 1 frame = 6px of scroll at 25fps: the page is a timeline
      if (tcEl) {
        const f = Math.floor(y / 6), s = Math.floor(f / 25);
        tcEl.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f % 25)}`;
      }
      if (bar) {
        const probe = bar.offsetHeight / 2;
        const dark = darks.some(s => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; });
        bar.dataset.theme = dark ? 'dark' : 'light';
        // solid backing once content can pass under the bar (not over the hero or the pinned stage)
        const stageOn = !!document.querySelector('.work.is-stage') && (() => { const r = document.querySelector('[data-stage]').getBoundingClientRect(); return r.top <= 1 && r.bottom >= window.innerHeight - 1; })();
        const heroR = hero ? hero.getBoundingClientRect() : null;
        bar.classList.toggle('is-solid', !stageOn && !(heroR && heroR.bottom > probe * 2) && !document.body.classList.contains('menu-open'));
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------------ full song list (small screens) */
  const songsMore = $('[data-songs-more]');
  if (songsMore) songsMore.addEventListener('click', () => {
    const list = document.getElementById('songs');
    list.classList.add('is-all');
    const next = $$('a', list)[6]; next && next.focus({ preventScroll: true });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });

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
    const a = e.target.closest('.w-item a');
    if (!a) return;
    const media = a.closest('.w-item').querySelector('.w-media');
    if (media && media.dataset.vt) media.style.viewTransitionName = media.dataset.vt;
  });
  window.addEventListener('pageshow', () => $$('.w-media').forEach(m => (m.style.viewTransitionName = 'none')));

  /* ===================================================================
     HERO: projector shutter opens to 2.39:1, scroll opens it to full frame
     =================================================================== */
  if (hero) initHero();

  function cornerSet(vf) {
    return { tl: $('.vf-tl', vf), tr: $('.vf-tr', vf), bl: $('.vf-bl', vf), br: $('.vf-br', vf), label: $('.vf-ratio', vf) };
  }
  // place 4 corner marks around rect r (px, relative to container). o = outset
  function placeCorners(c, r, o = 12) {
    const s = c.tl.offsetWidth || 24;
    const L = r.x - o, T = r.y - o, R = r.x + r.w + o - s, B = r.y + r.h + o - s;
    c.tl.style.transform = `translate3d(${L}px,${T}px,0)`;
    c.tr.style.transform = `translate3d(${R}px,${T}px,0)`;
    c.bl.style.transform = `translate3d(${L}px,${B}px,0)`;
    c.br.style.transform = `translate3d(${R}px,${B}px,0)`;
    if (c.label) c.label.style.transform = `translate3d(${r.x + r.w - (c.label.offsetWidth || 40)}px,${r.y + r.h + o + 10}px,0)`;
  }

  function initHero() {
    const gate = $('[data-gate]', hero);
    const name = $('.hn-in', hero);
    const fades = $$('[data-hero-fade], .hero-vf', hero);
    // pause the loop when it can't be seen (saves battery and decode)
    if (heroVideo) {
      if (RM) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
      new IntersectionObserver(([en]) => {
        if (RM) return;
        en.isIntersecting && !document.querySelector('dialog[open]') ? heroVideo.play().catch(() => {}) : heroVideo.pause();
      }).observe(hero);
    }
    if (!hasGSAP || RM) { hero.removeAttribute('data-intro'); return; }
    hero.setAttribute('data-intro', '');
    // Lead: the projector shutter opens from a line to the full frame.
    // Support: the name rises out of its mask. Decoration: roles, reel button and corners fade.
    const tl = G.timeline({ delay: 0.1 });
    tl.fromTo(gate, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
      .fromTo(name, { yPercent: 105, y: 0 }, { yPercent: 0, y: 0, duration: 1.05, ease: EASE_OUT }, 0.45)
      .fromTo(fades, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.out' }, 0.95);
    hero.removeAttribute('data-intro');
    // scroll: the picture drifts slower than the page, the type lifts away
    G.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
      .to(heroVideo, { yPercent: 18, scale: 1.06, ease: 'none' }, 0)
      .to($('.hero-content', hero), { yPercent: -25, opacity: 0.2, ease: 'none' }, 0);
  }

  /* ===================================================================
     SELECTED WORK: the viewfinder morphs to each project's native ratio
     =================================================================== */
  const work = $('[data-work]');
  if (work) initWork();

  function lazyVideo(v) {
    if (v && !v.src && v.dataset.src) v.src = v.dataset.src;
    return v;
  }
  function playPreview(item, on) {
    const v = item && $('.w-video', item);
    if (!v || RM) return;
    if (on) { lazyVideo(v); v.play().then(() => v.classList.add('is-on')).catch(() => {}); }
    else { v.pause(); v.classList.remove('is-on'); }
  }

  function initWork() {
    const items = $$('[data-w-item]', work);
    const stage = $('[data-stage]', work);
    const vf = $('[data-stage-vf]', work);
    const rail = $('[data-stage-rail]', work);
    const railBtns = $$('button', rail);
    const labelEl = $('[data-stage-ratio]', work);

    // list mode (mobile / reduced motion): previews play while mostly in view
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (work.classList.contains('is-stage')) return;
      playPreview(en.target, en.intersectionRatio > 0.6);
    }), { threshold: [0, 0.6] });
    items.forEach(it => io.observe(it));

    if (!hasGSAP || RM) return;
    const mm = G.matchMedia();
    mm.add('(min-width: 900px)', () => {
      work.classList.add('is-stage');
      rail.hidden = false;
      vf.classList.add('vf-live');
      const c = cornerSet(vf);
      const N = items.length;
      let cur = -1, st;

      const rectOf = it => { const m = $('.w-media', it); return { x: m.offsetLeft, y: m.offsetTop, w: m.offsetWidth, h: m.offsetHeight }; };
      const cornerState = { x: 0, y: 0, w: 0, h: 0 };
      const drawCorners = () => placeCorners(c, cornerState, 14);

      function activate(i, animate = true) {
        if (i === cur) return;
        const prev = items[cur], next = items[i];
        const dir = i > cur ? 1 : -1;
        items.forEach(it => it.classList.remove('is-active'));
        next.classList.add('is-active');
        railBtns.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
        const target = rectOf(next);
        const nText = $$('.badge, .w-title, .w-lede, .w-meta, .w-cta', next);
        const nMedia = $('.w-media', next);
        labelEl.textContent = next.dataset.ratioLabel;
        if (!animate) {
          Object.assign(cornerState, target); drawCorners();
          G.set(nText, { clearProps: 'all' }); G.set(nMedia, { clearProps: 'all' });
          cur = i; playPreview(next, true);
          return;
        }
        // Lead: the frame. Corners travel to the new ratio while the picture resolves inside.
        G.killTweensOf(cornerState);
        G.to(cornerState, { ...target, duration: 0.8, ease: EASE_IO, onUpdate: drawCorners });
        G.fromTo(labelEl, { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.45, ease: 'power1.out' });
        G.killTweensOf([nMedia, ...nText]);
        G.fromTo(nMedia, { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.9, ease: EASE_OUT, delay: 0.12, clearProps: 'transform' });
        // Support: title first, lede and meta overlap behind it with shrinking gaps
        const delays = [0.18, 0.18, 0.28, 0.34, 0.38];
        nText.forEach((el, k) => G.fromTo(el, { opacity: 0, y: 34 * dir }, { opacity: 1, y: 0, duration: 0.75, ease: EASE_OUT, delay: delays[k] || 0.38 }));
        if (prev) {
          prev.classList.add('is-leaving');
          const pText = $$('.badge, .w-title, .w-lede, .w-meta, .w-cta', prev);
          const pMedia = $('.w-media', prev);
          G.killTweensOf([pMedia, ...pText]);
          // exits: simultaneous, shorter, no stagger
          G.to(pText, { opacity: 0, y: -24 * dir, duration: 0.3, ease: 'power2.in' });
          G.to(pMedia, { opacity: 0, duration: 0.45, ease: 'power1.in', onComplete: () => { prev.classList.remove('is-leaving'); G.set([pMedia, ...pText], { clearProps: 'all' }); if (!prev.classList.contains('is-active')) G.set([pMedia, ...pText], { opacity: 0 }); } });
          playPreview(prev, false);
        }
        playPreview(next, true);
        cur = i;
      }

      st = ST.create({
        trigger: stage, start: 'top top', end: () => `+=${(N - 1) * window.innerHeight * 0.85}`,
        pin: true, anticipatePin: 1, invalidateOnRefresh: true,
        snap: { snapTo: 1 / (N - 1), duration: { min: 0.25, max: 0.6 }, delay: 0.08, ease: 'power2.inOut' },
        onUpdate: self => activate(Math.round(self.progress * (N - 1))),
        onRefresh: () => { if (cur >= 0) { Object.assign(cornerState, rectOf(items[cur])); drawCorners(); } },
        onToggle: self => { if (!self.isActive) playPreview(items[cur], false); else playPreview(items[cur], true); }
      });
      activate(0, false);

      const goTo = i => scrollToY(st.start + (st.end - st.start) * (i / (N - 1)));
      railBtns.forEach((b, i) => b.addEventListener('click', () => goTo(i)));
      // keyboard: focusing a title link brings its frame up
      items.forEach((it, i) => it.addEventListener('focusin', () => { if (i !== cur) { goTo(i); activate(i); } }));

      return () => {
        work.classList.remove('is-stage');
        rail.hidden = true;
        vf.classList.remove('vf-live');
        items.forEach(it => { it.classList.remove('is-active', 'is-leaving'); playPreview(it, false); });
        G.set($$('.w-media, .badge, .w-title, .w-lede, .w-meta, .w-cta', work), { clearProps: 'all' });
      };
    });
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
     INDEX: filters + cursor-following preview
     =================================================================== */
  const ixList = $('[data-ix-list]');
  if (ixList) initIndex();

  function initIndex() {
    const btns = $$('[data-filter]');
    const items = $$('.ix-item', ixList);
    btns.forEach(b => b.addEventListener('click', () => {
      const key = b.dataset.filter;
      btns.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      items.forEach(it => {
        const show = key === 'all' || it.dataset.filterKey === key;
        const was = !it.hidden;
        it.hidden = !show;
        if (show && !was && hasGSAP && !RM) G.fromTo(it, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' });
      });
    }));

    if (!FINE) return;
    const pv = $('[data-ix-preview]');
    const box = $('.ix-pv-in', pv);
    const cache = new Map();
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false;
    const loop = () => {
      x += (tx - x) * (RM ? 1 : 0.16); y += (ty - y) * (RM ? 1 : 0.16);
      pv.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      raf = on || Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    function content(row) {
      if (cache.has(row)) return cache.get(row);
      const frag = document.createElement('div');
      frag.style.cssText = 'position:absolute;inset:0';
      const img = new Image(); img.src = row.dataset.pvImg; img.alt = ''; img.decoding = 'async';
      frag.append(img);
      if (row.dataset.pvVideo && !RM) {
        const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: row.dataset.pvVideo });
        v.setAttribute('muted', ''); frag.append(v);
      }
      cache.set(row, frag);
      return frag;
    }
    $$('.ix-row[data-pv-img]', ixList).forEach(row => {
      row.addEventListener('pointerenter', e => {
        box.style.setProperty('--pv-r', row.dataset.pvRatio);
        box.replaceChildren(content(row));
        const v = $('video', box); v && v.play().catch(() => {});
        if (!on) { x = tx = e.clientX; y = ty = e.clientY; }
        on = true; pv.style.opacity = 1; pv.classList.add('is-on');
        if (!raf) raf = requestAnimationFrame(loop);
      });
      row.addEventListener('pointerleave', () => {
        on = false; pv.style.opacity = 0; pv.classList.remove('is-on');
        const v = $('video', box); v && v.pause();
      });
    });
    window.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (on && !raf) raf = requestAnimationFrame(loop); }, { passive: true });
    pv.style.transition = 'opacity 200ms ease';
  }

  /* ===================================================================
     PHOTO reveals: one orchestrated wipe per frame as it enters
     =================================================================== */
  if (hasGSAP && !RM) {
    $$('.ph-grid .ph-btn, .cg-grid .ph-btn').forEach(btn => {
      const img = $('img', btn);
      G.timeline({ scrollTrigger: { trigger: btn, start: 'top 88%', once: true } })
        .fromTo(btn, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
        .fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.6, ease: EASE_OUT, clearProps: 'transform' }, 0);
    });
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
