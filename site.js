(function () {
  var ft=document.querySelector('.fab-top');
  if (ft) { var upd=function(){ ft.classList.toggle('is-hidden', window.scrollY < 400); }; upd(); window.addEventListener('scroll', upd, {passive:true}); }
  var mq = window.matchMedia('(max-width: 899px)');
  var mobile = mq.matches;
  if (mobile) {
    var t = document.getElementById('m');
    var d = document.getElementById('d');
    var css = document.getElementById('css-d');
    if (css) css.remove();
    d.replaceWith(t.content.cloneNode(true));
  }
  var startMobile = mobile;
  mq.addEventListener('change', function (e) { if (e.matches !== startMobile) location.reload(); });


  // sticky header: compact on scroll
  var stickD = document.querySelector('.stick-d');
  if (stickD) {
    var onS = function () { stickD.classList.toggle('is-scrolled', window.scrollY > 10); };
    onS(); window.addEventListener('scroll', onS, { passive: true });
  }

  // GEO steps: start highlight when the list scrolls into view
  var gFirst = document.querySelector('.gstep');
  if (gFirst) {
    var gList = gFirst.parentElement;
    if ('IntersectionObserver' in window) {
      var gio = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) { if (en.isIntersecting) { gList.classList.add('gs-run'); gio.disconnect(); } });
      }, { threshold: 0.25 });
      gio.observe(gList);
    } else { gList.classList.add('gs-run'); }
  }

  // back to top
  document.querySelectorAll('a[href="#"][aria-label="맨 위로"]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });

  // mobile menu
  var tg = document.querySelector('[data-menu-toggle]');
  if (tg) {
    tg.addEventListener('click', function () {
      var open = tg.getAttribute('aria-expanded') !== 'true';
      tg.setAttribute('aria-expanded', open ? 'true' : 'false');
      tg.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      document.querySelectorAll('[data-if="menuOpen"]').forEach(function (el) { el.hidden = !open; });
      document.querySelectorAll('[data-if="menuClosed"]').forEach(function (el) { el.hidden = open; });
    });
  }

  // contact accordion
  var cur = 1;
  function setAcc(n) {
    cur = n;
    for (var i = 1; i <= 4; i++) {
      var on = i === n;
      document.querySelectorAll('[data-if="is' + i + '"]').forEach(function (el) { el.hidden = !on; });
      var head = document.querySelector('fieldset [data-acc="' + i + '"]');
      if (head) {
        head.setAttribute('aria-expanded', on ? 'true' : 'false');
        var chev = head.querySelector('span[aria-hidden="true"]:last-child');
        if (chev) chev.style.transform = 'rotate(' + (on ? 180 : 0) + 'deg)';
      }
    }
  }
  document.querySelectorAll('[data-acc]').forEach(function (b) {
    b.addEventListener('click', function () {
      var n = +b.getAttribute('data-acc');
      var isHead = b.closest('fieldset') && b === b.closest('fieldset').querySelector('[data-acc]');
      setAcc(isHead && cur === n ? 0 : n);
      if (!isHead) b.closest('form').querySelector('[data-acc="' + n + '"]').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  var send = document.querySelector('[data-send]');
  if (send) {
    var form = send.closest('form');
    var keys = ['hospital', 'region', 'dept', 'focus', 'website', 'compare', 'manager', 'contact'];
    var need = { hospital: 1, region: 1, dept: 1, focus: 1, website: 1, manager: 1, contact: 1 };
    var label = send.textContent;
    var showBox = function (name, on) {
      document.querySelectorAll('[data-if="' + name + '"]').forEach(function (el) { el.hidden = !on; });
    };
    var fail = function (msg) {
      document.querySelectorAll('[data-err-msg]').forEach(function (el) { el.textContent = msg; });
      showBox('sendErr', true);
    };
    send.addEventListener('click', function () {
      if (send.disabled) return;
      showBox('sendErr', false);
      var data = {}, missing = null;
      keys.forEach(function (k, i) {
        var el = document.getElementById('f' + (i + 1));
        var v = el ? el.value.trim() : '';
        data[k] = v;
        if (el) el.style.borderColor = need[k] && !v ? '#C8553D' : '#DADADA';
        if (need[k] && !v && !missing) missing = el;
      });
      var agree = form.querySelector('input[type="checkbox"]');
      if (missing) { fail('* 표시된 항목을 모두 입력해 주세요.'); missing.focus(); return; }
      if (!agree || !agree.checked) { fail('개인정보 수집·이용에 동의해 주세요.'); return; }
      var hp = form.querySelector('input[name="hp"]');
      data.hp = hp ? hp.value : '';
      data.consent = true;
      send.disabled = true;
      send.textContent = '보내는 중…';
      fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (res) {
          if (!res || !res.ok) throw new Error('fail');
          form.querySelectorAll('input').forEach(function (el) { el.disabled = true; });
          send.textContent = '신청 완료';
          showBox('sent', true);
        })
        .catch(function () {
          send.disabled = false;
          send.textContent = label;
          fail('신청을 보내지 못했어요. 잠시 후 다시 시도하시거나 카카오톡 오픈채팅으로 문의해 주세요.');
        });
    });
  }


  // report sample viewer
  var rOpenBtn = document.querySelector('[data-ropen]');
  if (rOpenBtn) {
    var rp = 1;
    var showR = function (n) {
      rp = (n + 8) % 9 + 1;
      document.querySelectorAll('[data-rimg]').forEach(function (img) { img.src = 'report/p' + rp + '.jpg'; });
      document.querySelectorAll('[data-rn]').forEach(function (el) { el.textContent = rp; });
      document.querySelectorAll('[data-rgo]').forEach(function (b) { b.style.borderColor = +b.getAttribute('data-rgo') === rp ? '#6FA84A' : 'transparent'; });
    };
    var setR = function (on) {
      document.querySelectorAll('[data-if="rOn"]').forEach(function (el) { el.hidden = !on; });
      document.documentElement.style.overflow = on ? 'hidden' : '';
    };
    document.querySelectorAll('[data-ropen]').forEach(function (b) { b.addEventListener('click', function () { showR(1); setR(true); }); });
    document.querySelectorAll('[data-rclose]').forEach(function (el) {
      el.addEventListener('click', function (e) { if (e.target === el || el.tagName === 'BUTTON') setR(false); });
    });
    document.querySelectorAll('[data-rprev]').forEach(function (b) { b.addEventListener('click', function () { showR(rp - 1); }); });
    document.querySelectorAll('[data-rnext]').forEach(function (b) { b.addEventListener('click', function () { showR(rp + 1); }); });
    document.querySelectorAll('[data-rgo]').forEach(function (b) { b.addEventListener('click', function () { showR(+b.getAttribute('data-rgo')); }); });
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('[data-if="rOn"]:not([hidden])') == null) return;
      if (e.key === 'Escape') setR(false); else if (e.key === 'ArrowLeft') showR(rp - 1); else if (e.key === 'ArrowRight') showR(rp + 1);
    });
  }

  if (mobile || !window.matchMedia('(pointer: fine)').matches) return;

  // cursor follower
  var dot = document.createElement('div');
  dot.setAttribute('aria-hidden', 'true');
  dot.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid #A7D27F;background:rgba(181,221,138,.18);pointer-events:none;opacity:0;transition:opacity .3s,transform .12s ease-out;z-index:9999';
  dot.innerHTML = '<span style="position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#6FA84A"></span>';
  document.body.appendChild(dot);
  document.addEventListener('mousemove', function (e) {
    dot.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    dot.style.opacity = '1';
  });
  document.documentElement.addEventListener('mouseleave', function () { dot.style.opacity = '0'; });

  // hero spotlight
  var spot = document.querySelector('[data-spot]');
  if (spot) {
    spot.addEventListener('mousemove', function (e) {
      var r = spot.getBoundingClientRect();
      spot.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      spot.style.setProperty('--my', (e.clientY - r.top) + 'px');
      spot.style.setProperty('--spotO', '1');
    });
    spot.addEventListener('mouseleave', function () { spot.style.setProperty('--spotO', '0'); });
  }
})();
