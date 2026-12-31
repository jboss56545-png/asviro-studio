/* ==========================================================================
   ASVIRO Studio — Visual-First Interactions, Isometric SVG Motion, GSAP & Three.js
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

  if (!reducedMotion) {
    document.documentElement.classList.add('iso-js');
  }

  var yearEl = byId('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var tsInput = byId('contact-ts');
  if (tsInput) tsInput.value = String(Date.now());

  /* Pause all looping SVG animations whenever browser tab is hidden */
  document.addEventListener('visibilitychange', function () {
    document.documentElement.classList.toggle('is-page-hidden', document.hidden);
  });

  /* ========================================================================
     1. Single Shared Product State (Synced Across Project Slides & Three.js)
     ======================================================================== */

  var PRODUCT_KEYS = ['cbt', 'lab', 'habit', 'ekagrata', 'winter'];
  var state = {
    selectedProduct: 'cbt',
    listeners: []
  };

  function subscribeProduct(fn) {
    state.listeners.push(fn);
  }

  function setSelectedProduct(key) {
    if (PRODUCT_KEYS.indexOf(key) === -1 || state.selectedProduct === key) return;
    state.selectedProduct = key;
    state.listeners.forEach(function (fn) {
      fn(key);
    });
  }

  /* ========================================================================
     2. Header Scroll State, GPU Progress Bar & Active Nav Highlight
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
      var ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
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
     3. Mobile Navigation Drawer
     ======================================================================== */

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
     4. Project Slides: Swipe Dots, Draw-In, Off-Screen Pause & Desktop 3D Tilt
     ======================================================================== */

  var deck = byId('projects-list');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.project-slide'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('#projects-dots .deck-dot'));

  function syncDots(activeKey) {
    var activeIdx = Math.max(0, PRODUCT_KEYS.indexOf(activeKey));
    dots.forEach(function (dot, idx) {
      var isCurrent = idx === activeIdx;
      dot.classList.toggle('is-active', isCurrent);
      dot.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });
  }

  subscribeProduct(syncDots);

  dots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      var idx = Number(dot.getAttribute('data-slide-index')) || 0;
      var targetSlide = slides[idx];
      if (targetSlide && deck) {
        targetSlide.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
        setSelectedProduct(PRODUCT_KEYS[idx]);
      }
    });
  });

  /* Active product sync + pause off-screen SVG animations + trigger draw-in */
  if ('IntersectionObserver' in window && slides.length) {
    var slideVisObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var slide = entry.target;
        var visible = entry.isIntersecting;
        slide.classList.toggle('is-inview', visible);
        if (visible) {
          slide.classList.add('is-drawn');
        }
        if (visible && entry.intersectionRatio >= 0.45) {
          var key = slide.getAttribute('data-product-key');
          if (key) setSelectedProduct(key);
        }
      });
    }, { threshold: [0.08, 0.45] });

    slides.forEach(function (slide) {
      slideVisObserver.observe(slide);
    });
  } else {
    slides.forEach(function (slide) {
      slide.classList.add('is-inview', 'is-drawn');
    });
  }

  /* Desktop-only layered parallax and 3D tilt (fine pointer + >= 900px + no reduced motion) */
  var desktopTiltQuery = window.matchMedia && window.matchMedia('(pointer: fine) and (min-width: 900px)');

  if (!reducedMotion && desktopTiltQuery && desktopTiltQuery.matches) {
    slides.forEach(function (slide) {
      var stage = slide.querySelector('.iso-stage');
      if (!stage) return;
      var rafPending = false;
      var targetX = 0;
      var targetY = 0;

      function applyTilt() {
        rafPending = false;
        stage.style.setProperty('--tilt-x', (targetX * 6).toFixed(2) + 'deg');
        stage.style.setProperty('--tilt-y', (-targetY * 5).toFixed(2) + 'deg');
        stage.style.setProperty('--px', (targetX * 9).toFixed(2) + 'px');
        stage.style.setProperty('--py', (targetY * 7).toFixed(2) + 'px');
      }

      slide.addEventListener('pointerenter', function () {
        stage.classList.add('is-tilting');
      });

      slide.addEventListener('pointermove', function (e) {
        var rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
        targetY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(applyTilt);
        }
      });

      slide.addEventListener('pointerleave', function () {
        stage.classList.remove('is-tilting');
        targetX = 0;
        targetY = 0;
        stage.style.setProperty('--tilt-x', '0deg');
        stage.style.setProperty('--tilt-y', '0deg');
        stage.style.setProperty('--px', '0px');
        stage.style.setProperty('--py', '0px');
      });
    });
  }

  /* ========================================================================
     5. Service Pre-Selection & Copy Email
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
     6. Contact Form Validation & Submission (Matches api/contact.js)
     ======================================================================== */

  var contactForm = byId('contact-form');
  var statusBox = byId('form-status');
  var submitBtn = byId('contact-submit-btn');
  var submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  var fieldValidators = {
    'contact-name': {
      errId: 'error-name',
      check: function (v) { return v.length >= 2 ? '' : 'Enter your name (min 2 chars).'; }
    },
    'contact-email': {
      errId: 'error-email',
      check: function (v) { return emailPattern.test(v) ? '' : 'Enter a valid email address.'; }
    },
    'contact-subject': {
      errId: 'error-subject',
      check: function (v) { return v.length >= 2 ? '' : 'Enter a short subject.'; }
    },
    'contact-message': {
      errId: 'error-message',
      check: function (v) { return v.length >= 10 ? '' : 'Share at least 10 characters.'; }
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
    if (submitLabel) submitLabel.textContent = isSending ? 'Sending...' : 'Send Enquiry →';
  }

  if (contactForm) {
    contactForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      var allValid = Object.keys(fieldValidators).reduce(function (ok, id) {
        return validateField(id) && ok;
      }, true);

      if (!allValid) {
        showStatus('error', 'Please fix the highlighted fields.');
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
      showStatus('loading', 'Sending your enquiry...');

      try {
        var response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });

        var result = {};
        try { result = await response.json(); } catch (_) { result = {}; }

        if (!response.ok || !result.success) {
          var errMsg = result.message || 'Unable to send right now.';
          showStatus('error', escapeHtml(errMsg) + ' Email us at <a href="mailto:asvirostudio@gmail.com">asvirostudio@gmail.com</a>.');
        } else {
          showStatus('success', 'Thanks, ' + escapeHtml(payload.name) + '. Your enquiry was sent.');
          contactForm.reset();
          Object.keys(fieldValidators).forEach(function (id) {
            var el = byId(id);
            if (el) { el.classList.remove('is-valid', 'is-invalid'); el.removeAttribute('aria-invalid'); }
          });
          if (tsInput) tsInput.value = String(Date.now());
        }
      } catch (_) {
        showStatus('error', 'Network error. Email us at <a href="mailto:asvirostudio@gmail.com">asvirostudio@gmail.com</a>.');
      } finally {
        setSubmitting(false);
      }
    });
  }

  /* ========================================================================
     7. Pinned GSAP ScrollTrigger (Transform & Opacity Only, Safe on CDN Fail)
     ======================================================================== */

  function initGSAP() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    var mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      gsap.from('.hero-entrance', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });

      var progressFill = byId('process-progress-fill');
      var processTimeline = byId('process-timeline');
      if (progressFill && processTimeline) {
        gsap.fromTo(progressFill, { scaleX: 0 }, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: processTimeline,
            start: 'top 80%',
            end: 'bottom 60%',
            scrub: 0.3
          }
        });
      }
    });

    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
      slides.forEach(function (slide, idx) {
        var nextSlide = slides[idx + 1];
        if (!nextSlide) return;
        gsap.to(slide, {
          scale: 0.96,
          opacity: 0.85,
          ease: 'none',
          scrollTrigger: {
            trigger: nextSlide,
            start: 'top 85%',
            end: 'top 25%',
            scrub: 0.3
          }
        });
      });
    });
  }

  /* ========================================================================
     8. Lightweight Three.js Hero (5 Connected Product Nodes, Lazy-Loaded)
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
    camera.position.z = 5.6;

    var group = new THREE.Group();
    scene.add(group);

    var coords = [
      [1.2, 1.0, 0.1],
      [2.6, 0.5, -0.2],
      [2.2, -0.9, 0.2],
      [0.6, -1.1, 0.1],
      [0.2, 0.2, -0.2]
    ];
    var nodeColors = [0x3B82F6, 0x10B981, 0xF59E0B, 0x8B5CF6, 0xF43F5E];
    var nodeGeo = new THREE.SphereGeometry(0.14, 16, 16);
    var nodes = {};
    var points = [];

    PRODUCT_KEYS.forEach(function (key, i) {
      var mat = new THREE.MeshBasicMaterial({ color: nodeColors[i] });
      var mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(coords[i][0], coords[i][1], coords[i][2]);
      group.add(mesh);
      nodes[key] = mesh;
      points.push(mesh.position.clone());
    });

    var edgePairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 3], [1, 4]];
    var linePositions = [];
    edgePairs.forEach(function (pair) {
      var a = points[pair[0]];
      var b = points[pair[1]];
      linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    });

    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    var lineMat = new THREE.LineBasicMaterial({ color: 0x818CF8, transparent: true, opacity: 0.28 });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    function syncActiveNode(activeKey) {
      PRODUCT_KEYS.forEach(function (key) {
        var mesh = nodes[key];
        if (!mesh) return;
        mesh.userData.targetScale = key === activeKey ? 1.6 : 0.9;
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
      group.rotation.y += 0.002;
      group.rotation.x = Math.sin(Date.now() * 0.0004) * 0.07;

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

  initGSAP();

  if (shouldEnableWebGL()) {
    var scheduleThree = window.requestIdleCallback || function (cb) { setTimeout(cb, 350); };
    window.addEventListener('load', function () {
      scheduleThree(function () {
        import('https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.min.js')
          .then(mountThreeScene)
          .catch(function () { /* Static CSS fallback stays active */ });
      });
    }, { once: true });
  }
})();
