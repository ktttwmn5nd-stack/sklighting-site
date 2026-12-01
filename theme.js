/* =========================================================================
   세광산업조명 — 낮/밤 테마 스위치 + 히어로 낮↔밤 비교 슬라이더
   full.html(PC) · index.html(모바일) 공용
   ========================================================================= */
(function () {
  var d = document, html = d.documentElement, body = d.body;
  var KEY = 'skl-theme';
  var meta = d.querySelector('meta[name="theme-color"]');
  var nightColor = meta ? (meta.getAttribute('content') || '#070D1A') : '#070D1A';
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var cmp = d.getElementById('hcmp');
  var host = cmp ? cmp.parentElement : null;
  var pos = 50, tween = null;

  function setPos(p) {
    p = Math.max(1, Math.min(99, p));
    pos = p;
    if (!cmp) return;
    cmp.style.setProperty('--pos', p.toFixed(2) + '%');
    if (host) {
      host.style.setProperty('--pos', p.toFixed(2) + '%');
      /* 낮 모드에서 슬라이더를 밤 쪽으로 밀어 어두운 사진이 드러나면
         히어로 글자를 밝은 색 + 어두운 스크림으로 바꿔 항상 읽히게 한다.
         (낮 기본 위치 85%에서만 낮 글자색 유지) */
      if (host.classList) host.classList.toggle('is-hero-night', p < 84);
    }
    var h = d.querySelector('.hcmp__handle');
    if (h) {
      h.setAttribute('aria-valuenow', Math.round(p));
      h.setAttribute('aria-valuetext', '낮 ' + Math.round(p) + '% · 밤 ' + Math.round(100 - p) + '%');
    }
  }

  function animatePos(target) {
    if (!cmp) return;
    if (reduce || !window.requestAnimationFrame) { setPos(target); return; }
    if (tween) cancelAnimationFrame(tween);
    var start = pos, t0 = 0, dur = 760;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      setPos(start + (target - start) * e);
      if (k < 1) tween = requestAnimationFrame(step);
      else tween = null;
    }
    tween = requestAnimationFrame(step);
  }

  function swapImages(theme) {
    var list = d.querySelectorAll('img[data-day-src]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i], day = el.getAttribute('data-day-src');
      var night = el.getAttribute('data-night-src');
      if (!night) { night = el.getAttribute('src'); el.setAttribute('data-night-src', night); }
      var want = theme === 'day' ? day : night;
      if (el.getAttribute('src') !== want) el.setAttribute('src', want);
    }
  }

  function paint(theme) {
    swapImages(theme);
    html.setAttribute('data-theme', theme);
    body.setAttribute('data-theme', theme);
    if (meta) meta.setAttribute('content', theme === 'day' ? '#F4F7FB' : nightColor);
    var bs = d.querySelectorAll('[data-theme-set]');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-theme-set') === theme;
      bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) bs[i].classList.add('is-on'); else bs[i].classList.remove('is-on');
    }
  }

  function apply(theme, moveSlider) {
    paint(theme);
    try { localStorage.setItem(KEY, theme); } catch (e) { /* private mode */ }
    if (moveSlider) animatePos(theme === 'day' ? 85 : 15);
  }

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { saved = null; }
  paint(saved === 'day' ? 'day' : 'night');
  /* 첫 화면은 지금 테마에 맞춰 낮 85% · 밤 15%에서 시작한다(낮 모드에서 어두운 사진이
     글자 위로 절반 넘게 올라오지 않도록). */
  var startDay = (body.getAttribute('data-theme') || html.getAttribute('data-theme')) === 'day';
  var dp = cmp && cmp.getAttribute('data-pos') ? parseFloat(cmp.getAttribute('data-pos')) : 50;
  setPos(startDay ? 85 : (isNaN(dp) ? 50 : dp));

  /* 낮/밤 전환 버튼 */
  d.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-theme-set]') : null;
    if (!b) return;
    var t = b.getAttribute('data-theme-set');
    if (t !== 'day' && t !== 'night') return;
    if (body.getAttribute('data-theme') === t) { animatePos(t === 'day' ? 85 : 15); return; }
    apply(t, true);
  });

  /* 비교 슬라이더 드래그 · 키보드 */
  if (cmp) {
    var handle = d.querySelector('.hcmp__handle');
    var dragging = false;

    function pct(clientX) {
      var r = cmp.getBoundingClientRect();
      if (!r.width) return 50;
      return ((clientX - r.left) / r.width) * 100;
    }

    if (handle) {
      var onMove = function (e) {
        if (!dragging) return;
        setPos(pct(e.clientX));
        e.preventDefault();
      };
      var stop = function () {
        if (!dragging) return;
        dragging = false;
        cmp.classList.remove('is-drag');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('touchmove', onTouchMove);
      };
      var onMouseMove = function (e) { if (dragging) setPos(pct(e.clientX)); };
      var onTouchMove = function (e) {
        if (!dragging || !e.touches || !e.touches.length) return;
        setPos(pct(e.touches[0].clientX));
        if (e.cancelable) e.preventDefault();
      };
      handle.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button > 0) return;
        dragging = true;
        cmp.classList.add('is-drag');
        try { handle.setPointerCapture(e.pointerId); } catch (err) {}
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('touchmove', onTouchMove, { passive: false });
        e.preventDefault();
      });
      handle.addEventListener('pointerup', stop);
      handle.addEventListener('pointercancel', stop);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
      window.addEventListener('blur', stop);

      handle.addEventListener('keydown', function (e) {
        var s = e.shiftKey ? 10 : 3;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setPos(pos - s); e.preventDefault(); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setPos(pos + s); e.preventDefault(); }
        else if (e.key === 'Home') { setPos(2); e.preventDefault(); }
        else if (e.key === 'End') { setPos(98); e.preventDefault(); }
      });
    }

    /* 슬라이더를 한 번도 만지지 않은 방문자에게 손잡이를 살짝 알려주기 */
    if (!reduce) {
      var hinted = false;
      var hint = function () {
        if (hinted) return;
        hinted = true;
        var from = pos;
        /* 지금 테마의 글자색을 바꾸지 않는 범위에서만 살짝 움직인다 */
        var day = body.getAttribute('data-theme') === 'day';
        var seq = day
          ? [[Math.min(97, from + 8), 520], [from, 620]]
          : [[Math.max(3, from - 8), 520], [from, 620]];
        var i = 0;
        function run() {
          if (i >= seq.length) return;
          var to = seq[i][0], dur = seq[i][1], start = pos;
          i++;
          var s0 = 0;
          (function tick(t) {
            if (!s0) s0 = t;
            var k = Math.min(1, (t - s0) / dur);
            setPos(start + (to - start) * (1 - Math.cos(Math.PI * k)) / 2);
            if (k < 1) requestAnimationFrame(tick); else run();
          })(performance.now());
        }
        setTimeout(run, 1200);
      };
      if (window.IntersectionObserver) {
        new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { hint(); }
        }, { threshold: 0.35 }).observe(cmp);
      }
    }
  }

  /* 이미지 생성 실패 대비: 낮/밤 이미지가 없으면 기존 배경으로 */
  var imgs = cmp ? cmp.querySelectorAll('.hcmp__layer img') : [];
  for (var i = 0; i < imgs.length; i++) {
    imgs[i].addEventListener('error', function () { cmp.classList.add('hcmp--fallback'); });
  }
})();
