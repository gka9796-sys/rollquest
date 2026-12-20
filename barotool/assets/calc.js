/* 바로툴 허브 (BaroTool Hub) - 순수 계산 로직 (DOM 비의존)
 * 브라우저(window.Calc)와 Node 테스트(module.exports) 양쪽에서 사용한다.
 * 모든 함수는 입력 검증 실패 시 { ok: false, error: "..." } 를 반환한다.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Calc = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function fail(msg) { return { ok: false, error: msg }; }

  /* 1. 만 나이 (2023-06-28 시행 「행정기본법」 제7조의2) */
  function koreanAge(birth, today) {
    var b = toDate(birth), t = toDate(today);
    if (!b) return fail('생년월일을 확인해 주세요.');
    if (!t) return fail('기준일을 확인해 주세요.');
    if (b > t) return fail('생년월일이 기준일보다 늦습니다.');
    var man = t.getFullYear() - b.getFullYear();
    var passed = (t.getMonth() > b.getMonth()) ||
      (t.getMonth() === b.getMonth() && t.getDate() >= b.getDate());
    if (!passed) man -= 1;
    return {
      ok: true,
      man: man,
      yeon: t.getFullYear() - b.getFullYear(),
      counting: t.getFullYear() - b.getFullYear() + 1,
      birthdayPassed: passed
    };
  }

  /* 2. 두 날짜 사이 일수 (UTC 자정 기준 달력 일수 차이, 서머타임/시차 왜곡 방지) */
  function daysBetween(from, to, includeStart) {
    var a = toDate(from), b = toDate(to);
    if (!a || !b) return fail('날짜를 확인해 주세요.');
    var utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    var utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    var diff = Math.round((utcB - utcA) / 86400000);
    if (includeStart) diff += (diff >= 0 ? 1 : -1);
    return {
      ok: true,
      days: diff,
      weeks: Math.floor(Math.abs(diff) / 7),
      rest: Math.abs(diff) % 7
    };
  }

  /* 3. N일 후 / N일 전 날짜 (86400000ms 가산 대신 달력 연산 사용) */
  function addDays(base, n) {
    var d = toDate(base);
    if (!d) return fail('기준일을 확인해 주세요.');
    var offset = num(n);
    if (offset === null || !Number.isInteger(offset)) {
      return fail('더할 일수를 정수로 입력해 주세요.');
    }
    var r = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset);
    return {
      ok: true,
      date: fmtDate(r),
      ymd: [r.getFullYear(), r.getMonth() + 1, r.getDate()]
    };
  }

  /* 4. 평 <-> 제곱미터 (1평 = 400/121 ㎡ ≈ 3.305785㎡) */
  var PYEONG_M2 = 400 / 121;
  function pyeongToM2(p) { return { ok: true, m2: round(p * PYEONG_M2, 2) }; }
  function m2ToPyeong(m) { return { ok: true, pyeong: round(m / PYEONG_M2, 2) }; }
  function areaConvert(value, unit) {
    var v = num(value);
    if (v === null) return fail('면적을 숫자로 입력해 주세요.');
    if (v < 0) return fail('면적은 0 이상이어야 합니다.');
    if (unit !== 'pyeong' && unit !== 'm2') return fail('변환 단위를 확인해 주세요.');
    return unit === 'pyeong' ? pyeongToM2(v) : m2ToPyeong(v);
  }

  /* 5. 퇴직금 (근로자퇴직급여 보장법 제8조)
   *   1일 평균임금 = 3개월 임금총액 / 3개월 총일수
   *   퇴직금 = 1일 평균임금 x 30 x (재직일수 / 365)
   */
  function severance(pay3m, days3m, serviceDays) {
    var pay = num(pay3m), d3 = num(days3m), sd = num(serviceDays);
    if (pay === null || d3 === null || sd === null) return fail('금액과 일수를 숫자로 입력해 주세요.');
    if (pay < 0 || d3 <= 0 || sd < 0) return fail('입력값을 확인해 주세요.');
    if (sd < 365) return fail('계속 근로 1년 미만은 법정 퇴직금 대상이 아닙니다(사내 규정은 별도).');
    var daily = pay / d3;
    var total = daily * 30 * (sd / 365);
    return { ok: true, dailyAvg: Math.round(daily), severance: Math.round(total) };
  }

  /* 6. 연차 유급휴가 일수 (근로기준법 제60조) */
  function annualLeave(serviceYears, monthsAttended) {
    var y = num(serviceYears);
    if (y === null || y < 0) return fail('근속연수를 확인해 주세요.');
    if (y < 1) {
      var m = monthsAttended === undefined ? 0 : num(monthsAttended);
      if (m === null || m < 0) return fail('개근 월수를 확인해 주세요.');
      return { ok: true, days: Math.min(11, Math.floor(m)), rule: '1년 미만: 개근 1개월당 1일(최대 11일)' };
    }
    var extra = Math.floor((Math.floor(y) - 1) / 2);
    var days = Math.min(25, 15 + extra);
    return { ok: true, days: days, rule: '1년 이상 15일 + 2년마다 1일 가산(최대 25일)' };
  }

  /* 7. 주휴수당 (근로기준법 제55조, 시행령 제30조) */
  function weeklyHolidayPay(weeklyHours, hourlyWage) {
    var h = num(weeklyHours), w = num(hourlyWage);
    if (h === null || w === null) return fail('근로시간과 시급을 숫자로 입력해 주세요.');
    if (h <= 0 || w <= 0) return fail('근로시간과 시급은 0보다 커야 합니다.');
    if (h < 15) {
      return {
        ok: true,
        eligible: false,
        pay: 0,
        hours: 0,
        reason: '1주 소정근로 15시간 미만은 주휴수당 대상이 아닙니다.'
      };
    }
    var paidHours = h >= 40 ? 8 : round((h / 40) * 8, 2);
    return { ok: true, eligible: true, hours: paidHours, pay: Math.round(paidHours * w) };
  }

  /* 8. 글자수 / UTF-8 바이트 */
  function textCount(text) {
    var s = String(text == null ? '' : text);
    var noSpace = s.replace(/\s/g, '');
    var bytes = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) bytes += 1;
      else if (c < 0x800) bytes += 2;
      else if (c >= 0xd800 && c <= 0xdbff) { bytes += 4; i++; }
      else bytes += 3;
    }
    return {
      ok: true,
      withSpace: Array.from(s).length,
      withoutSpace: Array.from(noSpace).length,
      lines: s === '' ? 0 : s.split(/\n/).length,
      bytes: bytes
    };
  }

  /* 9. 단위 변환 */
  var UNITS = {
    cm: { group: 'length', toBase: function (v) { return v / 100; }, fromBase: function (v) { return v * 100; } },
    m: { group: 'length', toBase: function (v) { return v; }, fromBase: function (v) { return v; } },
    inch: { group: 'length', toBase: function (v) { return v * 0.0254; }, fromBase: function (v) { return v / 0.0254; } },
    kg: { group: 'mass', toBase: function (v) { return v; }, fromBase: function (v) { return v; } },
    lb: { group: 'mass', toBase: function (v) { return v * 0.45359237; }, fromBase: function (v) { return v / 0.45359237; } },
    c: { group: 'temp', toBase: function (v) { return v; }, fromBase: function (v) { return v; } },
    f: { group: 'temp', toBase: function (v) { return (v - 32) * 5 / 9; }, fromBase: function (v) { return v * 9 / 5 + 32; } }
  };
  function convertUnit(value, from, to) {
    var a = UNITS[from], b = UNITS[to];
    var v = num(value);
    if (v === null) return fail('값을 숫자로 입력해 주세요.');
    if (!a || !b) return fail('지원하지 않는 단위입니다.');
    if (a.group !== b.group) return fail('같은 종류의 단위끼리 변환할 수 있습니다.');
    return { ok: true, value: round(b.fromBase(a.toBase(v)), 4) };
  }

  /* 10. 퍼센트 */
  function percent(mode, a, b) {
    var x = num(a), y = num(b);
    if (x === null || y === null) return fail('숫자를 입력해 주세요.');
    if (mode === 'of') return { ok: true, value: round(x * y / 100, 4) };
    if (mode === 'rate') {
      if (x === 0) return fail('기준값이 0이면 비율을 계산할 수 없습니다.');
      return { ok: true, value: round((y / x) * 100, 2) };
    }
    if (mode === 'change') {
      if (x === 0) return fail('이전 값이 0이면 변화율을 계산할 수 없습니다.');
      return { ok: true, value: round(((y - x) / x) * 100, 2) };
    }
    return fail('계산 종류를 선택해 주세요.');
  }

  /* 11. BMI (대한비만학회 기준) */
  function bmi(heightCm, weightKg) {
    var h = num(heightCm), w = num(weightKg);
    if (h === null || w === null) return fail('키와 몸무게를 숫자로 입력해 주세요.');
    if (h <= 0 || w <= 0) return fail('키와 몸무게는 0보다 커야 합니다.');
    var m = h / 100, v = round(w / (m * m), 1);
    var label = v < 18.5 ? '저체중'
      : v < 23 ? '정상'
        : v < 25 ? '비만 전단계'
          : v < 30 ? '1단계 비만'
            : v < 35 ? '2단계 비만' : '3단계 비만';
    return { ok: true, bmi: v, label: label };
  }

  /* 12. 로또 6/45 번호 생성 */
  function lotto(rng) {
    var rand = rng || Math.random;
    var pool = [];
    for (var i = 1; i <= 45; i++) pool.push(i);
    for (var j = pool.length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = pool[j]; pool[j] = pool[k]; pool[k] = tmp;
    }
    return { ok: true, numbers: pool.slice(0, 6).sort(function (a, b) { return a - b; }) };
  }

  /* 13-1. 프리랜서 3.3% 원천징수 정산 / 세전 역산 (F1 계승)
   *   3.3% = 사업소득세 3.0% + 지방소득세 0.3%
   *   gross 모드: 실수령액 = 계약금 × 0.967
   *   net   모드: 세전 청구액 = 희망 실수령액 ÷ 0.967
   */
  function freelanceTax(amount, mode) {
    var amt = num(amount);
    if (amt === null || amt < 0) return fail('금액을 0 이상 숫자로 입력해 주세요.');
    if (mode !== 'gross' && mode !== 'net') return fail('계산 방식을 선택해 주세요.');
    if (amt > Number.MAX_SAFE_INTEGER) return fail('계산 가능한 금액 범위를 초과했습니다.');
    var grossRaw = mode === 'gross' ? amt : amt / 0.967;
    if (!isFinite(grossRaw) || grossRaw > Number.MAX_SAFE_INTEGER) {
      return fail('계산 가능한 금액 범위를 초과했습니다.');
    }
    var gross = Math.round(grossRaw);
    var incomeTax = Math.round(grossRaw * 0.03);
    var localTax = Math.round(grossRaw * 0.003);
    var totalTax = incomeTax + localTax;
    var net = mode === 'gross' ? gross - totalTax : Math.round(amt);
    return {
      ok: true,
      mode: mode,
      gross: gross,
      incomeTax: incomeTax,
      localTax: localTax,
      totalTax: totalTax,
      net: net
    };
  }

  /* 13-2. 급여명세서 실수령액 단순 검증 (F1 계승, 국민연금 고정 예측 금지) */
  function payslipVerify(grossPay, deductions) {
    var g = num(grossPay), d = num(deductions);
    if (g === null || d === null) return fail('세전 지급액과 실제 공제 합계를 모두 입력해 주세요.');
    if (g < 0 || d < 0) return fail('금액은 0 이상이어야 합니다.');
    if (g > Number.MAX_SAFE_INTEGER || d > Number.MAX_SAFE_INTEGER) {
      return fail('계산 가능한 금액 범위를 초과했습니다.');
    }
    if (d > g) return fail('공제 합계가 세전 지급액보다 큽니다. 명세서 금액을 확인해 주세요.');
    var net = Math.round(g - d);
    var deductionRate = g > 0 ? round((d / g) * 100, 2) : 0;
    return {
      ok: true,
      gross: Math.round(g),
      deductions: Math.round(d),
      net: net,
      deductionRate: deductionRate
    };
  }

  /* 14. 전월세 전환율 및 월 실질 주거비 비교 (F3 계승)
   *   입력 단위: 금액은 만 원, 금리는 연 %
   *   전세 월 비용 = (대출금×대출금리 + 내자본×기회비용) / 1200 + 관리비
   *   월세 월 비용 = 월세 + (월세보증금×기회비용) / 1200 + 관리비
   *   단순 전환율 = (월세 × 1200) / (전세보증금 - 월세보증금)  (보증금 차액 <= 0이면 계산 불가)
   */
  function housingCompare(params) {
    if (!params || typeof params !== 'object') return fail('비교 입력값을 확인해 주세요.');
    var jDep = num(params.jDep);
    var jCash = num(params.jCash);
    var jRate = num(params.jRate);
    var jMgmt = num(params.jMgmt);
    var wDep = num(params.wDep);
    var wRent = num(params.wRent);
    var oppRate = num(params.oppRate);
    var wMgmt = num(params.wMgmt);

    var vals = [jDep, jCash, jRate, jMgmt, wDep, wRent, oppRate, wMgmt];
    if (vals.some(function (x) { return x === null; })) {
      return fail('빈칸 없이 모든 항목을 숫자로 입력해 주세요.');
    }
    if (vals.some(function (x) { return x < 0; })) {
      return fail('모든 입력값은 0 이상이어야 합니다.');
    }
    if (jRate > 100 || oppRate > 100) {
      return fail('금리(%)는 0~100 범위로 입력해 주세요.');
    }
    if ([jDep, jCash, jMgmt, wDep, wRent, wMgmt].some(function (x) { return x > 1e9; })) {
      return fail('금액 입력 범위를 확인해 주세요.');
    }

    var loan = Math.max(0, jDep - jCash);
    var ownInJeonse = Math.min(jDep, jCash);
    var jMonthly = (loan * jRate + ownInJeonse * oppRate) / 1200 + jMgmt;
    var wMonthly = wRent + (wDep * oppRate) / 1200 + wMgmt;

    var jeonseWon = Math.round(jMonthly * 10000);
    var rentWon = Math.round(wMonthly * 10000);
    var diffMonthlyWon = Math.abs(jeonseWon - rentWon);
    var diff2yWon = Math.round(Math.abs(jMonthly - wMonthly) * 24 * 10000);

    var gap = jDep - wDep;
    var conversionRate = gap > 0 ? round((wRent * 1200) / gap, 2) : null;
    var conversionNote = gap > 0
      ? conversionRate.toFixed(2) + '%'
      : '계산 불가 (전세 보증금이 월세 보증금보다 크지 않음)';

    var cheaper = jeonseWon === rentWon ? 'equal' : (jeonseWon < rentWon ? 'jeonse' : 'rent');
    return {
      ok: true,
      loanMan: round(loan, 2),
      jeonseWon: jeonseWon,
      rentWon: rentWon,
      diffMonthlyWon: diffMonthlyWon,
      diff2yWon: diff2yWon,
      conversionRate: conversionRate,
      conversionNote: conversionNote,
      cheaper: cheaper
    };
  }

  /* 15-1. 부가가치세 10% 계산기 (공급가액 <-> 합계 역산) */
  function vatCalc(amount, mode) {
    var amt = num(amount);
    if (amt === null || amt < 0) return fail('금액을 0 이상 숫자로 입력해 주세요.');
    if (mode !== 'fromSupply' && mode !== 'fromTotal') return fail('계산 방향을 선택해 주세요.');
    if (amt > Number.MAX_SAFE_INTEGER) return fail('계산 가능한 금액 범위를 초과했습니다.');

    var supply, vat, total;
    if (mode === 'fromSupply') {
      supply = Math.round(amt);
      vat = Math.round(amt * 0.1);
      total = supply + vat;
    } else {
      total = Math.round(amt);
      supply = Math.round(amt / 1.1);
      vat = total - supply;
    }
    return {
      ok: true,
      mode: mode,
      supply: supply,
      vat: vat,
      total: total
    };
  }

  /* 15-2. 마진율 · 플랫폼 수수료 · 순이익 계산기 */
  function marginCalc(salePrice, costPrice, feeRatePct, extraCost) {
    var sale = num(salePrice);
    var cost = num(costPrice);
    var fee = num(feeRatePct);
    var extra = extraCost === undefined || extraCost === '' ? 0 : num(extraCost);

    if (sale === null || cost === null || fee === null || extra === null) {
      return fail('판매가, 원가, 수수료율, 기타 비용을 숫자로 입력해 주세요.');
    }
    if (sale <= 0) return fail('판매가는 0보다 커야 마진율을 계산할 수 있습니다.');
    if (cost < 0 || extra < 0) return fail('원가와 기타 비용은 0 이상이어야 합니다.');
    if (fee < 0 || fee > 100) return fail('수수료율은 0~100% 범위로 입력해 주세요.');

    var feeAmount = Math.round(sale * (fee / 100));
    var netProfit = Math.round(sale - cost - feeAmount - extra);
    var marginRate = round((netProfit / sale) * 100, 2);
    var markupRate = cost > 0 ? round((netProfit / cost) * 100, 2) : null;
    var breakEvenPrice = fee < 100 ? Math.ceil((cost + extra) / (1 - fee / 100)) : null;

    return {
      ok: true,
      salePrice: Math.round(sale),
      costPrice: Math.round(cost),
      extraCost: Math.round(extra),
      feeRate: fee,
      feeAmount: feeAmount,
      netProfit: netProfit,
      marginRate: marginRate,
      markupRate: markupRate,
      breakEvenPrice: breakEvenPrice
    };
  }

  /* ---- 보조 함수 ---- */
  function toDate(v) {
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    if (typeof v === 'string') {
      var m = v.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return null;
      var y = Number(m[1]), mo = Number(m[2]), day = Number(m[3]);
      var d = new Date(y, mo - 1, day);
      if (isNaN(d.getTime())) return null;
      if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== day) return null;
      return d;
    }
    return null;
  }
  function fmtDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v === 'string' && v.trim() !== '') {
      var n = Number(v.replace(/,/g, ''));
      return isFinite(n) ? n : null;
    }
    return null;
  }
  function round(v, digits) {
    var p = Math.pow(10, digits);
    return Math.round(v * p) / p;
  }

  return {
    koreanAge: koreanAge,
    daysBetween: daysBetween,
    addDays: addDays,
    areaConvert: areaConvert,
    pyeongToM2: pyeongToM2,
    m2ToPyeong: m2ToPyeong,
    severance: severance,
    annualLeave: annualLeave,
    weeklyHolidayPay: weeklyHolidayPay,
    textCount: textCount,
    convertUnit: convertUnit,
    percent: percent,
    bmi: bmi,
    lotto: lotto,
    freelanceTax: freelanceTax,
    payslipVerify: payslipVerify,
    housingCompare: housingCompare,
    vatCalc: vatCalc,
    marginCalc: marginCalc,
    _round: round,
    _PYEONG_M2: PYEONG_M2
  };
});
