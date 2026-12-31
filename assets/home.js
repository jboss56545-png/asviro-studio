/* ==========================================================================
   ASVIRO Studio — Homepage Interactions, Shared Product State, GSAP & Three.js
   ========================================================================== */

(function () {
  'use strict';

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var reducedMotion = Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  /* Footer year & form timestamp */
  var yearEl = byId('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var tsInput = byId('contact-ts');
  if (tsInput) tsInput.value = String(Date.now());

  /* ========================================================================
     1. Single Shared Product State (Console + Three.js 5-Node Scene)
     ======================================================================== */

  var PRODUCT_KEYS = ['cbt', 'lab', 'habit', 'ekagrata', 'winter'];
  var PRODUCTS = {
    cbt: {
      title: 'ASVIRO CBT Test Studio',
      route: 'EdTech',
      desc: 'Practice timed computer-based exams, build custom question sets, and review explanations with the built-in AI Study Coach.',
      visualLabel: 'Core Workspace Modules',
      visualMetric: '/cbt/',
      bars: [
        { text: 'Exam Timer', lit: true },
        { text: 'Palette', lit: true },
        { text: 'Test Builder', lit: true },
        { text: 'AI Coach', lit: false }
      ],
      chips: ['Timed Exam UI', 'Custom Test Builder', 'AI Study Coach'],
      url: '/cbt/'
    },
    lab: {
      title: 'ASVIRO Practical Lab',
      route: '95 Virtual Labs',
      desc: 'Explore 95 interactive simulations across Physics, Chemistry, Biology, and Calculus — adjust variables and watch live outputs update.',
      visualLabel: 'Interactive STEM Sandbox',
      visualMetric: '/practical-lab/',
      bars: [
        { text: 'Physics', lit: true },
        { text: 'Chemistry', lit: true },
        { text: 'Biology', lit: true },
        { text: 'Calculus', lit: true }
      ],
      chips: ['95 STEM Labs', 'Live Controls', 'Browser-Native'],
      url: '/practical-lab/'
    },
    habit: {
      title: 'HabitTracker Pro',
      route: 'Productivity',
      desc: 'Track daily priorities, build consecutive streaks, and review your consistency heatmap with private on-device storage.',
      visualLabel: 'Consistency Engine',
      visualMetric: '/habit-tracker/',
      bars: [
        { text: 'Check-Ins', lit: true },
        { text: 'Streaks', lit: true },
        { text: 'Heatmap', lit: true },
        { text: 'No Login', lit: false }
      ],
      chips: ['Daily Check-Ins', 'Streak Counter', 'Private Storage'],
      url: '/habit-tracker/'
    },
    ekagrata: {
      title: 'Ekagrata Focus System',
      route: 'Deep Focus',
      desc: 'Lock in a single study goal and work through distraction-free countdown sessions inside a calm, low-glare dark workspace.',
      visualLabel: 'Single-Task Workspace',
      visualMetric: '/ekagrata/',
      bars: [
        { text: '1 Goal Lock', lit: true },
        { text: 'Calm UI', lit: true },
        { text: 'Timer', lit: true },
        { text: 'Zero Noise', lit: false }
      ],
      chips: ['Precision Timer', 'Single-Goal Lock', 'Low-Glare Dark UI'],
      url: '/ekagrata/'
    },
    winter: {
      title: 'Winter Arc',
      route: 'Behavioral System',
      desc: 'Turn seasonal self-improvement goals into structured daily quests, weekly milestones, and clear visual progress.',
      visualLabel: 'Multi-Week Sprint Engine',
      visualMetric: '/winter-arc/',
      bars: [
        { text: 'Daily Quests', lit: true },
        { text: 'Milestones', lit: true },
        { text: 'Progress', lit: true },
        { text: 'Review', lit: false }
      ],
      chips: ['Daily Quests', 'Weekly Milestones', 'Visual Progress'],
      url: '/winter-arc/'
    }
  };

  var state = {
    selectedProduct: 'cbt',
    listeners: []
  };

  function subscribeProduct(fn) {
    state.listeners.push(fn);
  }

  function setSelectedProduct(key) {
    if (!PRODUCTS[key]) return;
    state.selectedProduct = key;
    state.listeners.forEach(function (fn) {
      fn(key, PRODUCTS[key]);
    });
  }

  /* ========================================================================
     2. Header Scroll State, Progress Line & Active Section Highlight
     ======================================================================== */

  var progressBar = byId('scroll-progress');
  var siteHeader = byId('site-header');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-desktop .nav-link'));
  var trackedSections = ['projects', 'services', 'process', 'about', 'contact']
    .map(byId)
    .filter(Boolean);

  function updateScrollUI() {
    var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && docHeight > 0) {
      progressBar.style.width = Math.min(100, (scrollTop / docHeight) * 100) + '%';
    }
    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', scrollTop > 24);
    }
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  if ('IntersectionObserver' in window && trackedSections.length && navLinks.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var activeId = '#' + entry.target.id;
        navLinks.forEach(function (link) {
          var isMatch = link.getAttribute('href') === activeId;
          link.classList.toggle('is-active', isMatch);
          if (isMatch) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });

    trackedSections.forEach(function (sec) {
      sectionObserver.observe(sec);
    });
  }

  /* ========================================================================
     3. Studio Banner Dismiss & Mobile Navigation Drawer
     ======================================================================== */

  var studioBanner = byId('studio-banner');
  var bannerCloseBtn = byId('banner-close-btn');
  if (studioBanner && bannerCloseBtn) {
    bannerCloseBtn.addEventListener('click', function () {
      studioBanner.classList.add('is-hidden');
    });
  }

  var menuToggle = byId('mobile-menu-toggle');
  var menuIcon = byId('mobile-menu-icon');
  var mobileNav = byId('mobile-nav');

  function setMobileNav(open) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileNav.classList.toggle('is-open', open);
    mobileNav.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';

    if (menuIcon) {
      menuIcon.innerHTML = open
        ? '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'
        : '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>';
    }
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', function () {
      setMobileNav(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMobileNav(false); });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMobileNav(false);
  });

  /* ========================================================================
     4. Hero Product Console with Smooth Sliding Indicator & Swipe
     ======================================================================== */

  var consoleTabs = Array.prototype.slice.call(document.querySelectorAll('.console-tab'));
  var consoleIndicator = byId('console-indicator');
  var stageEl = byId('console-stage');
  var switchTimer = null;

  function moveConsoleIndicator(activeTab) {
    if (!consoleIndicator || !activeTab) return;
    consoleIndicator.style.width = activeTab.offsetWidth + 'px';
    consoleIndicator.style.transform = 'translateX(' + activeTab.offsetLeft + 'px)';
  }

  function renderConsole(key, item) {
    var activeTab = null;
    consoleTabs.forEach(function (tab) {
      var isSelected = tab.getAttribute('data-console-key') === key;
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (isSelected) activeTab = tab;
    });

    moveConsoleIndicator(activeTab);

    if (!stageEl) return;
    if (switchTimer) clearTimeout(switchTimer);
    stageEl.classList.add('is-switching');

    switchTimer = setTimeout(function () {
      var titleEl = byId('stage-title');
      var routeEl = byId('stage-route');
      var descEl = byId('stage-desc');
      var vLabelEl = byId('stage-visual-label');
      var vMetricEl = byId('stage-visual-metric');
      var vBarsEl = byId('stage-visual-bars');
      var chipsEl = byId('stage-chips');
      var linkEl = byId('stage-link');

      if (titleEl) titleEl.textContent = item.title;
      if (routeEl) routeEl.textContent = item.route;
      if (descEl) descEl.textContent = item.desc;
      if (vLabelEl) vLabelEl.textContent = item.visualLabel;
      if (vMetricEl) vMetricEl.textContent = item.visualMetric;
      if (vBarsEl) {
        vBarsEl.innerHTML = item.bars.map(function (b) {
          return '<span class="stage-vbar ' + (b.lit ? 'is-lit' : '') + '">' + escapeHtml(b.text) + '</span>';
        }).join('');
      }
      if (chipsEl) {
        chipsEl.innerHTML = item.chips.map(function (c) {
          return '<span class="chip">' + escapeHtml(c) + '</span>';
        }).join('');
      }
      if (linkEl) linkEl.setAttribute('href', item.url);

      stageEl.classList.remove('is-switching');
    }, reducedMotion ? 0 : 120);
  }

  subscribeProduct(renderConsole);

  consoleTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      setSelectedProduct(tab.getAttribute('data-console-key'));
    });
  });

  if (consoleTabs.length) {
    moveConsoleIndicator(consoleTabs[0]);
    window.addEventListener('resize', function () {
      var currentTab = document.querySelector('.console-tab[aria-selected="true"]');
      moveConsoleIndicator(currentTab);
    });
  }

  /* Touch swipe on console stage */
  if (stageEl) {
    var touchStartX = 0;
    stageEl.addEventListener('touchstart', function (e) {
      if (e.changedTouches && e.changedTouches[0]) touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    stageEl.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) {
        var idx = PRODUCT_KEYS.indexOf(state.selectedProduct);
        var nextIdx = dx < 0
          ? (idx + 1) % PRODUCT_KEYS.length
          : (idx - 1 + PRODUCT_KEYS.length) % PRODUCT_KEYS.length;
        setSelectedProduct(PRODUCT_KEYS[nextIdx]);
      }
    }, { passive: true });
  }

  /* ========================================================================
     5. Project Category Filter & Tap/Focus Preview Reveal
     ======================================================================== */

  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var projectCards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      projectCards.forEach(function (card) {
        var matches = filter === 'all' || card.getAttribute('data-category') === filter;
        card.hidden = !matches;
      });
    });
  });

  document.querySelectorAll('.preview-toggle').forEach(function (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var card = toggleBtn.closest('.project-card');
      if (!card) return;
      var isOpen = !card.classList.contains('is-preview-open');
      card.classList.toggle('is-preview-open', isOpen);
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      toggleBtn.textContent = isOpen ? 'Hide Preview' : 'Preview';
    });
  });

  /* ========================================================================
     6. Service Pre-Selection & Copy Email
     ======================================================================== */

  var serviceSelect = byId('contact-service');
  document.querySelectorAll('[data-select-service]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var targetService = trigger.getAttribute('data-select-service');
      if (serviceSelect && targetService) serviceSelect.value = targetService;
    });
  });

  var copyBtn = byId('copy-email-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = 'asvirostudio@gmail.com';
      function showCopied() {
        copyBtn.textContent = 'Copied';
        setTimeout(function () { copyBtn.textContent = 'Copy Email'; }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showCopied).catch(function () {
          copyBtn.textContent = email;
        });
      } else {
        var temp = document.createElement('input');
        temp.value = email;
        document.body.appendChild(temp);
        temp.select();
        try {
          document.execCommand('copy');
          showCopied();
        } catch (_) {
          copyBtn.textContent = email;
        }
        document.body.removeChild(temp);
      }
    });
  }

  /* ========================================================================
     7. Contact Form Validation & Submission (Matches api/contact.js)
     ======================================================================== */

  var contactForm = byId('contact-form');
  var statusBox = byId('form-status');
  var submitBtn = byId('contact-submit-btn');
  var submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  var fieldValidators = {
    'contact-name': {
      errId: 'error-name',
      check: function (v) { return v.length >= 2 ? '' : 'Please enter your name (at least 2 characters).'; }
    },
    'contact-email': {
      errId: 'error-email',
      check: function (v) { return emailPattern.test(v) ? '' : 'Please enter a valid email address.'; }
    },
    'contact-subject': {
      errId: 'error-subject',
      check: function (v) { return v.length >= 2 ? '' : 'Please enter a short subject (at least 2 characters).'; }
    },
    'contact-message': {
      errId: 'error-message',
      check: function (v) { return v.length >= 10 ? '' : 'Please share at least 10 characters about your project.'; }
    }
  };

  function validateField(id) {
    var cfg = fieldValidators[id];
    var input = byId(id);
    var errEl = cfg ? byId(cfg.errId) : null;
    if (!input || !cfg) return true;
    var msg = cfg.check((input.value || '').trim());
    if (errEl) errEl.textContent = msg;
    input.classList.toggle('is-invalid', Boolean(msg));
    input.classList.toggle('is-valid', !msg && input.value.trim().length > 0);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }

  Object.keys(fieldValidators).forEach(function (id) {
    var input = byId(id);
    if (!input) return;
    input.addEventListener('blur', function () { validateField(id); });
    input.addEventListener('input', function () {
      if (input.classList.contains('is-invalid')) validateField(id);
    });
  });

  function showStatus(type, htmlMessage) {
    if (!statusBox) return;
    statusBox.className = 'form-status is-visible is-' + type;
    statusBox.innerHTML = htmlMessage;
  }

  function setSubmitting(isSending) {
    if (!submitBtn) return;
    submitBtn.disabled = isSending;
    submitBtn.classList.toggle('is-loading', isSending);
    if (submitLabel) submitLabel.textContent = isSending ? 'Sending Enquiry...' : 'Send Project Enquiry →';
  }

  if (contactForm) {
    contactForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      var allValid = Object.keys(fieldValidators).reduce(function (ok, id) {
        return validateField(id) && ok;
      }, true);

      if (!allValid) {
        showStatus('error', 'Please fix the highlighted fields before sending.');
        var firstInvalid = contactForm.querySelector('.is-invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var payload = {
        name: (byId('contact-name').value || '').trim(),
        email: (byId('contact-email').value || '').trim(),
        project_type: (byId('contact-service').value || 'General Enquiry').trim(),
        subject: (byId('contact-subject').value || '').trim(),
        message: (byId('contact-message').value || '').trim(),
        botcheck: (byId('contact-website').value || '').trim()
      };

      setSubmitting(true);
      showStatus('loading', 'Submitting your project enquiry to ASVIRO Studio...');

      try {
        var response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });

        var result = {};
        try { result = await response.json(); } catch (_) { result = {}; }

        if (!response.ok || !result.success) {
          var errMsg = result.message || 'Unable to send your enquiry right now.';
          showStatus('error', escapeHtml(errMsg) + ' You can also email us directly at <a href="mailto:asvirostudio@gmail.com">asvirostudio@gmail.com</a>.');
        } else {
          showStatus('success', 'Thank you, ' + escapeHtml(payload.name) + '. Your enquiry has been sent successfully. We will reply via email.');
          contactForm.reset();
          Object.keys(fieldValidators).forEach(function (id) {
            var el = byId(id);
            if (el) { el.classList.remove('is-valid', 'is-invalid'); el.removeAttribute('aria-invalid'); }
          });
          if (tsInput) tsInput.value = String(Date.now());
        }
      } catch (_) {
        showStatus('error', 'Network error while connecting to the server. Please email us directly at <a href="mailto:asvirostudio@gmail.com">asvirostudio@gmail.com</a>.');
      } finally {
        setSubmitting(false);
      }
    });
  }

  /* ========================================================================
     8. Pinned GSAP ScrollTrigger (Safe if CDN Fails, Uses gsap.matchMedia)
     ======================================================================== */

  function initGSAP() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    var mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      /* 1) One hero entrance */
      gsap.from('.hero-entrance', {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });

      /* 2) Progress line through the 6 process stages */
      var progressFill = byId('process-progress-fill');
      var processTimeline = byId('process-timeline');
      if (progressFill && processTimeline) {
        gsap.fromTo(progressFill, { scaleY: 0 }, {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: processTimeline,
            start: 'top 75%',
            end: 'bottom 65%',
            scrub: 0.3
          }
        });
      }

      /* 3) Gentle stagger on project cards */
      gsap.from('.project-card', {
        y: 24,
        opacity: 0,
        duration: 0.55,
        stagger: 0.1,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#projects-list',
          start: 'top 82%',
          once: true
        }
      });
    });
  }

  /* ========================================================================
     9. Lightweight Three.js Hero (5 Connected Product Nodes, Lazy-Loaded)
     ======================================================================== */

  function shouldEnableWebGL() {
    if (reducedMotion) return false;
    if (navigator.connection && navigator.connection.saveData) return false;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return false;
    try {
      var testCanvas = document.createElement('canvas');
      return Boolean(window.WebGLRenderingContext && (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl')));
    } catch (_) {
      return false;
    }
  }

  function mountThreeScene(THREE) {
    var backdrop = byId('hero-3d-backdrop');
    var canvas = byId('hero-3d-canvas');
    if (!THREE || !backdrop || !canvas) return;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch (_) {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
    camera.position.z = 5.4;

    var group = new THREE.Group();
    scene.add(group);

    /* Five connected nodes representing the 5 ASVIRO products */
    var coords = [
      [-1.5, 0.9, 0.1],
      [1.4, 1.0, -0.2],
      [1.7, -0.6, 0.3],
      [-0.2, -1.2, 0.2],
      [-1.7, -0.5, -0.2]
    ];

    var nodeGeo = new THREE.SphereGeometry(0.16, 16, 16);
    var nodes = {};
    var points = [];

    PRODUCT_KEYS.forEach(function (key, i) {
      var mat = new THREE.MeshBasicMaterial({ color: 0x4F46E5 });
      var mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(coords[i][0], coords[i][1], coords[i][2]);
      group.add(mesh);
      nodes[key] = mesh;
      points.push(mesh.position.clone());
    });

    /* Connect the 5 nodes in a ring + cross links */
    var edgePairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 3], [1, 4]];
    var linePositions = [];
    edgePairs.forEach(function (pair) {
      var a = points[pair[0]];
      var b = points[pair[1]];
      linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    });

    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    var lineMat = new THREE.LineBasicMaterial({ color: 0x818CF8, transparent: true, opacity: 0.32 });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    function syncActiveNode(activeKey) {
      PRODUCT_KEYS.forEach(function (key) {
        var mesh = nodes[key];
        if (!mesh) return;
        var isSelected = key === activeKey;
        mesh.material.color.setHex(isSelected ? 0x818CF8 : 0x4F46E5);
        mesh.userData.targetScale = isSelected ? 1.65 : 0.9;
      });
    }

    subscribeProduct(syncActiveNode);
    syncActiveNode(state.selectedProduct);

    function resize() {
      var w = backdrop.clientWidth || 320;
      var h = backdrop.clientHeight || 320;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    var isVisible = true;
    var rafId = null;

    function animate() {
      if (!isVisible || document.hidden) {
        rafId = null;
        return;
      }
      group.rotation.y += 0.0025;
      group.rotation.x = Math.sin(Date.now() * 0.0004) * 0.08;

      PRODUCT_KEYS.forEach(function (key) {
        var mesh = nodes[key];
        var target = mesh.userData.targetScale || 1;
        var next = mesh.scale.x + (target - mesh.scale.x) * 0.1;
        mesh.scale.set(next, next, next);
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    }

    function startLoop() {
      if (!rafId && isVisible && !document.hidden) animate();
    }

    if ('IntersectionObserver' in window) {
      var visObserver = new IntersectionObserver(function (entries) {
        isVisible = Boolean(entries[0] && entries[0].isIntersecting);
        if (isVisible) startLoop();
      }, { threshold: 0.05 });
      visObserver.observe(backdrop);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) startLoop();
    });

    backdrop.classList.add('has-webgl');
    canvas.classList.add('is-ready');
    startLoop();
  }

  /* Run GSAP immediately, lazy-load Three.js after first paint */
  initGSAP();

  if (shouldEnableWebGL()) {
    var scheduleThree = window.requestIdleCallback || function (cb) { setTimeout(cb, 350); };
    window.addEventListener('load', function () {
      scheduleThree(function () {
        import('https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.min.js')
          .then(mountThreeScene)
          .catch(function () { /* Keep static CSS fallback silently */ });
      });
    }, { once: true });
  }
})();
