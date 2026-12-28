(() => {
  'use strict';

  const FORM_ENDPOINT = 'https://contact.rakeshpatpalli.com';
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE_POINTER = window.matchMedia('(pointer: fine)').matches;

  // ── Theme Toggle (Clear Dark ↔ Clear Ice Light) ────────────────────────

  const THEME_KEY = 'rp_glass_theme';

  function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', next === 'light' ? '#e7eff8' : '#050a14');
    }
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  function initTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') {
        applyTheme(saved);
      }
    } catch {
      // Default remains dark
    }

    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', () => {
      applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark');
    });
  }

  // ── Living Liquid-Light Atmospheric Canvas ─────────────────────────────

  function initAmbientCanvas() {
    const canvas = document.getElementById('ambient-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let pointerX = 0.5;
    let pointerY = 0.35;
    let targetX = 0.5;
    let targetY = 0.35;

    const orbs = [
      { bx: 0.18, by: 0.22, r: 0.44, speed: 0.00018, phase: 0.2, dark: [30, 96, 198, 0.58], light: [108, 178, 255, 0.52] },
      { bx: 0.82, by: 0.18, r: 0.42, speed: 0.00014, phase: 1.9, dark: [34, 168, 206, 0.44], light: [120, 214, 240, 0.48] },
      { bx: 0.55, by: 0.68, r: 0.48, speed: 0.00012, phase: 3.4, dark: [22, 68, 152, 0.54], light: [176, 210, 250, 0.58] },
      { bx: 0.16, by: 0.84, r: 0.38, speed: 0.00016, phase: 4.8, dark: [120, 182, 232, 0.24], light: [255, 255, 255, 0.78] },
      { bx: 0.88, by: 0.82, r: 0.36, speed: 0.00015, phase: 0.8, dark: [44, 128, 188, 0.34], light: [152, 202, 252, 0.44] },
    ];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame(t) {
      const isLight = getCurrentTheme() === 'light';
      pointerX += (targetX - pointerX) * 0.035;
      pointerY += (targetY - pointerY) * 0.035;

      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      if (isLight) {
        bgGrad.addColorStop(0, '#eaf2fc');
        bgGrad.addColorStop(0.5, '#dce9f8');
        bgGrad.addColorStop(1, '#e8f1fb');
      } else {
        bgGrad.addColorStop(0, '#040914');
        bgGrad.addColorStop(0.5, '#071225');
        bgGrad.addColorStop(1, '#050c19');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const minDim = Math.max(width, height);
      const pxShift = (pointerX - 0.5) * 48;
      const pyShift = (pointerY - 0.5) * 36;

      orbs.forEach((orb, idx) => {
        const driftX = Math.sin(t * orb.speed + orb.phase) * width * 0.08;
        const driftY = Math.cos(t * orb.speed * 0.85 + orb.phase * 1.2) * height * 0.07;
        const depth = (idx % 3 + 1) * 0.35;
        const cx = orb.bx * width + driftX + pxShift * depth;
        const cy = orb.by * height + driftY + pyShift * depth;
        const radius = orb.r * minDim;
        const [r, g, b, a] = isLight ? orb.light : orb.dark;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${a})`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(a * 0.34).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      });
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (FINE_POINTER && !REDUCED_MOTION) {
      window.addEventListener(
        'pointermove',
        (event) => {
          targetX = event.clientX / Math.max(width, 1);
          targetY = event.clientY / Math.max(height, 1);
        },
        { passive: true }
      );
    }

    if (REDUCED_MOTION) {
      drawFrame(0);
      const observer = new MutationObserver(() => drawFrame(0));
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      return;
    }

    function loop(ts) {
      drawFrame(ts);
      window.requestAnimationFrame(loop);
    }
    window.requestAnimationFrame(loop);
  }

  // ── Signature Visual: Live MCP Optical Flow & Guardrail Visualizer ─────

  const MCP_MODES = {
    query: {
      caption: 'Clean query · Validated SELECT · Verified count returned',
      pill: 'PASS',
      announce: 'Query mode: clean read-only request verified and answered.',
    },
    clarify: {
      caption: 'Ambiguous term · Paused · Asks to clarify',
      pill: 'CLARIFY',
      announce: 'Clarify mode: ambiguous request paused at semantic layer before touching data.',
    },
    guard: {
      caption: 'Blocked write · Stopped at protocol boundary · 0 DB calls',
      pill: 'BLOCKED',
      announce: 'Guard mode: write attempt deflected at read-only shield with zero database calls.',
    },
  };

  function initMcpVisualizer() {
    const stage = document.getElementById('system');
    const canvas = document.getElementById('mcp-canvas');
    const tabs = Array.from(document.querySelectorAll('[data-mode-tab]'));
    const captionBar = document.getElementById('mcp-caption-bar');
    const captionText = document.getElementById('mcp-caption-text');
    const captionPill = document.getElementById('mcp-caption-pill');
    const announcer = document.getElementById('mcp-announcer');

    if (!stage || !canvas || !tabs.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let mode = 'query';
    let width = 0;
    let height = 0;
    const packets = [];
    const ripples = [];
    let spawnClock = 0;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function evalBezier(p0, p1, p2, p3, t) {
      const u = 1 - t;
      return {
        x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
      };
    }

    function getGeometry() {
      const compact = width <= 520;
      const lx = compact ? width * 0.16 : width * 0.13;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const rx = compact ? width * 0.85 : width * 0.87;
      const ringR = compact ? 42 : 62;
      const inputs = [
        { x: lx, y: height * (compact ? 0.22 : 0.24) },
        { x: lx, y: height * 0.5 },
        { x: lx, y: height * (compact ? 0.78 : 0.76) },
      ];
      return {
        inputs,
        core: { x: cx, y: cy, r: ringR },
        data: { x: rx, y: cy },
      };
    }

    function spawnPacket(laneOverride) {
      const lane = typeof laneOverride === 'number' ? laneOverride : Math.floor(Math.random() * 3);
      packets.push({
        lane,
        t: 0,
        speed: mode === 'guard' ? 0.0155 : 0.0115 + Math.random() * 0.003,
        phase: 'in', // 'in' -> 'out' or 'return'
        kind: mode,
        hold: 0,
      });
    }

    function drawCurves(g, isLight) {
      const baseStroke = isLight ? 'rgba(18, 68, 128, 0.24)' : 'rgba(170, 214, 255, 0.2)';
      ctx.lineWidth = 1.4;

      // Input -> Core curves
      g.inputs.forEach((pt) => {
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.bezierCurveTo(
          pt.x + (g.core.x - pt.x) * 0.52,
          pt.y,
          g.core.x - (g.core.x - pt.x) * 0.42,
          g.core.y,
          g.core.x,
          g.core.y
        );
        ctx.strokeStyle = baseStroke;
        ctx.stroke();
      });

      // Core -> Enterprise Data curve
      ctx.beginPath();
      ctx.moveTo(g.core.x, g.core.y);
      ctx.lineTo(g.data.x, g.data.y);
      ctx.strokeStyle =
        mode === 'guard'
          ? isLight
            ? 'rgba(179, 50, 36, 0.16)'
            : 'rgba(255, 156, 142, 0.18)'
          : baseStroke;
      ctx.stroke();
    }

    function drawCoreRings(g, ts, isLight) {
      const accent =
        mode === 'guard'
          ? isLight
            ? '179, 50, 36'
            : '255, 156, 142'
          : mode === 'clarify'
            ? isLight
              ? '154, 96, 14'
              : '243, 201, 139'
            : isLight
              ? '15, 98, 181'
              : '114, 225, 242';

      // Outer dashed rotating ring
      const compactRing = width <= 520;
      ctx.save();
      ctx.translate(g.core.x, g.core.y);
      ctx.rotate(ts * (mode === 'guard' ? -0.0005 : 0.00045));
      ctx.beginPath();
      ctx.arc(0, 0, g.core.r + (compactRing ? 7 : 12), 0, Math.PI * 2);
      ctx.setLineDash([7, 9]);
      ctx.strokeStyle = `rgba(${accent}, ${isLight ? 0.46 : 0.48})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      // Secondary breathing optical halo
      const breath = 1 + Math.sin(ts * 0.0022) * 0.06;
      ctx.beginPath();
      ctx.arc(g.core.x, g.core.y, g.core.r * breath + 2, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${accent}, ${isLight ? 0.28 : 0.26})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function drawPacketDot(x, y, rgb, alpha, radius) {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.4);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(0.35, `rgba(${rgb}, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2.2, radius * 0.65), 0, Math.PI * 2);
      ctx.fill();
    }

    function render(ts, advance) {
      ctx.clearRect(0, 0, width, height);
      const isLight = getCurrentTheme() === 'light';
      const g = getGeometry();

      drawCurves(g, isLight);
      drawCoreRings(g, ts, isLight);

      if (advance) {
        spawnClock += 1;
        const interval = mode === 'guard' ? 56 : 44;
        if (spawnClock >= interval) {
          spawnClock = 0;
          spawnPacket();
        }
      }

      // Draw & update ripples
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const rp = ripples[i];
        if (advance) {
          rp.r += rp.speed;
          rp.alpha -= rp.fade;
        }
        if (rp.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rp.rgb}, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = rp.lw;
        ctx.stroke();
      }

      // Draw & update packets
      for (let i = packets.length - 1; i >= 0; i -= 1) {
        const p = packets[i];
        const start = g.inputs[p.lane];
        const cp1 = { x: start.x + (g.core.x - start.x) * 0.52, y: start.y };
        const cp2 = { x: g.core.x - (g.core.x - start.x) * 0.42, y: g.core.y };

        const rgb =
          p.kind === 'guard'
            ? isLight
              ? '179, 50, 36'
              : '255, 138, 122'
            : p.kind === 'clarify'
              ? isLight
                ? '168, 102, 12'
                : '245, 206, 138'
              : isLight
                ? '15, 98, 181'
                : '114, 225, 242';

        let pos;
        if (p.phase === 'in') {
          if (advance) p.t += p.speed;
          const stopT = p.kind === 'guard' ? 0.69 : 0.98;
          pos = evalBezier(start, cp1, cp2, g.core, Math.min(p.t, 1));
          drawPacketDot(pos.x, pos.y, rgb, 0.95, 4.5);

          if (p.t >= stopT) {
            if (p.kind === 'guard') {
              ripples.push({ x: pos.x, y: pos.y, r: 6, speed: 1.5, alpha: 0.92, fade: 0.028, lw: 2.2, rgb });
              packets.splice(i, 1);
            } else if (p.kind === 'clarify') {
              ripples.push({ x: g.core.x, y: g.core.y, r: g.core.r * 0.85, speed: 1.15, alpha: 0.78, fade: 0.022, lw: 1.8, rgb });
              p.phase = 'return';
              p.t = 0.92;
            } else {
              p.phase = 'out';
              p.t = 0;
              ripples.push({ x: g.core.x, y: g.core.y, r: g.core.r * 0.88, speed: 1.0, alpha: 0.55, fade: 0.02, lw: 1.4, rgb });
            }
          }
        } else if (p.phase === 'out') {
          if (advance) p.t += p.speed * 1.18;
          const x = g.core.x + (g.data.x - g.core.x) * p.t;
          const y = g.core.y;
          drawPacketDot(x, y, rgb, Math.max(0, 1 - p.t * 0.2), 4.6);
          if (p.t >= 1) {
            ripples.push({ x: g.data.x, y: g.data.y, r: 10, speed: 0.9, alpha: 0.5, fade: 0.022, lw: 1.3, rgb });
            packets.splice(i, 1);
          }
        } else if (p.phase === 'return') {
          if (advance) p.t -= p.speed * 0.95;
          pos = evalBezier(start, cp1, cp2, g.core, Math.max(p.t, 0));
          drawPacketDot(pos.x, pos.y, rgb, 0.88, 4.0);
          if (p.t <= 0) {
            packets.splice(i, 1);
          }
        }
      }
    }

    function setMode(nextMode, tabEl, moveFocus) {
      if (!MCP_MODES[nextMode]) return;
      mode = nextMode;
      stage.setAttribute('data-mode', nextMode);
      const info = MCP_MODES[nextMode];
      captionText.textContent = info.caption;
      captionPill.textContent = info.pill;
      captionBar.setAttribute('aria-labelledby', tabEl.id);
      if (announcer) announcer.textContent = info.announce;

      tabs.forEach((btn) => {
        const selected = btn === tabEl;
        btn.setAttribute('aria-selected', String(selected));
        btn.setAttribute('tabindex', selected ? '0' : '-1');
      });
      if (moveFocus) tabEl.focus();

      // Immediate responsive feedback burst
      packets.length = 0;
      ripples.length = 0;
      spawnPacket(0);
      spawnPacket(1);
      spawnPacket(2);
      if (REDUCED_MOTION) {
        packets.forEach((p, idx) => {
          p.t = idx === 1 ? 0.52 : 0.3;
        });
        render(0, false);
      }
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => setMode(tab.getAttribute('data-mode-tab'), tab, false));
      tab.addEventListener('keydown', (event) => {
        let next = -1;
        if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next < 0) return;
        event.preventDefault();
        setMode(tabs[next].getAttribute('data-mode-tab'), tabs[next], true);
      });
    });

    resize();
    window.addEventListener('resize', resize, { passive: true });
    spawnPacket(0);
    spawnPacket(1);

    if (REDUCED_MOTION) {
      packets[0].t = 0.42;
      packets[1].t = 0.72;
      render(0, false);
      const observer = new MutationObserver(() => render(0, false));
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      return;
    }

    function loop(ts) {
      render(ts, true);
      window.requestAnimationFrame(loop);
    }
    window.requestAnimationFrame(loop);
  }

  // ── Cursor-Reactive Liquid Specular Sheen + Gentle Micro-Tilt ──────────

  function initGlassOptics() {
    if (!FINE_POINTER || REDUCED_MOTION) return;
    const tiles = Array.from(document.querySelectorAll('[data-tilt]'));

    tiles.forEach((el) => {
      let rafId = null;
      let latestEvent = null;

      function apply() {
        rafId = null;
        if (!latestEvent) return;
        const rect = el.getBoundingClientRect();
        const x = latestEvent.clientX - rect.left;
        const y = latestEvent.clientY - rect.top;
        const px = Math.max(0, Math.min(1, x / Math.max(rect.width, 1)));
        const py = Math.max(0, Math.min(1, y / Math.max(rect.height, 1)));

        el.style.setProperty('--mx', `${x.toFixed(1)}px`);
        el.style.setProperty('--my', `${y.toFixed(1)}px`);
        el.style.setProperty('--sheen-op', '1');

        const rx = (0.5 - py) * 3.2; // max ±1.6deg
        const ry = (px - 0.5) * 3.2;
        el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }

      el.addEventListener('pointermove', (event) => {
        latestEvent = event;
        if (!rafId) rafId = window.requestAnimationFrame(apply);
      });

      el.addEventListener('pointerleave', () => {
        latestEvent = null;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        el.style.setProperty('--sheen-op', '0');
        el.style.transform = '';
      });
    });
  }

  // ── Fluid Scroll Reveal ────────────────────────────────────────────────

  function initScrollReveal() {
    const items = Array.from(document.querySelectorAll('.reveal'));
    if (!items.length) return;
    if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    // Reveal items already in or above the viewport on load / hash jump / reload
    const vh = window.innerHeight || document.documentElement.clientHeight;
    items.forEach((el) => {
      if (el.getBoundingClientRect().top < vh * 1.02) {
        el.classList.add('is-visible');
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );

    items.forEach((el) => {
      if (!el.classList.contains('is-visible')) observer.observe(el);
    });
  }

  // ── Mobile Menu Toggle ─────────────────────────────────────────────────

  function initMobileMenu() {
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    function setOpen(open) {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 760 && menu.classList.contains('is-open')) {
        setOpen(false);
      }
    });
  }

  // ── Active Dock Link Highlight ─────────────────────────────────────────

  function initActiveNav() {
    const links = Array.from(document.querySelectorAll('.dock-links a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const ratios = new Map();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => ratios.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
        let bestId = null;
        let best = 0;
        ratios.forEach((r, id) => {
          if (r > best) {
            best = r;
            bestId = id;
          }
        });
        links.forEach((link) => {
          if (bestId && link.getAttribute('href') === `#${bestId}`) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      },
      { rootMargin: '-12% 0px -60% 0px', threshold: [0, 0.08, 0.25, 0.5] }
    );

    sections.forEach((s) => observer.observe(s));
  }

  // ── Contact Form Validation & Worker Submission ────────────────────────

  function initContactForm() {
    const form = document.getElementById('contact-form');
    const successBox = document.getElementById('form-success');
    const submitBtn = document.getElementById('submit-btn');
    const statusEl = document.getElementById('form-status');
    const sendAnother = document.getElementById('send-another');
    if (!form || !successBox || !submitBtn || !statusEl) return;

    const fields = [
      { input: document.getElementById('rp-name'), error: document.getElementById('err-name'), msg: 'Enter your name.' },
      { input: document.getElementById('rp-reply'), error: document.getElementById('err-reply'), msg: 'Enter an email or reply address.' },
      { input: document.getElementById('rp-message'), error: document.getElementById('err-message'), msg: 'Write a short message.' },
    ];

    function setErr(item, text) {
      item.error.textContent = text;
      if (text) item.input.setAttribute('aria-invalid', 'true');
      else item.input.removeAttribute('aria-invalid');
    }

    fields.forEach((item) => {
      item.input.addEventListener('input', () => {
        if (item.input.value.trim()) setErr(item, '');
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      statusEl.textContent = '';

      let firstInvalid = null;
      fields.forEach((item) => {
        if (!item.input.value.trim()) {
          setErr(item, item.msg);
          if (!firstInvalid) firstInvalid = item.input;
        } else {
          setErr(item, '');
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        statusEl.textContent = 'Check the highlighted fields above.';
        return;
      }

      const payload = {
        name: form.elements.name.value.trim(),
        reply: form.elements.reply.value.trim(),
        message: form.elements.message.value.trim(),
        website: form.elements.website ? form.elements.website.value : '',
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';
      statusEl.textContent = 'Sending message…';

      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.status === 429) {
          statusEl.textContent = 'Too many attempts. Wait a minute and retry.';
          return;
        }

        if (!res.ok) {
          statusEl.textContent = 'Could not send right now. Try again shortly.';
          return;
        }

        form.reset();
        form.hidden = true;
        successBox.hidden = false;
        statusEl.textContent = '';
        successBox.setAttribute('tabindex', '-1');
        successBox.focus();
      } catch {
        statusEl.textContent = 'Network error — check your connection and retry.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send message';
      }
    });

    if (sendAnother) {
      sendAnother.addEventListener('click', () => {
        successBox.hidden = true;
        form.hidden = false;
        statusEl.textContent = '';
        form.elements.name.focus();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initAmbientCanvas();
    initMcpVisualizer();
    initGlassOptics();
    initScrollReveal();
    initMobileMenu();
    initActiveNav();
    initContactForm();
  });
})();
