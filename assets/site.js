/* ============================================================
   Amgence — site behaviour
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------
     Nav: scroll state, progress bar, mobile menu, scrollspy
     --------------------------------------------------------- */
  var nav = $('#nav');
  var progress = $('#scrollProgress');
  var navToggle = $('#navToggle');
  var navLinks = $('#navLinks');

  function onScroll() {
    var top = window.pageYOffset || document.documentElement.scrollTop;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (max > 0 ? (top / max) * 100 : 0).toFixed(2) + '%';
    if (nav) nav.classList.toggle('scrolled', top > 20);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('#navLinks a').forEach(function (a) {
      a.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // scrollspy
  var spyLinks = $$('#navLinks a[data-nav]');
  var spyTargets = spyLinks.map(function (a) { return document.getElementById(a.getAttribute('data-nav')); });
  if ('IntersectionObserver' in window && spyTargets.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        spyLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('data-nav') === id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spyTargets.forEach(function (t) { if (t) spy.observe(t); });
  }

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  var revealables = $$('[data-reveal]');
  window.__revealReady = true;
  if (reduce || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('in'); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        ro.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealables.forEach(function (el) { ro.observe(el); });
  }

  /* ---------------------------------------------------------
     Toast
     --------------------------------------------------------- */
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('in'); });
    window.setTimeout(function () {
      t.classList.remove('in');
      window.setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400);
    }, 2600);
  }

  /* ---------------------------------------------------------
     Number tween
     --------------------------------------------------------- */
  function tween(el, from, to, dur) {
    if (!el) return;
    if (reduce || from === to) { el.textContent = to; return; }
    var start = performance.now();
    function frame(now) {
      var k = Math.min(1, (now - start) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------
     Tile Merge — the playable board
     --------------------------------------------------------- */
  var boardEl = $('#board');
  var overlay = $('#boardOverlay');
  var overlayKicker = $('#overlayKicker');
  var overlayScore = $('#overlayScore');
  var scoreVal = $('#scoreVal');
  var bestVal = $('#bestVal');

  var game = null;
  var lastScore = 0;

  function bestKey(n) { return 'amgence.wristplay.best.' + n; }

  if (boardEl && window.TileMergeGame) {
    game = new window.TileMergeGame({
      root: boardEl,
      size: 4,
      storageKey: bestKey(4),
      onChange: function (score, best) {
        tween(scoreVal, lastScore, score, 260);
        lastScore = score;
        if (bestVal) bestVal.textContent = best;
      },
      onOver: function (score) {
        if (!overlay) return;
        if (overlayKicker) overlayKicker.textContent = 'Board full';
        if (overlayScore) overlayScore.textContent = score;
        overlay.hidden = false;
      },
      onWin: function () {
        toast('2048 reached — keep going');
      }
    });

    // board size switch
    $$('.seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var n = parseInt(btn.getAttribute('data-size'), 10);
        $$('.seg-btn').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        game.storageKey = bestKey(n);
        game.setSize(n);
        lastScore = 0;
        if (scoreVal) scoreVal.textContent = '0';
        if (bestVal) bestVal.textContent = game.best();
        if (overlay) overlay.hidden = true;
        if (watchGame) { watchSize = n; watchGame.setSize(n); updateWatchLabel(); }
      });
    });

    // new game
    $$('[data-new-game]').forEach(function (b) {
      b.addEventListener('click', function () {
        game.newGame();
        lastScore = 0;
        if (scoreVal) scoreVal.textContent = '0';
        if (overlay) overlay.hidden = true;
      });
    });

    // undo
    $$('[data-undo]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (game.undo()) {
          lastScore = game.score;
          if (scoreVal) scoreVal.textContent = game.score;
          if (overlay) overlay.hidden = true;
        }
      });
    });

    // d-pad
    $$('[data-move]').forEach(function (b) {
      b.addEventListener('click', function () {
        game.move(b.getAttribute('data-move'));
      });
    });

    // keyboard — only while the board is on screen
    var boardVisible = false;
    if ('IntersectionObserver' in window) {
      var bo = new IntersectionObserver(function (entries) {
        boardVisible = entries[0].isIntersecting;
      }, { threshold: 0.25 });
      bo.observe(boardEl);
    } else { boardVisible = true; }

    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      var map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
                  w: 'up', s: 'down', a: 'left', d: 'right',
                  W: 'up', S: 'down', A: 'left', D: 'right' };
      var dir = map[e.key];
      if (dir && boardVisible) {
        e.preventDefault();
        game.move(dir);
        return;
      }
      if ((e.key === 'u' || e.key === 'U') && boardVisible) { game.undo(); lastScore = game.score; }
      if ((e.key === 'n' || e.key === 'N') && boardVisible) {
        game.newGame(); lastScore = 0;
        if (scoreVal) scoreVal.textContent = '0';
        if (overlay) overlay.hidden = true;
      }
    });

    // swipe
    var sx = 0, sy = 0, tracking = false;
    boardEl.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    boardEl.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
      if (Math.abs(dx) > Math.abs(dy)) game.move(dx > 0 ? 'right' : 'left');
      else game.move(dy > 0 ? 'down' : 'up');
    }, { passive: true });

    // stop the page from scrolling while the board is being swiped
    boardEl.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  }

  /* ---------------------------------------------------------
     The watch — an attract-mode demo of the same engine
     --------------------------------------------------------- */
  var watchGame = null;
  var watchSize = 4;
  var watchScoreEl = $('[data-watch-score]');
  var watchBestEl = $('[data-watch-best]');
  var watchBoard = $('#watchBoard');

  function watchFont(n) {
    return n <= 4 ? '17px' : (n === 5 ? '13.5px' : '11px');
  }

  function updateWatchLabel() {
    var l = $('[data-watch-size]');
    if (l) l.textContent = watchSize + '\u00d7' + watchSize;
    if (watchBoard) watchBoard.style.setProperty('--tile-fs', watchFont(watchSize));
  }

  if (watchBoard && window.TileMergeGame) {
    watchGame = new window.TileMergeGame({
      root: watchBoard,
      size: 4,
      gap: 4,
      tileFs: '17px',
      radius: 8,
      onChange: function (score, best) {
        if (watchScoreEl) watchScoreEl.textContent = score;
        if (watchBestEl) watchBestEl.textContent = Math.max(best, score);
      }
    });
    updateWatchLabel();

    var watchTimer = null;
    function tick() {
      if (!watchGame || watchGame.over) { watchGame.newGame(); }
      var dir = watchGame.bestMove();
      if (dir) watchGame.move(dir);
      watchTimer = window.setTimeout(tick, reduce ? 1200 : 380);
    }
    if (!reduce) watchTimer = window.setTimeout(tick, 900);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { window.clearTimeout(watchTimer); watchTimer = null; }
      else if (!watchTimer && !reduce) { watchTimer = window.setTimeout(tick, 600); }
    });
  }

  /* ---------------------------------------------------------
     FAQ — one open at a time
     --------------------------------------------------------- */
  var qas = $$('.qa');
  qas.forEach(function (qa) {
    qa.addEventListener('toggle', function () {
      if (!qa.open) return;
      qas.forEach(function (other) { if (other !== qa) other.open = false; });
    });
  });

  /* ---------------------------------------------------------
     Modal
     --------------------------------------------------------- */
  var modal = $('#appModal');
  var lastFocus = null;

  function openModal() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var x = $('.modal-x', modal);
    if (x) x.focus();
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $$('[data-open-app]').forEach(function (b) { b.addEventListener('click', openModal); });
  $$('[data-close-app]').forEach(function (b) { b.addEventListener('click', closeModal); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); }
  });

  /* ---------------------------------------------------------
     Copy the contact address
     --------------------------------------------------------- */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.getAttribute('data-copy');
      var label = $('[data-copy-text]', btn);
      var original = btn.getAttribute('data-copy-label') || (label ? label.textContent : '');
      function done() {
        if (label) label.textContent = 'Copied';
        btn.classList.add('copied');
        window.setTimeout(function () {
          if (label) label.textContent = original;
          btn.classList.remove('copied');
        }, 1900);
      }
      function fallbackCopy() {
        var ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, value.length);
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        if (ok) done();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  });

  /* ---------------------------------------------------------
     Smooth anchor scrolling with a header offset
     --------------------------------------------------------- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset - 84;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });
})();
