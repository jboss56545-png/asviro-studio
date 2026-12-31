/* ==========================================================================
   ASVIRO Studio — Creative Motion System, Custom Cursor, Magnetic CTAs,
   Isometric SVG Parallax/Pause, GSAP ScrollTrigger & Sculptural Three.js Hero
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
  var finePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: fine) and (hover: hover)').matches);

  if (!reducedMotion) {
    document.documentElement.classList.add('iso-js');
  }

  var yearEl = byId('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var tsInput = byId('contact-ts');
  if (tsInput) tsInput.value = String(Date.now());

  /* Pause all continuous animations when tab is hidden */
  document.addEventListener('visibilitychange', function () {
    document.documentElement.classList.toggle('is-page-hidden', document.hidden);
  });

  /* ========================================================================
     1. Scroll Progress, Header State & Section Rail Indicator
     ======================================================================== */

  var progressBar = byId('scroll-progress');
  var siteHeader = byId('site-header');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-desktop .nav-link'));
  var railItems = Array.prototype.slice.call(document.querySelectorAll('#section-rail .rail-item'));
  var trackedSections = ['hero', 'projects', 'about', 'services', 'process', 'contact']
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

  if ('IntersectionObserver' in window && trackedSections.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        var activeHref = '#' + id;

        navLinks.forEach(function (link) {
          var isMatch = link.getAttribute('href') === activeHref;
          link.classList.toggle('is-active', isMatch);
          if (isMatch) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });

        railItems.forEach(function (item) {
          var isMatch = item.getAttribute('data-section') === id;
          item.classList.toggle('is-active', isMatch);
          if (isMatch) item.setAttribute('aria-current', 'location');
          else item.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-32% 0px -52% 0px', threshold: 0 });

    trackedSections.forEach(function (sec) {
      sectionObserver.observe(sec);
    });
  }

  /* ========================================================================
     2. Mobile Navigation Drawer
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
        : '<line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="17" x2="21" y2="17"/>';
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
     3. Custom Desktop Cursor & Magnetic CTA Buttons
     ======================================================================== */

  if (finePointer && !reducedMotion) {
    var cursorWrap = byId('studio-cursor');
    var cursorDot = byId('cursor-dot');
    var cursorRing = byId('cursor-ring');

    if (cursorWrap && cursorDot && cursorRing) {
      document.documentElement.classList.add('has-custom-cursor');
      var cx = -100;
      var cy = -100;
      var rx = -100;
      var ry = -100;
      var cursorActive = false;
      var cursorRaf = null;

      function renderCursor() {
        rx += (cx - rx) * 0.18;
        ry += (cy - ry) * 0.18;
        cursorDot.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
        cursorRing.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
        if (Math.abs(cx - rx) > 0.2 || Math.abs(cy - ry) > 0.2) {
          cursorRaf = requestAnimationFrame(renderCursor);
        } else {
          cursorRaf = null;
        }
      }

      document.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        cx = e.clientX;
        cy = e.clientY;
        if (!cursorActive) {
          cursorActive = true;
          rx = cx;
          ry = cy;
          cursorWrap.classList.add('is-visible');
        }
        if (!cursorRaf) cursorRaf = requestAnimationFrame(renderCursor);
      }, { passive: true });

      document.addEventListener('pointerleave', function () {
        cursorActive = false;
        cursorWrap.classList.remove('is-visible', 'is-action', 'is-view');
      });

      document.querySelectorAll('[data-cursor]').forEach(function (el) {
        var mode = el.getAttribute('data-cursor');
        el.addEventListener('pointerenter', function () {
          cursorWrap.classList.toggle('is-action', mode === 'action');
          cursorWrap.classList.toggle('is-view', mode === 'view');
        });
        el.addEventListener('pointerleave', function () {
          cursorWrap.classList.remove('is-action', 'is-view');
        });
      });
    }

    /* Magnetic CTA Pull */
    document.querySelectorAll('.is-magnetic').forEach(function (btn) {
      var magRaf = null;
      var mx = 0;
      var my = 0;

      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        mx = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
        my = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
        if (!magRaf) {
          magRaf = requestAnimationFrame(function () {
            magRaf = null;
            btn.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px,0)';
          });
        }
      });

      btn.addEventListener('pointerleave', function () {
        btn.style.transform = '';
      });
    });
  }

  /* ========================================================================
     4. Project Showcases & Studio Geometry: Off-Screen Pause, Draw-In & Tilt
     ======================================================================== */

  var showcases = Array.prototype.slice.call(document.querySelectorAll('.project-showcase'));
  var identityVisual = byId('identity-visual');

  if ('IntersectionObserver' in window) {
    var visualObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        var visible = entry.isIntersecting;
        el.classList.toggle('is-inview', visible);
        if (visible) el.classList.add('is-drawn');
      });
    }, { threshold: 0.12 });

    showcases.forEach(function (card) { visualObserver.observe(card); });
    if (identityVisual) visualObserver.observe(identityVisual);
  } else {
    showcases.forEach(function (card) { card.classList.add('is-inview', 'is-drawn'); });
    if (identityVisual) identityVisual.classList.add('is-inview');
  }

  var desktopQuery = window.matchMedia && window.matchMedia('(pointer: fine) and (min-width: 900px)');
  if (!reducedMotion && desktopQuery && desktopQuery.matches) {
    showcases.forEach(function (card) {
      var stage = card.querySelector('.iso-stage');
      if (!stage) return;
      var rafPending = false;
      var tx = 0;
      var ty = 0;

      function applyTilt() {
        rafPending = false;
        stage.style.setProperty('--tilt-x', (tx * 6).toFixed(2) + 'deg');
        stage.style.setProperty('--tilt-y', (-ty * 5).toFixed(2) + 'deg');
        stage.style.setProperty('--px', (tx * 10).toFixed(2) + 'px');
        stage.style.setProperty('--py', (ty * 8).toFixed(2) + 'px');
      }

      stage.addEventListener('pointerenter', function () {
        stage.classList.add('is-tilting');
      });

      stage.addEventListener('pointermove', function (e) {
        var rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        tx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
        ty = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(applyTilt);
        }
      });

      stage.addEventListener('pointerleave', function () {
        stage.classList.remove('is-tilting');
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
        project_type: (byId('contact-service').value || 'Web Development').trim(),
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
     7. GSAP + ScrollTrigger Motion Choreography (Safe if CDN Fails)
     ======================================================================== */

  function initGSAP() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    var mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      /* Page-load hero wordmark character stagger + line-mask reveal */
      var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.wordmark-char', {
        yPercent: 110,
        opacity: 0,
        duration: 0.72,
        stagger: 0.045,
        clearProps: 'transform,opacity'
      })
      .from('.line-inner', {
        yPercent: 100,
        duration: 0.65,
        stagger: 0.1,
        clearProps: 'transform'
      }, '-=0.45')
      .from('.hero-entrance', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        clearProps: 'transform,opacity'
      }, '-=0.45');

      /* Section headline reveals */
      gsap.utils.toArray('.reveal-title').forEach(function (title) {
        gsap.from(title, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: title,
            start: 'top 86%',
            once: true
          }
        });
      });

      /* Process progress rail */
      var progressFill = byId('process-progress-fill');
      var processTimeline = byId('process-timeline');
      if (progressFill && processTimeline) {
        gsap.fromTo(progressFill, { scaleX: 0 }, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: processTimeline,
            start: 'top 82%',
            end: 'bottom 65%',
            scrub: 0.3
          }
        });
      }
    });

    /* Desktop-only alternating left/right editorial project entrances */
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
      showcases.forEach(function (item) {
        var fromLeft = item.classList.contains('layout-left');
        var visual = item.querySelector('.project-visual');
        var meta = item.querySelector('.project-meta');

        if (visual) {
          gsap.from(visual, {
            x: fromLeft ? -48 : 48,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: item,
              start: 'top 82%',
              once: true
            }
          });
        }
        if (meta) {
          gsap.from(meta, {
            x: fromLeft ? 32 : -32,
            opacity: 0,
            duration: 0.8,
            delay: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: item,
              start: 'top 82%',
              once: true
            }
          });
        }
      });
    });
  }

  /* ========================================================================
     8. Sculptural Geometric 3D Hero (Lazy-Loaded Three.js + Static Fallback)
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
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.z = 6.2;

    var sculpture = new THREE.Group();
    scene.add(sculpture);

    /* Outer faceted wireframe icosahedron (electric blue / cyan) */
    var outerGeo = new THREE.IcosahedronGeometry(1.75, 1);
    var outerEdges = new THREE.EdgesGeometry(outerGeo);
    var outerLines = new THREE.LineSegments(
      outerEdges,
      new THREE.LineBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.42 })
    );
    sculpture.add(outerLines);

    /* Inner geometric octahedron core (controlled violet) */
    var innerGeo = new THREE.OctahedronGeometry(0.92, 0);
    var innerEdges = new THREE.EdgesGeometry(innerGeo);
    var innerLines = new THREE.LineSegments(
      innerEdges,
      new THREE.LineBasicMaterial({ color: 0x8B5CF6, transparent: true, opacity: 0.72 })
    );
    sculpture.add(innerLines);

    /* Architectural orbital ring */
    var ringGeo = new THREE.RingGeometry(2.25, 2.275, 72);
    var ringMat = new THREE.MeshBasicMaterial({ color: 0x2563EB, side: THREE.DoubleSide, transparent: true, opacity: 0.35 });
    var orbitRing = new THREE.Mesh(ringGeo, ringMat);
    orbitRing.rotation.x = Math.PI * 0.36;
    orbitRing.rotation.y = Math.PI * 0.14;
    sculpture.add(orbitRing);

    /* 5 orbital product nodes */
    var nodeGeo = new THREE.SphereGeometry(0.065, 12, 12);
    var nodeMat = new THREE.MeshBasicMaterial({ color: 0x67E8F9 });
    for (var i = 0; i < 5; i++) {
      var angle = (i / 5) * Math.PI * 2;
      var node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(angle) * 2.26, Math.sin(angle) * 2.26, 0);
      orbitRing.add(node);
    }

    var mouseX = 0;
    var mouseY = 0;
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 0.45;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 0.35;
      }, { passive: true });
    }

    function resize() {
      var w = backdrop.clientWidth || 320;
      var h = backdrop.clientHeight || 320;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      sculpture.position.x = w >= 900 ? 1.55 : 0;
      sculpture.position.y = w >= 900 ? 0.1 : -0.25;
      sculpture.scale.setScalar(w >= 900 ? 1 : 0.72);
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
      outerLines.rotation.y += 0.0022;
      outerLines.rotation.x += 0.0009;
      innerLines.rotation.y -= 0.0038;
      innerLines.rotation.z += 0.0018;
      orbitRing.rotation.z += 0.0014;

      sculpture.rotation.y += (mouseX - sculpture.rotation.y) * 0.05;
      sculpture.rotation.x += (mouseY - sculpture.rotation.x) * 0.05;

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
          .catch(function () { /* Static geometric SVG fallback stays active */ });
      });
    }, { once: true });
  }
})();
