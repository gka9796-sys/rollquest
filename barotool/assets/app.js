/* 바로툴 허브 (BaroTool Hub) — 화면 연결·검색·필터·복사·딥링크 로직
 * 계산은 assets/calc.js, 이미지 처리는 assets/image.js 가 담당한다.
 */
(function () {
  'use strict';
  if (typeof Calc === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '원'; };
  var numStr = function (n, digits) {
    return Number(n).toLocaleString('ko-KR', { maximumFractionDigits: digits == null ? 2 : digits });
  };
  var today = function () {
    var d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  };
  var show = function (id, html) {
    var el = $(id);
    if (el) el.innerHTML = html;
  };
  var err = function (id, msg) {
    show(id, '<span class="err">' + esc(msg) + '</span>');
  };
  var big = function (text, small) {
    return '<div class="big">' + text + '</div>' +
      (small ? '<div class="small">' + small + '</div>' : '');
  };

  /* 기본값: 오늘 날짜 세팅 */
  ['age-today', 'days-from', 'days-to', 'add-base'].forEach(function (id) {
    if ($(id) && !$(id).value) $(id).value = today();
  });

  /* 이미지 모듈 마운트 */
  var imageCtrl = (typeof ImageTool !== 'undefined' && ImageTool && typeof ImageTool.mount === 'function')
    ? ImageTool.mount(document, window)
    : null;

  /* 16개 계산·변환 실행기 */
  var runners = {
    age: function () {
      var r = Calc.koreanAge($('age-birth').value, $('age-today').value);
      if (!r.ok) return err('age-out', r.error);
      show('age-out', big('만 ' + r.man + '세',
        '연 나이 ' + r.yeon + '세 · 세는 나이 ' + r.counting + '세' +
        (r.birthdayPassed ? ' · 올해 생일 지남' : ' · 올해 생일 전')));
    },
    days: function () {
      var r = Calc.daysBetween($('days-from').value, $('days-to').value, $('days-include').checked);
      if (!r.ok) return err('days-out', r.error);
      var sign = r.days < 0 ? ' (끝일이 더 이릅니다)' : '';
      show('days-out', big(Math.abs(r.days) + '일' + sign,
        '= ' + r.weeks + '주 ' + r.rest + '일 · 시작일 포함 ' + ($('days-include').checked ? 'O' : 'X')));
    },
    add: function () {
      var r = Calc.addDays($('add-base').value, $('add-n').value);
      if (!r.ok) return err('add-out', r.error);
      var n = Number($('add-n').value);
      var d = new Date(r.ymd[0], r.ymd[1] - 1, r.ymd[2]);
      var weekday = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
      show('add-out', big(r.date + ' (' + weekday + ')', (n >= 0 ? n + '일 후' : Math.abs(n) + '일 전')));
    },
    area: function () {
      var r = Calc.areaConvert($('area-value').value, $('area-unit').value);
      if (!r.ok) return err('area-out', r.error);
      show('area-out', r.m2 != null
        ? big(numStr(r.m2) + '㎡', esc($('area-value').value) + '평 기준')
        : big(numStr(r.pyeong) + '평', esc($('area-value').value) + '㎡ 기준'));
    },
    severance: function () {
      var r = Calc.severance($('sev-pay').value, $('sev-days3m').value, $('sev-service').value);
      if (!r.ok) return err('sev-out', r.error);
      show('sev-out', big(won(r.severance), '1일 평균임금 ' + won(r.dailyAvg) + ' × 30일 × (재직일수/365)'));
    },
    annual: function () {
      var r = Calc.annualLeave($('al-years').value, $('al-months').value);
      if (!r.ok) return err('al-out', r.error);
      show('al-out', big(r.days + '일', esc(r.rule)));
    },
    weekly: function () {
      var r = Calc.weeklyHolidayPay($('wh-hours').value, $('wh-wage').value);
      if (!r.ok) return err('wh-out', r.error);
      if (!r.eligible) return show('wh-out', big('대상 아님', esc(r.reason)));
      show('wh-out', big(won(r.pay), '주휴 인정시간 ' + r.hours + '시간 × 시급'));
    },
    freelance: function () {
      var mode = $('fl-mode').value;
      var r = Calc.freelanceTax($('fl-amt').value, mode);
      if (!r.ok) return err('fl-out', r.error);
      var mainText = mode === 'gross'
        ? '실수령액 ' + won(r.net)
        : '세전 청구액 ' + won(r.gross);
      show('fl-out', big(mainText,
        '세전 ' + won(r.gross) + ' · 소득세(3%) ' + won(r.incomeTax) +
        ' · 지방소득세(0.3%) ' + won(r.localTax) + ' · 공제합계 ' + won(r.totalTax)));
    },
    payslip: function () {
      var r = Calc.payslipVerify($('ps-gross').value, $('ps-ded').value);
      if (!r.ok) return err('ps-out', r.error);
      show('ps-out', big('차감 후 ' + won(r.net),
        '세전 ' + won(r.gross) + ' − 공제 ' + won(r.deductions) + ' (공제율 ' + numStr(r.deductionRate) + '%)'));
    },
    vat: function () {
      var mode = $('vat-mode').value;
      var r = Calc.vatCalc($('vat-amt').value, mode);
      if (!r.ok) return err('vat-out', r.error);
      var headline = mode === 'fromSupply'
        ? '합계 ' + won(r.total)
        : '공급가액 ' + won(r.supply);
      show('vat-out', big(headline,
        '공급가액 ' + won(r.supply) + ' + 부가세(10%) ' + won(r.vat) + ' = 합계 ' + won(r.total)));
    },
    margin: function () {
      var r = Calc.marginCalc($('mg-sale').value, $('mg-cost').value, $('mg-fee').value, $('mg-extra').value);
      if (!r.ok) return err('mg-out', r.error);
      var markupTxt = r.markupRate == null ? '원가 0원(미산출)' : numStr(r.markupRate) + '%';
      var bepTxt = r.breakEvenPrice == null ? '수수료 100%(산출 불가)' : won(r.breakEvenPrice);
      show('mg-out', big('순이익 ' + won(r.netProfit) + ' (마진율 ' + numStr(r.marginRate) + '%)',
        '수수료 ' + won(r.feeAmount) + ' · 원가대비 수익률 ' + markupTxt + ' · 손익분기 판매가 ' + bepTxt));
    },
    housing: function () {
      var r = Calc.housingCompare({
        jDep: $('hs-jdep').value,
        jCash: $('hs-jcash').value,
        jRate: $('hs-jrate').value,
        jMgmt: $('hs-jmgmt').value,
        wDep: $('hs-wdep').value,
        wRent: $('hs-wrent').value,
        oppRate: $('hs-opprate').value,
        wMgmt: $('hs-wmgmt').value
      });
      if (!r.ok) return err('hs-out', r.error);
      var headline = r.cheaper === 'equal'
        ? '두 옵션 월 주거비 동일 (' + won(r.jeonseWon) + ')'
        : (r.cheaper === 'jeonse' ? '전세' : '월세') + '가 월 ' + won(r.diffMonthlyWon) + ' 유리';
      show('hs-out', big(headline,
        '전세 월 ' + won(r.jeonseWon) + ' · 월세 월 ' + won(r.rentWon) +
        ' · 2년 차이 ' + won(r.diff2yWon) + ' · 단순 전환율 ' + esc(r.conversionNote)));
    },
    text: function () {
      var r = Calc.textCount($('text-input').value);
      show('text-out', big(r.withSpace + '자',
        '공백 제외 ' + r.withoutSpace + '자 · ' + r.bytes + '바이트 · ' + r.lines + '줄'));
    },
    unit: function () {
      var r = Calc.convertUnit($('unit-value').value, $('unit-from').value, $('unit-to').value);
      if (!r.ok) return err('unit-out', r.error);
      var toOpt = $('unit-to').options[$('unit-to').selectedIndex];
      var fromOpt = $('unit-from').options[$('unit-from').selectedIndex];
      var toLabel = toOpt ? toOpt.text : $('unit-to').value;
      var fromLabel = fromOpt ? fromOpt.text : $('unit-from').value;
      show('unit-out', big(numStr(r.value, 4) + ' ' + esc(toLabel),
        esc($('unit-value').value) + ' ' + esc(fromLabel) + ' 기준'));
    },
    pct: function () {
      var mode = $('pct-mode').value;
      var r = Calc.percent(mode, $('pct-a').value, $('pct-b').value);
      if (!r.ok) return err('pct-out', r.error);
      var text = mode === 'of' ? numStr(r.value, 4)
        : mode === 'rate' ? numStr(r.value) + '%'
          : (r.value > 0 ? '+' : '') + numStr(r.value) + '%';
      show('pct-out', big(text, esc($('pct-a').value) + (mode === 'change' ? ' → ' : ' / ') + esc($('pct-b').value)));
    },
    bmi: function () {
      var r = Calc.bmi($('bmi-h').value, $('bmi-w').value);
      if (!r.ok) return err('bmi-out', r.error);
      show('bmi-out', big(r.bmi, esc(r.label)));
    },
    lotto: function () {
      var r = Calc.lotto();
      show('lotto-out', big(r.numbers.join(' · '), '1~45 중 중복 없이 6개'));
    },
    image: function () {
      if (imageCtrl && typeof imageCtrl.convert === 'function') {
        imageCtrl.convert();
      } else {
        err('img-out', '이미지 변환 모듈을 불러오지 못했습니다.');
      }
    }
  };

  /* 버튼 클릭 바인딩 */
  var RECENT_KEY = 'barotool_recent_v1';

  function rememberTool(sectionId) {
    try {
      if (typeof localStorage !== 'undefined' && sectionId) localStorage.setItem(RECENT_KEY, sectionId);
    } catch (e) {}
  }

  function showRecentTool() {
    var el = $('recent-tool');
    if (!el) return;
    var id = '';
    try {
      if (typeof localStorage !== 'undefined') id = localStorage.getItem(RECENT_KEY) || '';
    } catch (e) { id = ''; }
    if (!id) return;
    var sec = $(id);
    if (!sec || !sec.classList.contains('tool')) return;
    var h = sec.querySelector ? sec.querySelector('h2') : null;
    var label = h ? (h.textContent || '').replace('#', '').trim() : id;
    el.innerHTML = '지난번에 쓴 도구: <a class="preset-btn" href="#' + esc(id) + '">' + esc(label) + '</a>';
    el.classList.remove('hidden');
  }

  document.querySelectorAll('[data-run]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var owner = btn.closest ? btn.closest('.tool') : null;
      if (owner && owner.id) rememberTool(owner.id);
      var fn = runners[btn.getAttribute('data-run')];
      if (fn) fn();
    });
  });

  /* 입력 변경 시 자동 재계산 (이미지 도구 및 검색창 제외) */
  document.querySelectorAll('.tool input, .tool select, .tool textarea').forEach(function (el) {
    var section = el.closest('.tool');
    if (!section || section.id === 'image') return;
    var container = el.closest('.sub-block') || section;
    var btn = container.querySelector('[data-run]');
    if (!btn) return;
    var handler = function () {
      var fn = runners[btn.getAttribute('data-run')];
      if (fn) fn();
    };
    el.addEventListener('change', handler);
    if (el.tagName === 'TEXTAREA') el.addEventListener('input', handler);
  });

  /* 결과 1클릭 복사 (클립보드 거부 시 execCommand -> 수동 안내 폴백) */
  function setCopyNote(outId, msg, isWarn) {
    var note = $(outId.replace(/-out$/, '-copy-note'));
    if (!note) return;
    note.textContent = msg;
    if (isWarn) note.classList.add('warn');
    else note.classList.remove('warn');
  }

  function legacyCopy(text) {
    try {
      if (typeof document.createElement !== 'function' || typeof document.execCommand !== 'function') {
        return false;
      }
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      if (typeof ta.select === 'function') ta.select();
      var ok = document.execCommand('copy');
      if (typeof ta.remove === 'function') ta.remove();
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function copyOutput(outId) {
    var el = $(outId);
    var text = el ? (el.textContent || '').trim() : '';
    if (!text) {
      setCopyNote(outId, '먼저 계산을 실행해 결과를 만들어 주세요.', true);
      return;
    }
    var nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      Promise.resolve(nav.clipboard.writeText(text)).then(function () {
        setCopyNote(outId, '클립보드에 복사되었습니다.', false);
      }).catch(function () {
        if (legacyCopy(text)) {
          setCopyNote(outId, '클립보드에 복사되었습니다.', false);
        } else {
          setCopyNote(outId, '자동 복사가 차단되었습니다. 결과 영역을 직접 선택해 복사(⌘C / Ctrl+C)해 주세요.', true);
        }
      });
    } else if (legacyCopy(text)) {
      setCopyNote(outId, '클립보드에 복사되었습니다.', false);
    } else {
      setCopyNote(outId, '자동 복사가 지원되지 않습니다. 결과 영역을 직접 선택해 복사(⌘C / Ctrl+C)해 주세요.', true);
    }
  }

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      copyOutput(btn.getAttribute('data-copy'));
    });
  });

  /* 실시간 검색 + 카테고리 필터 */
  var activeFilter = 'all';
  var tools = Array.prototype.slice.call(document.querySelectorAll('.tool'));
  var filterTabs = Array.prototype.slice.call(document.querySelectorAll('.tab-btn[data-filter]'));

  function applyFilter() {
    var searchEl = $('tool-search');
    var q = searchEl ? searchEl.value.trim().toLowerCase() : '';
    var visibleCount = 0;

    tools.forEach(function (sec) {
      var cats = (sec.getAttribute('data-cat') || '').split(/\s+/);
      var catOk = activeFilter === 'all' || cats.indexOf(activeFilter) !== -1;
      var haystack = ((sec.getAttribute('data-keywords') || '') + ' ' + (sec.textContent || '')).toLowerCase();
      var queryOk = !q || haystack.indexOf(q) !== -1;
      if (catOk && queryOk) {
        sec.classList.remove('hidden');
        visibleCount += 1;
      } else {
        sec.classList.add('hidden');
      }
    });

    var statusEl = $('search-status');
    if (statusEl) {
      statusEl.textContent = visibleCount === tools.length
        ? '전체 ' + tools.length + '개 도구 표시 중'
        : '검색·필터 결과 ' + visibleCount + ' / ' + tools.length + '개 도구 표시 중';
    }
    var emptyEl = $('empty-state');
    if (emptyEl) {
      if (visibleCount === 0) emptyEl.classList.remove('hidden');
      else emptyEl.classList.add('hidden');
    }
  }

  filterTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeFilter = tab.getAttribute('data-filter') || 'all';
      filterTabs.forEach(function (t) {
        if (t === tab) t.classList.add('active');
        else t.classList.remove('active');
      });
      applyFilter();
    });
  });

  if ($('tool-search')) {
    $('tool-search').addEventListener('input', applyFilter);
  }
  if ($('search-clear')) {
    $('search-clear').addEventListener('click', function () {
      if ($('tool-search')) $('tool-search').value = '';
      activeFilter = 'all';
      filterTabs.forEach(function (t) {
        if (t.getAttribute('data-filter') === 'all') t.classList.add('active');
        else t.classList.remove('active');
      });
      applyFilter();
    });
  }

  /* 해시 딥링크 (#age, #freelance 등) */
  function focusFromHash() {
    var raw = (typeof window !== 'undefined' && window.location && window.location.hash) || '';
    var id = raw.replace(/^#/, '').trim();
    tools.forEach(function (sec) { sec.classList.remove('highlight'); });
    if (!id) return;
    var target = $(id);
    if (!target || !target.classList.contains('tool')) return;

    if (target.classList.contains('hidden')) {
      activeFilter = 'all';
      if ($('tool-search')) $('tool-search').value = '';
      filterTabs.forEach(function (t) {
        if (t.getAttribute('data-filter') === 'all') t.classList.add('active');
        else t.classList.remove('active');
      });
      applyFilter();
    }
    target.classList.add('highlight');
    rememberTool(target.id);
    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('hashchange', focusFromHash);
  }

  /* 다크/라이트 수동 전환 */
  var THEME_KEY = 'barotool_theme_v1';
  function applySavedTheme() {
    try {
      if (typeof localStorage !== 'undefined') {
        var saved = localStorage.getItem(THEME_KEY);
        if (saved === 'dark' || saved === 'light') {
          document.documentElement.setAttribute('data-theme', saved);
        }
      }
    } catch (e) {}
  }

  if ($('theme-toggle')) {
    $('theme-toggle').addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      var isDarkSys = typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      var next = cur ? (cur === 'dark' ? 'light' : 'dark') : (isDarkSys ? 'light' : 'dark');
      document.documentElement.setAttribute('data-theme', next);
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
    });
  }

  applySavedTheme();
  applyFilter();
  focusFromHash();
  showRecentTool();

  if (typeof window !== 'undefined') {
    window.BaroToolApp = {
      runners: runners,
      applyFilter: applyFilter,
      focusFromHash: focusFromHash,
      copyOutput: copyOutput,
      showRecentTool: showRecentTool
    };
  }
})();
