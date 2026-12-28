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

  // ── Living Liquid-Light Atmospheric Canvas + Scroll-Linked Depth ───────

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
    let scrollProgress = 0;
    let targetScroll = 0;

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

    function updateScrollTarget() {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      targetScroll = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    }

    function drawFrame(t) {
      const isLight = getCurrentTheme() === 'light';
      pointerX += (targetX - pointerX) * 0.035;
      pointerY += (targetY - pointerY) * 0.035;
      scrollProgress += (targetScroll - scrollProgress) * 0.05;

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
        const scrollShift = (idx % 2 === 0 ? -1 : 1) * (scrollProgress - 0.5) * height * 0.14 * depth;
        const cx = orb.bx * width + driftX + pxShift * depth;
        const cy = orb.by * height + driftY + pyShift * depth + scrollShift;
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
    updateScrollTarget();
    window.addEventListener('resize', () => { resize(); updateScrollTarget(); }, { passive: true });

    if (!REDUCED_MOTION) {
      window.addEventListener('scroll', updateScrollTarget, { passive: true });
    }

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

  // ── Signature Visual: Live MCP Optical Flow + Telemetry Strip ──────────

  const MCP_MODES = {
    query: {
      prompt: 'Prompt · “Active German filings since 2025”',
      seq: 'READ-ONLY',
      verdict: 'SELECT-only · allowlist · row cap',
      pill: 'PASS',
      announce: 'Query mode: clean read-only request verified and answered.',
    },
    clarify: {
      prompt: 'Prompt · “Show open cases”',
      seq: 'SEMANTIC HOLD',
      verdict: 'Workflow vs. legal status · asks user first',
      pill: 'CLARIFY',
      announce: 'Clarify mode: ambiguous request paused at semantic layer before touching data.',
    },
    guard: {
      prompt: 'Prompt · “Delete closed records”',
      seq: 'SHIELD ACTIVE',
      verdict: 'Write intent rejected · 0 DB calls',
      pill: 'BLOCKED',
      announce: 'Guard mode: write attempt deflected at read-only shield with zero database calls.',
    },
  };

  function initMcpVisualizer() {
    const stage = document.getElementById('system');
    const canvas = document.getElementById('mcp-canvas');
    const tabs = Array.from(document.querySelectorAll('[data-mode-tab]'));
    const telemetryBar = document.getElementById('mcp-telemetry-bar');
    const promptText = document.getElementById('mcp-prompt-text');
    const seqText = document.getElementById('mcp-seq');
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
    let corePulse = 0;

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
      const ringR = compact ? 42 : 60;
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
        phase: 'in',
        kind: mode,
      });
    }

    function drawCurves(g, isLight) {
      const baseStroke = isLight ? 'rgba(18, 68, 128, 0.24)' : 'rgba(170, 214, 255, 0.2)';
      ctx.lineWidth = 1.4;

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
          ? isLight ? '179, 50, 36' : '255, 156, 142'
          : mode === 'clarify'
            ? isLight ? '154, 96, 14' : '243, 201, 139'
            : isLight ? '15, 98, 181' : '114, 225, 242';

      // Reactive core glow pulse when a packet hits or deflects
      if (corePulse > 0.01) {
        const pulseGrad = ctx.createRadialGradient(g.core.x, g.core.y, g.core.r * 0.5, g.core.x, g.core.y, g.core.r * 1.9);
        pulseGrad.addColorStop(0, `rgba(${accent}, ${(corePulse * 0.28).toFixed(3)})`);
        pulseGrad.addColorStop(1, `rgba(${accent}, 0)`);
        ctx.fillStyle = pulseGrad;
        ctx.beginPath();
        ctx.arc(g.core.x, g.core.y, g.core.r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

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

      if (advance) {
        corePulse *= 0.92;
      }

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

      for (let i = packets.length - 1; i >= 0; i -= 1) {
        const p = packets[i];
        const start = g.inputs[p.lane];
        const cp1 = { x: start.x + (g.core.x - start.x) * 0.52, y: start.y };
        const cp2 = { x: g.core.x - (g.core.x - start.x) * 0.42, y: g.core.y };

        const rgb =
          p.kind === 'guard'
            ? isLight ? '179, 50, 36' : '255, 138, 122'
            : p.kind === 'clarify'
              ? isLight ? '168, 102, 12' : '245, 206, 138'
              : isLight ? '15, 98, 181' : '114, 225, 242';

        let pos;
        if (p.phase === 'in') {
          if (advance) p.t += p.speed;
          const stopT = p.kind === 'guard' ? 0.69 : 0.98;
          pos = evalBezier(start, cp1, cp2, g.core, Math.min(p.t, 1));
          drawPacketDot(pos.x, pos.y, rgb, 0.95, 4.5);

          if (p.t >= stopT) {
            corePulse = Math.min(1, corePulse + 0.72);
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
      promptText.textContent = info.prompt;
      seqText.textContent = info.seq;
      captionText.textContent = info.verdict;
      captionPill.textContent = info.pill;
      telemetryBar.setAttribute('aria-labelledby', tabEl.id);
      if (announcer) announcer.textContent = info.announce;

      tabs.forEach((btn) => {
        const selected = btn === tabEl;
        btn.setAttribute('aria-selected', String(selected));
        btn.setAttribute('tabindex', selected ? '0' : '-1');
      });
      if (moveFocus) tabEl.focus();

      packets.length = 0;
      ripples.length = 0;
      corePulse = 0.8;
      spawnPacket(0);
      spawnPacket(1);
      spawnPacket(2);
      if (REDUCED_MOTION) {
        packets.forEach((p, idx) => { p.t = idx === 1 ? 0.52 : 0.3; });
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

  // ── Liquid Glass Case-Study Sheets (<dialog>) ──────────────────────────

  const CASE_STUDIES = {
    'mcp-production': {
      badge: 'Pilot',
      date: '2026 – Present',
      title: 'Production MCP server & chat interface',
      subtitle: 'Scaling an enterprise natural-language interface from research prototype to customer-facing pilot with full technical ownership.',
      steps: [
        'Any MCP Client / Chat UI',
        'Modular MCP Server',
        'Semantics + Policy Guard',
        'Read-Only Data',
      ],
      problem: 'Domain users in enterprise IP management software spend significant time translating everyday questions into nested filter forms, internal codes, and static reports — while off-the-shelf AI wrappers hallucinate silently on complex schemas.',
      decisionsLabel: 'Architecture decisions',
      decisions: [
        'Client-agnostic MCP server paired with its own native chat interface so customers can query through our UI or any MCP-compatible AI client.',
        'Strict separation between dynamically generated live metadata (always current as schemas evolve) and curated business semantics (institutional rules that cannot be guessed).',
        'Defence-in-depth read-only guardrails outside the model: statement validation, allowlists, bounded row caps, and database-side timeouts.',
      ],
      outcomeLabel: 'Ownership & scope',
      outcome: 'Leading a team of two engineers with end-to-end ownership of architecture, reliability, security hardening, and pilot rollout — while partnering with cross-functional teams on upcoming AI initiatives beyond the initial release.',
      tags: ['MCP', 'Python', 'LLMs', 'AI Architecture', 'SQL'],
      ctaUrl: null,
    },
    'applied-research': {
      badge: 'Master’s Thesis · NDA',
      date: '2026',
      title: 'Natural-language querying over legacy enterprise data',
      subtitle: 'Applied Design Science Research on removing the semantic translation barrier over complex relational systems under strict security constraints.',
      steps: [
        'Legacy Filter Barrier',
        'Design Science Research',
        'Multi-Layer Query Stack',
        'Bilingual EN/DE Eval',
      ],
      problem: 'Academic NL2SQL benchmarks assume clean, well-named schemas. Real legacy enterprise systems mix compressed abbreviations, coded categorical statuses, and strict read-only data integrity requirements where silent mistakes break user trust.',
      decisionsLabel: 'Key design & research finding',
      decisions: [
        'Schema structure alone is insufficient: even strong LLMs produced confident, plausible, wrong answers until verified domain semantics were curated and supplied explicitly.',
        'Layered query intelligence routes recurring questions through deterministic templates before falling back to validated, model-authored SQL — shifting failure from silent error to bounded, inspectable verdicts.',
        'Host-agnostic protocol isolation keeps database credentials strictly inside the server process, never exposed to the language model.',
      ],
      outcomeLabel: 'Evaluation & status',
      outcome: 'Evaluated through automated regression suites, bilingual (English & German) ground-truth benchmarking, paraphrase robustness tests, ambiguity clarification, and out-of-scope refusals. Completed under company confidentiality agreement; formed the blueprint for the current production system.',
      tags: ['Applied Research', 'MCP', 'NL2SQL', 'Evaluation'],
      ctaUrl: null,
    },
    'claude-config-template': {
      badge: 'Open Source',
      date: '2026',
      title: 'claude-config-template',
      subtitle: 'Drop-in, stack-agnostic behavior spec, safety guardrails, and verification subagent harness for AI coding agents.',
      steps: [
        'CLAUDE.md / AGENTS.md',
        'Read-Only Planner',
        'Scoped Build',
        'Verifier + Reviewer',
      ],
      problem: 'AI coding agents drift across tools and sessions — skipping verification, making oversized diffs, or risking accidental secret reads unless grounded by explicit, portable engineering rules.',
      decisionsLabel: 'Key components',
      decisions: [
        'Single source of truth rules (reasoning, coding, communication, workflow) in CLAUDE.md with a sync script that inlines AGENTS.md for non-Claude tools.',
        'Dedicated read-only planner, adversarial verifier, and pre-commit code-reviewer subagents wired to /plan, /verify, and /handoff commands.',
        'Built-in secret-read deny rules, guarded git operations, plus ADR and session-handoff templates to keep multi-session work grounded.',
      ],
      outcomeLabel: 'Compatibility',
      outcome: 'Designed to drop into any repository and work consistently across Claude Code, Cursor, Codex, and Gemini CLI with minimal customization.',
      tags: ['AI Agents', 'Open Source', 'Agentic Workflows', 'Shell'],
      ctaUrl: 'https://github.com/Sky2608/claude-config-template',
    },
  };

  function initCaseSheet() {
    const dialog = document.getElementById('case-sheet');
    const closeBtn = document.getElementById('sheet-close');
    const triggers = Array.from(document.querySelectorAll('[data-case]'));
    if (!dialog || !closeBtn || !triggers.length) return;

    const elBadge = document.getElementById('sheet-badge');
    const elDate = document.getElementById('sheet-date');
    const elTitle = document.getElementById('sheet-title');
    const elSubtitle = document.getElementById('sheet-subtitle');
    const elFlow = document.getElementById('sheet-flow');
    const elProblem = document.getElementById('sheet-problem');
    const elDecisionsLabel = document.getElementById('sheet-decisions-label');
    const elDecisions = document.getElementById('sheet-decisions');
    const elOutcomeLabel = document.getElementById('sheet-outcome-label');
    const elOutcome = document.getElementById('sheet-outcome');
    const elTags = document.getElementById('sheet-tags');
    const elCta = document.getElementById('sheet-cta');

    let lastTrigger = null;

    function openCase(key, trigger) {
      const data = CASE_STUDIES[key];
      if (!data) return;

      lastTrigger = trigger;
      elBadge.textContent = data.badge;
      elDate.textContent = data.date;
      elTitle.textContent = data.title;
      elSubtitle.textContent = data.subtitle;
      elProblem.textContent = data.problem;
      elDecisionsLabel.textContent = data.decisionsLabel;
      elOutcomeLabel.textContent = data.outcomeLabel;
      elOutcome.textContent = data.outcome;

      elFlow.textContent = '';
      data.steps.forEach((step, idx) => {
        const box = document.createElement('div');
        box.className = 'sheet-step';
        const num = document.createElement('span');
        num.className = 'sheet-step-num';
        num.textContent = `0${idx + 1}`;
        const label = document.createElement('span');
        label.className = 'sheet-step-label';
        label.textContent = step;
        box.append(num, label);
        elFlow.appendChild(box);
      });

      elDecisions.textContent = '';
      data.decisions.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        elDecisions.appendChild(li);
      });

      elTags.textContent = '';
      data.tags.forEach((tag) => {
        const span = document.createElement('span');
        span.className = 'chip';
        span.textContent = tag;
        elTags.appendChild(span);
      });

      if (data.ctaUrl) {
        elCta.href = data.ctaUrl;
        elCta.hidden = false;
      } else {
        elCta.removeAttribute('href');
        elCta.hidden = true;
      }

      dialog.scrollTop = 0;
      document.body.classList.add('modal-open');
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      closeBtn.focus();
    }

    triggers.forEach((btn) => {
      btn.addEventListener('click', () => openCase(btn.getAttribute('data-case'), btn));
    });

    closeBtn.addEventListener('click', () => dialog.close());

    dialog.addEventListener('click', (event) => {
      const rect = dialog.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) dialog.close();
    });

    dialog.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });
  }

  // ── Expandable Architecture Decision Cards (#decisions) ────────────────

  function initAdrCards() {
    const toggles = Array.from(document.querySelectorAll('.adr-toggle'));
    toggles.forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.adr-card');
        if (!card) return;
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        const next = !expanded;
        btn.setAttribute('aria-expanded', String(next));
        card.classList.toggle('is-open', next);
        const label = btn.querySelector('span');
        if (label) label.textContent = next ? 'Hide trade-off' : 'Read trade-off';
      });
    });
  }

  // ── Interactive Career Trajectory Timeline (#journey) ──────────────────

  const JOURNEY_STOPS = [
    {
      period: '2021 – 2023',
      org: 'Accenture · Bengaluru',
      title: 'Software Developer',
      scope: 'Built, tested, and maintained enterprise software in Agile/Scrum teams across CI/CD release cycles, owning relational data workflows and cloud deployments.',
      chips: ['Relational SQL & MySQL', 'AWS Production Deployments', 'CI/CD & Enterprise SWE'],
      fill: '0%',
    },
    {
      period: '2023 – 2026',
      org: 'Germany · Applied AI Research',
      title: 'M.Eng. & Applied AI Research',
      scope: 'Completed M.Eng. in Business Intelligence & Data Analytics (building on B.Tech + CS Minor), culminating in applied MCP research over enterprise relational data.',
      chips: ['Design Science Research', 'Bilingual EN/DE Evals', 'AI Skills Fest 2026', 'API Security'],
      fill: '50%',
    },
    {
      period: '2026 – Present',
      org: 'Enterprise IP Software · Münster, DE',
      title: 'Applied AI Engineer & Architecture Lead',
      scope: 'Full technical ownership scaling a modular MCP server & chat UI into pilot while leading a team of two and owning company-wide AI architecture.',
      chips: ['Team Lead (2)', 'AI Architecture', 'Cross-Team Roadmap', 'EN / DE / HI / KN'],
      fill: '100%',
    },
  ];

  function initJourney() {
    const stops = Array.from(document.querySelectorAll('[data-stop]'));
    const panel = document.getElementById('journey-panel');
    const fill = document.getElementById('timeline-fill');
    const periodEl = document.getElementById('journey-period');
    const orgEl = document.getElementById('journey-org');
    const titleEl = document.getElementById('journey-title');
    const scopeEl = document.getElementById('journey-scope');
    const chipsEl = document.getElementById('journey-chips');
    const announcer = document.getElementById('journey-announcer');

    if (!stops.length || !panel) return;
    let switchTimer = null;

    function selectStop(index, moveFocus) {
      const data = JOURNEY_STOPS[index];
      const activeBtn = stops[index];
      if (!data || !activeBtn) return;

      stops.forEach((btn, idx) => {
        const selected = idx === index;
        btn.setAttribute('aria-selected', String(selected));
        btn.setAttribute('tabindex', selected ? '0' : '-1');
      });

      panel.setAttribute('aria-labelledby', activeBtn.id);
      if (fill) fill.style.width = data.fill;
      if (moveFocus) activeBtn.focus();

      const apply = () => {
        periodEl.textContent = data.period;
        orgEl.textContent = data.org;
        titleEl.textContent = data.title;
        scopeEl.textContent = data.scope;
        chipsEl.textContent = '';
        data.chips.forEach((label) => {
          const span = document.createElement('span');
          span.className = 'chip';
          span.textContent = label;
          chipsEl.appendChild(span);
        });
        if (announcer) announcer.textContent = `${data.period}: ${data.title}`;
      };

      if (REDUCED_MOTION) {
        apply();
        return;
      }

      if (switchTimer) window.clearTimeout(switchTimer);
      panel.classList.add('is-switching');
      switchTimer = window.setTimeout(() => {
        apply();
        panel.classList.remove('is-switching');
        switchTimer = null;
      }, 95);
    }

    stops.forEach((btn, idx) => {
      btn.addEventListener('click', () => selectStop(idx, false));
      btn.addEventListener('keydown', (event) => {
        let next = -1;
        if (event.key === 'ArrowRight') next = (idx + 1) % stops.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + stops.length) % stops.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = stops.length - 1;
        if (next < 0) return;
        event.preventDefault();
        selectStop(next, true);
      });
    });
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

        const rx = (0.5 - py) * 3.0;
        const ry = (px - 0.5) * 3.0;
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
    initCaseSheet();
    initAdrCards();
    initJourney();
    initGlassOptics();
    initScrollReveal();
    initMobileMenu();
    initActiveNav();
    initContactForm();
  });
})();
