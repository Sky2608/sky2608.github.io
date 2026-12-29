(() => {
  'use strict';

  const FORM_ENDPOINT = 'https://contact.rakeshpatpalli.com';
  const TURNSTILE_SITE_KEY = '0x4AAAAAAHGoOBclyLmQy_FD'; // Paste your Cloudflare Turnstile Site Key to enable the anti-bot widget
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE_POINTER = window.matchMedia('(pointer: fine)').matches;

  // ── Real-Time Viscous Fluid Graphics Background (WebGL + 2D Fallback) ──

  function initViscousFluid() {
    const canvas = document.getElementById('fluid-canvas');
    if (!canvas) return;

    const MAX_TRAIL = 8;
    const trail = Array.from({ length: MAX_TRAIL }, () => ({ x: 0.5, y: 0.5, e: 0 }));
    let ptrX = 0.5;
    let ptrY = 0.5;
    let smoothX = 0.5;
    let smoothY = 0.5;
    let lastEmitX = 0.5;
    let lastEmitY = 0.5;
    let trailIdx = 0;
    let targetScroll = 0;
    let smoothScroll = 0;

    function pushTrail(x, y, energy) {
      const slot = trail[trailIdx];
      slot.x = x;
      slot.y = y;
      slot.e = energy;
      trailIdx = (trailIdx + 1) % MAX_TRAIL;
    }

    window.addEventListener(
      'scroll',
      () => {
        const docH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        const boost = window.innerWidth <= 760 ? 1.25 : 1.0;
        targetScroll = (window.scrollY / docH) * boost;
      },
      { passive: true }
    );

    if (!REDUCED_MOTION) {
      function setPointer(clientX, clientY, impulse) {
        const nx = Math.max(0, Math.min(1, clientX / Math.max(window.innerWidth, 1)));
        const ny = Math.max(0, Math.min(1, 1 - clientY / Math.max(window.innerHeight, 1)));
        ptrX = nx;
        ptrY = ny;
        if (impulse) {
          smoothX += (nx - smoothX) * 0.55;
          smoothY += (ny - smoothY) * 0.55;
          pushTrail(nx, ny, 0.92);
          lastEmitX = smoothX;
          lastEmitY = smoothY;
        }
      }

      window.addEventListener(
        'pointermove',
        (event) => setPointer(event.clientX, event.clientY, false),
        { passive: true }
      );
      window.addEventListener(
        'pointerdown',
        (event) => setPointer(event.clientX, event.clientY, true),
        { passive: true }
      );
      window.addEventListener(
        'touchstart',
        (event) => {
          const t = event.touches && event.touches[0];
          if (t) setPointer(t.clientX, t.clientY, true);
        },
        { passive: true }
      );
      window.addEventListener(
        'touchmove',
        (event) => {
          const t = event.touches && event.touches[0];
          if (t) setPointer(t.clientX, t.clientY, false);
        },
        { passive: true }
      );
    }

    function updatePhysics() {
      smoothX += (ptrX - smoothX) * 0.08;
      smoothY += (ptrY - smoothY) * 0.08;
      smoothScroll += (targetScroll - smoothScroll) * 0.06;

      const dx = smoothX - lastEmitX;
      const dy = smoothY - lastEmitY;
      const speed = Math.hypot(dx, dy);
      if (speed > 0.008) {
        pushTrail(smoothX, smoothY, Math.min(1, speed * 14));
        lastEmitX = smoothX;
        lastEmitY = smoothY;
      }

      for (let i = 0; i < MAX_TRAIL; i += 1) {
        trail[i].e *= 0.955;
      }
    }

    function resizeCanvas() {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.72;
      const w = Math.max(1, Math.round(window.innerWidth * scale));
      const h = Math.max(1, Math.round(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return { w, h };
    }

    function startWebGL() {
      let gl = null;
      try {
        gl = canvas.getContext('webgl', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'low-power',
        });
      } catch {
        return false;
      }
      if (!gl) return false;

      const vertSrc = `
        attribute vec2 a_pos;
        void main() {
          gl_Position = vec4(a_pos, 0.0, 1.0);
        }
      `;

      const fragSrc = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        uniform vec2 u_res;
        uniform float u_time;
        uniform float u_scroll;
        uniform vec3 u_trail[8];

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.52;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 4; i++) {
            v += amp * noise(p);
            p = rot * p * 1.94 + vec2(1.3, 2.1);
            amp *= 0.5;
          }
          return v;
        }

        float fluidField(vec2 p, float t) {
          vec2 q = vec2(
            fbm(p + vec2(0.0, 0.0) + 0.10 * t),
            fbm(p + vec2(5.2, 1.3) - 0.08 * t)
          );
          vec2 r = vec2(
            fbm(p + 2.35 * q + vec2(1.7, 9.2) + 0.09 * t),
            fbm(p + 2.35 * q + vec2(8.3, 2.8) - 0.07 * t)
          );
          return fbm(p + 2.15 * r + vec2(0.0, -u_scroll * 1.25));
        }

        void main() {
          float minDim = max(min(u_res.x, u_res.y), 1.0);
          vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / minDim * 1.95;
          p.y -= u_scroll * 0.9;

          // Viscous pointer & touch wake advection
          vec2 warp = vec2(0.0);
          float wakeGlow = 0.0;
          for (int i = 0; i < 8; i++) {
            vec3 tr = u_trail[i];
            if (tr.z > 0.004) {
              vec2 tp = (tr.xy * u_res - 0.5 * u_res) / minDim * 1.95 - vec2(0.0, u_scroll * 0.9);
              vec2 d = p - tp;
              float dist = dot(d, d);
              float influence = exp(-dist * 3.8) * tr.z;
              warp += vec2(-d.y, d.x) * influence * 0.55 + d * influence * 0.35;
              wakeGlow += influence;
            }
          }

          vec2 pw = p + warp;
          float t = u_time;

          // Surface height + finite-difference gradient for glossy liquid highlights
          float eps = 0.035;
          float f = fluidField(pw, t);
          float fx = fluidField(pw + vec2(eps, 0.0), t);
          float fy = fluidField(pw + vec2(0.0, eps), t);
          vec2 grad = vec2(fx - f, fy - f) / eps;

          // Secondary ribbon phase for iridescent sheen
          float band = sin((pw.x * 1.6 - pw.y * 1.2) + f * 6.4 - t * 0.35) * 0.5 + 0.5;
          float ribbon = smoothstep(0.28, 0.88, f);
          float violetMix = smoothstep(0.32, 0.86, band * 0.72 + f * 0.42);
          float roseMix = smoothstep(0.68, 0.97, f + band * 0.16);

          // Luminous Apple porcelain/sapphire/iris/sky/pearl-rose palette
          vec3 pearl   = vec3(0.955, 0.968, 0.992);
          vec3 sky     = vec3(0.700, 0.892, 0.992);
          vec3 sapph   = vec3(0.610, 0.785, 0.990);
          vec3 iris    = vec3(0.775, 0.720, 0.992);
          vec3 rose    = vec3(0.965, 0.814, 0.915);

          vec3 col = mix(pearl, sky, smoothstep(0.18, 0.78, f));
          col = mix(col, sapph, ribbon * 0.52);
          col = mix(col, iris, violetMix * 0.48);
          col = mix(col, rose, roseMix * 0.28);

          // Glossy specular ridge highlights from surface normal
          vec3 normal = normalize(vec3(-grad.x * 0.75, -grad.y * 0.75, 1.0));
          vec3 lightDir = normalize(vec3(0.38, 0.58, 0.72));
          float spec = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 10.0);
          float sheen = smoothstep(0.15, 0.95, length(grad) * 0.62);

          col += vec3(0.15, 0.16, 0.18) * spec * 0.75;
          col += vec3(0.06, 0.08, 0.11) * sheen * 0.45;
          col = mix(col, vec3(0.99, 0.995, 1.0), clamp(wakeGlow * 0.18, 0.0, 0.22));

          // Keep overall lightness airy & bright for WCAG AA dark text on glass tiles
          col = mix(col, pearl, 0.24);
          col = clamp(col, 0.0, 1.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `;

      function compile(type, source) {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      }

      const vs = compile(gl.VERTEX_SHADER, vertSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
      if (!vs || !fs) return false;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      const posLoc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uRes = gl.getUniformLocation(prog, 'u_res');
      const uTime = gl.getUniformLocation(prog, 'u_time');
      const uScroll = gl.getUniformLocation(prog, 'u_scroll');
      const uTrail = gl.getUniformLocation(prog, 'u_trail[0]');
      const trailData = new Float32Array(MAX_TRAIL * 3);

      let rafId = null;
      const start = performance.now();

      function renderFrame(now) {
        const { w, h } = resizeCanvas();
        gl.viewport(0, 0, w, h);

        updatePhysics();
        for (let i = 0; i < MAX_TRAIL; i += 1) {
          trailData[i * 3] = trail[i].x;
          trailData[i * 3 + 1] = trail[i].y;
          trailData[i * 3 + 2] = trail[i].e;
        }

        const elapsed = REDUCED_MOTION ? 6.0 : (now - start) * 0.001 + 6.0;
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uTime, elapsed);
        gl.uniform1f(uScroll, smoothScroll);
        gl.uniform3fv(uTrail, trailData);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        if (!REDUCED_MOTION && !document.hidden) {
          rafId = window.requestAnimationFrame(renderFrame);
        } else {
          rafId = null;
        }
      }

      function syncVisibility() {
        if (REDUCED_MOTION) return;
        if (document.hidden && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        } else if (!document.hidden && !rafId) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      }

      canvas.setAttribute('data-fluid-mode', 'webgl');
      document.addEventListener('visibilitychange', syncVisibility);
      window.addEventListener('resize', () => {
        if (REDUCED_MOTION) renderFrame(performance.now());
      });
      renderFrame(performance.now());
      return true;
    }

    function start2DFallback() {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.setAttribute('data-fluid-mode', '2d');

      let rafId = null;
      const start = performance.now();

      function draw2D(now) {
        const { w, h } = resizeCanvas();
        updatePhysics();
        const t = REDUCED_MOTION ? 0 : (now - start) * 0.00045;

        ctx.fillStyle = '#f3f6fc';
        ctx.fillRect(0, 0, w, h);

        const blobs = [
          { x: 0.22 + Math.sin(t * 0.9) * 0.14, y: 0.28 + Math.cos(t * 0.7) * 0.12 - smoothScroll * 0.18, r: 0.52, c: 'rgba(125, 211, 252, 0.34)' },
          { x: 0.78 + Math.cos(t * 0.8) * 0.15, y: 0.34 + Math.sin(t * 0.65) * 0.14 - smoothScroll * 0.22, r: 0.55, c: 'rgba(167, 139, 250, 0.28)' },
          { x: 0.5 + Math.sin(t * 0.6 + 1.2) * 0.18, y: 0.72 + Math.cos(t * 0.75) * 0.12 - smoothScroll * 0.15, r: 0.58, c: 'rgba(96, 165, 250, 0.28)' },
          { x: smoothX, y: 1 - smoothY, r: 0.32, c: 'rgba(245, 184, 218, 0.24)' },
        ];

        blobs.forEach((b) => {
          const cx = b.x * w;
          const cy = b.y * h;
          const rad = b.r * Math.max(w, h);
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          g.addColorStop(0, b.c);
          g.addColorStop(1, 'rgba(243, 246, 252, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        });

        if (!REDUCED_MOTION && !document.hidden) {
          rafId = window.requestAnimationFrame(draw2D);
        } else {
          rafId = null;
        }
      }

      document.addEventListener('visibilitychange', () => {
        if (REDUCED_MOTION) return;
        if (document.hidden && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        } else if (!document.hidden && !rafId) {
          rafId = window.requestAnimationFrame(draw2D);
        }
      });

      draw2D(performance.now());
    }

    if (!startWebGL()) {
      start2DFallback();
    }
  }

  // ── Plain-English Interactive Flow Strip (#work) ───────────────────────

  const FLOW_STATES = {
    everyday: {
      prompt: '“How many active cases do we have in Germany?”',
      caption: 'Checks live records read-only and explains how it got the number.',
      badge: 'VERIFIED',
      stepStates: ['is-active', 'is-active', 'is-active'],
      announce: 'Everyday question: verified against live records and answered clearly.',
    },
    unclear: {
      prompt: '“Show me the open ones”',
      caption: 'Spots two possible meanings and asks which one you meant before guessing.',
      badge: 'ASKS FIRST',
      stepStates: ['is-active', 'is-warn', ''],
      announce: 'Unclear question: pauses and asks which meaning you intended.',
    },
    unsafe: {
      prompt: '“Delete old records”',
      caption: 'Read-only by design — blocked automatically with zero changes made.',
      badge: 'BLOCKED',
      stepStates: ['is-active', 'is-block', ''],
      announce: 'Unsafe request: blocked automatically with zero changes made.',
    },
  };

  function initFlowStrip() {
    const strip = document.getElementById('flow-strip');
    const tabs = Array.from(document.querySelectorAll('[data-flow-tab]'));
    const body = document.getElementById('flow-body');
    const promptEl = document.getElementById('flow-prompt');
    const captionEl = document.getElementById('flow-caption');
    const badgeEl = document.getElementById('flow-badge');
    const announcer = document.getElementById('flow-announcer');
    const stepEls = [
      document.getElementById('fstep-ask'),
      document.getElementById('fstep-check'),
      document.getElementById('fstep-answer'),
    ];

    if (!strip || !tabs.length || !body) return;

    function selectFlow(key, btn, moveFocus) {
      const data = FLOW_STATES[key];
      if (!data) return;

      strip.setAttribute('data-flow', key);
      promptEl.textContent = data.prompt;
      captionEl.textContent = data.caption;
      badgeEl.textContent = data.badge;
      body.setAttribute('aria-labelledby', btn.id);
      if (announcer) announcer.textContent = data.announce;

      stepEls.forEach((el, idx) => {
        if (!el) return;
        el.className = 'flow-step';
        if (data.stepStates[idx]) el.classList.add(data.stepStates[idx]);
      });

      tabs.forEach((t) => {
        const selected = t === btn;
        t.setAttribute('aria-selected', String(selected));
        t.setAttribute('tabindex', selected ? '0' : '-1');
      });

      if (moveFocus) btn.focus();
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectFlow(tab.getAttribute('data-flow-tab'), tab, false));
      tab.addEventListener('keydown', (event) => {
        let next = -1;
        if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next < 0) return;
        event.preventDefault();
        selectFlow(tabs[next].getAttribute('data-flow-tab'), tabs[next], true);
      });
    });
  }

  // ── Interactive Career Path Tabs (#about) ──────────────────────────────

  const JOURNEY_ITEMS = [
    {
      title: 'Software Developer',
      where: 'Accenture · Bengaluru',
      text: 'Built, tested, and kept enterprise software running smoothly across regular release cycles — working with relational databases, cloud deployments on AWS, and cross-functional teams.',
    },
    {
      title: 'M.Eng. & Applied AI Research',
      where: 'Germany · 2023 – 2026',
      text: 'Completed a Master’s in Business Intelligence & Data Analytics (building on a B.Tech + CS Minor), focusing my thesis on helping everyday users query complex business data safely in English and German.',
    },
    {
      title: 'Applied AI Engineer & Architecture Lead',
      where: 'Enterprise IP Software · Münster (Hybrid)',
      text: 'Leading a team of two to turn a research prototype into a dependable AI assistant that works in plain language — while guiding how AI fits into the company’s broader software roadmap.',
    },
  ];

  function initJourneyTabs() {
    const tabs = Array.from(document.querySelectorAll('[data-stop]'));
    const panel = document.getElementById('journey-detail');
    const titleEl = document.getElementById('jd-title');
    const whereEl = document.getElementById('jd-where');
    const textEl = document.getElementById('jd-text');
    const announcer = document.getElementById('journey-announcer');

    if (!tabs.length || !panel) return;
    let timer = null;

    function selectStop(index, moveFocus) {
      const data = JOURNEY_ITEMS[index];
      const activeBtn = tabs[index];
      if (!data || !activeBtn) return;

      tabs.forEach((btn, idx) => {
        const selected = idx === index;
        btn.setAttribute('aria-selected', String(selected));
        btn.setAttribute('tabindex', selected ? '0' : '-1');
      });

      panel.setAttribute('aria-labelledby', activeBtn.id);
      if (moveFocus) activeBtn.focus();

      const apply = () => {
        titleEl.textContent = data.title;
        whereEl.textContent = data.where;
        textEl.textContent = data.text;
        if (announcer) announcer.textContent = `${data.title} — ${data.where}`;
      };

      if (REDUCED_MOTION) {
        apply();
        return;
      }

      if (timer) window.clearTimeout(timer);
      panel.classList.add('is-switching');
      timer = window.setTimeout(() => {
        apply();
        panel.classList.remove('is-switching');
        timer = null;
      }, 90);
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectStop(idx, false));
      tab.addEventListener('keydown', (event) => {
        let next = -1;
        if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next < 0) return;
        event.preventDefault();
        selectStop(next, true);
      });
    });
  }

  // ── Beyond Work Category Filter (#beyond) ──────────────────────────────

  function initBeyondFilter() {
    const pills = Array.from(document.querySelectorAll('[data-filter]'));
    const cards = Array.from(document.querySelectorAll('[data-category]'));
    if (!pills.length || !cards.length) return;

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const filter = pill.getAttribute('data-filter');
        pills.forEach((p) => {
          const active = p === pill;
          p.classList.toggle('is-active', active);
          p.setAttribute('aria-pressed', String(active));
        });

        cards.forEach((card) => {
          const match = filter === 'all' || card.getAttribute('data-category') === filter;
          card.hidden = !match;
        });
      });
    });
  }

  // ── Collapsible Engineering Principles (#work) ─────────────────────────

  function initPrinciples() {
    const toggles = Array.from(document.querySelectorAll('.principle-toggle'));
    toggles.forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.principle-card');
        if (!card) return;
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        const next = !expanded;
        btn.setAttribute('aria-expanded', String(next));
        card.classList.toggle('is-open', next);
      });
    });
  }

  // ── Technical Deep-Dive Modal Sheet (<dialog>) ─────────────────────────

  const CASE_STUDIES = {
    'mcp-production': {
      badge: 'Pilot',
      date: '2026 – Present',
      title: 'Production MCP server & chat interface',
      subtitle: 'Scaling an enterprise natural-language interface from research prototype to customer-facing pilot with full technical ownership.',
      steps: [
        'Client / Chat UI',
        'MCP Server',
        'Semantics + Guard',
        'Read-Only Data',
      ],
      problem: 'Domain users in enterprise IP management software spend significant time translating everyday questions into nested filter forms, internal codes, and static reports — while off-the-shelf AI wrappers hallucinate silently on complex schemas.',
      decisionsLabel: 'Architecture decisions',
      decisions: [
        'Client-agnostic MCP server paired with its own native chat interface so customers can query through our UI or any MCP-compatible AI client.',
        'Strict separation between dynamically generated live metadata (always current as schemas evolve) and curated business semantics (institutional rules that cannot be guessed).',
        'Defense-in-depth read-only guardrails outside the model: statement validation, allowlists, bounded row caps, and database-side timeouts.',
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
        span.className = 'dc-pill';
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

  // ── Flashy Glass Specular Flare & 3D Micro-Tilt ────────────────────────

  function initFlashyGlass() {
    if (REDUCED_MOTION) return;
    const cards = Array.from(document.querySelectorAll('[data-sheen]'));

    cards.forEach((card) => {
      const canTilt =
        FINE_POINTER &&
        (card.classList.contains('glass-preview') ||
          card.classList.contains('dark-card') ||
          card.classList.contains('light-card') ||
          card.classList.contains('stat-card'));

      if (!FINE_POINTER) {
        let fadeTimer = null;
        card.addEventListener(
          'pointerdown',
          (event) => {
            const r = card.getBoundingClientRect();
            const px = event.clientX - r.left;
            const py = event.clientY - r.top;
            card.style.setProperty('--mx', `${px.toFixed(1)}px`);
            card.style.setProperty('--my', `${py.toFixed(1)}px`);
            card.style.setProperty('--so', '1');
            if (fadeTimer) window.clearTimeout(fadeTimer);
            fadeTimer = window.setTimeout(() => {
              card.style.setProperty('--so', '0');
            }, 450);
          },
          { passive: true }
        );
        return;
      }

      let raf = null;
      let ev = null;
      card.addEventListener('pointermove', (event) => {
        ev = event;
        if (raf) return;
        raf = window.requestAnimationFrame(() => {
          raf = null;
          if (!ev) return;
          const r = card.getBoundingClientRect();
          const px = ev.clientX - r.left;
          const py = ev.clientY - r.top;
          card.style.setProperty('--mx', `${px.toFixed(1)}px`);
          card.style.setProperty('--my', `${py.toFixed(1)}px`);
          card.style.setProperty('--so', '1');

          if (canTilt && r.width > 0 && r.height > 0) {
            const nx = (px / r.width - 0.5) * 2;
            const ny = (py / r.height - 0.5) * 2;
            card.style.setProperty('--rx', `${(-ny * 3.2).toFixed(2)}deg`);
            card.style.setProperty('--ry', `${(nx * 3.2).toFixed(2)}deg`);
          }
        });
      });
      card.addEventListener('pointerleave', () => {
        ev = null;
        if (raf) {
          window.cancelAnimationFrame(raf);
          raf = null;
        }
        card.style.setProperty('--so', '0');
        if (canTilt) {
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        }
      });
    });
  }

  // ── Calm Scroll Reveal ─────────────────────────────────────────────────

  function initReveal() {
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

  // ── Active Nav Highlight ───────────────────────────────────────────────

  function initActiveNav() {
    const links = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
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

  // ── Cloudflare Turnstile Anti-Bot Helper ───────────────────────────────

  function initTurnstile() {
    const wrap = document.getElementById('turnstile-wrap');
    const mount = document.getElementById('turnstile-widget');
    const errEl = document.getElementById('err-turnstile');
    if (!TURNSTILE_SITE_KEY || !wrap || !mount) {
      return {
        enabled: false,
        getToken: () => '',
        setError: () => { },
        reset: () => { },
      };
    }

    let token = '';
    let widgetId = null;
    wrap.hidden = false;

    function setError(text) {
      if (errEl) errEl.textContent = text;
    }

    function renderWidget() {
      if (!window.turnstile || widgetId !== null) return;
      widgetId = window.turnstile.render(mount, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'light',
        callback: (t) => {
          token = t || '';
          setError('');
        },
        'expired-callback': () => {
          token = '';
        },
        'error-callback': () => {
          token = '';
          setError('Verification could not load — refresh and try again.');
        },
      });
    }

    if (window.turnstile) {
      renderWidget();
    } else {
      const existing = document.querySelector('script[data-turnstile]');
      if (existing) {
        existing.addEventListener('load', renderWidget, { once: true });
      } else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.setAttribute('data-turnstile', 'true');
        script.addEventListener('load', renderWidget, { once: true });
        document.head.appendChild(script);
      }
    }

    return {
      enabled: true,
      getToken: () => token,
      setError,
      reset: () => {
        token = '';
        if (window.turnstile && widgetId !== null) {
          window.turnstile.reset(widgetId);
        }
      },
    };
  }

  // ── Contact Form Validation & Worker Submission ────────────────────────

  function initContactForm() {
    const form = document.getElementById('contact-form');
    const successBox = document.getElementById('form-success');
    const submitBtn = document.getElementById('submit-btn');
    const statusEl = document.getElementById('form-status');
    const sendAnother = document.getElementById('send-another');
    if (!form || !successBox || !submitBtn || !statusEl) return;

    const turnstile = initTurnstile();
    let loadedAt = Date.now();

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

      const messageVal = form.elements.message.value.trim();
      const linkMatches = messageVal.match(/(?:https?:\/\/|www\.)\S+/gi) || [];
      if (linkMatches.length >= 3) {
        setErr(fields[2], 'Please remove extra links before sending.');
        fields[2].input.focus();
        statusEl.textContent = 'Too many links in message.';
        return;
      }

      const honeypotVal = form.elements.website ? form.elements.website.value.trim() : '';
      if (honeypotVal) {
        form.reset();
        form.hidden = true;
        successBox.hidden = false;
        statusEl.textContent = '';
        successBox.setAttribute('tabindex', '-1');
        successBox.focus();
        return;
      }

      const turnstileToken = turnstile.getToken();
      if (turnstile.enabled && !turnstileToken) {
        turnstile.setError('Complete the verification check first.');
        statusEl.textContent = 'Complete the verification check above.';
        return;
      }
      turnstile.setError('');

      const payload = {
        name: form.elements.name.value.trim(),
        reply: form.elements.reply.value.trim(),
        message: messageVal,
        website: form.elements.website ? form.elements.website.value : '',
        elapsedMs: Date.now() - loadedAt,
        ...(turnstile.enabled ? { turnstileToken } : {}),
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
        turnstile.reset();
        form.hidden = true;
        successBox.hidden = false;
        statusEl.textContent = '';
        successBox.setAttribute('tabindex', '-1');
        successBox.focus();
      } catch {
        statusEl.textContent = 'Network error — check your connection and retry.';
      } finally {
        if (turnstile.enabled && !form.hidden) {
          turnstile.reset();
        }
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Message';
      }
    });

    if (sendAnother) {
      sendAnother.addEventListener('click', () => {
        successBox.hidden = true;
        form.hidden = false;
        statusEl.textContent = '';
        loadedAt = Date.now();
        form.elements.name.focus();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initViscousFluid();
    initFlowStrip();
    initJourneyTabs();
    initBeyondFilter();
    initPrinciples();
    initCaseSheet();
    initFlashyGlass();
    initReveal();
    initMobileMenu();
    initActiveNav();
    initContactForm();
  });
})();
