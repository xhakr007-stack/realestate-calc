/* 부동산 계산소 — 계산 로직과 화면 연결
   순수 자바스크립트. 외부 라이브러리·네트워크 요청·저장 없음. */
(function () {
  'use strict';

  var RECalc = {};

  /* ---------- 공통 도우미 ---------- */
  function comma(n) {
    var v = Math.round(Number(n) || 0);
    var sign = v < 0 ? '-' : '';
    var s = String(Math.abs(v));
    return sign + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function won(n) { return comma(n) + '원'; }
  function pct(n, digits) {
    if (n === null || n === undefined || !isFinite(n)) return '–';
    var d = digits === undefined ? 2 : digits;
    return n.toFixed(d).replace(/\.?0+$/, '') + '%';
  }
  function rateText(r) {
    var s = r.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
    return s + '%';
  }

  /* ---------- ① 대환대출 ---------- */
  function loanSummary(P, annualRate, n, method) {
    var i = annualRate / 1200;
    var out = { payment: 0, totalInterest: 0, firstInterest: P * i };
    if (n <= 0 || P <= 0) return out;
    if (i <= 0) {
      out.payment = P / n;
      out.totalInterest = 0;
      out.firstInterest = 0;
      return out;
    }
    if (method === 'bullet') {
      out.payment = P * i;
      out.totalInterest = P * i * n;
    } else if (method === 'principal') {
      out.payment = P / n + P * i;
      out.totalInterest = P * i * (n + 1) / 2;
    } else {
      var a = P * i / (1 - Math.pow(1 + i, -n));
      out.payment = a;
      out.totalInterest = a * n - P;
    }
    return out;
  }

  RECalc.refinance = function (o) {
    var P = Math.max(0, o.balance || 0);
    var n = Math.max(0, Math.round(o.months || 0));
    var r0 = Math.max(0, o.oldRate || 0);
    var r1 = Math.max(0, o.newRate || 0);
    var method = o.method || 'equal';
    var penalty = Math.max(0, o.penalty || 0);
    var extraCost = Math.max(0, o.extraCost || 0);

    var oldLoan = loanSummary(P, r0, n, method);
    var newLoan = loanSummary(P, r1, n, method);
    var costs = P * penalty / 100 + extraCost;

    var i0 = r0 / 1200, i1 = r1 / 1200;
    var b0 = P, b1 = P, cum = 0, cum12 = 0, breakEven = null;
    for (var m = 1; m <= n; m++) {
      var int0 = b0 * i0, int1 = b1 * i1;
      cum += int0 - int1;
      if (m <= 12) cum12 += int0 - int1;
      if (breakEven === null && costs > 0 && cum >= costs - 1) breakEven = m;
      var pr0 = method === 'bullet' ? 0 : (method === 'principal' ? P / n : Math.max(0, oldLoan.payment - int0));
      var pr1 = method === 'bullet' ? 0 : (method === 'principal' ? P / n : Math.max(0, newLoan.payment - int1));
      b0 = Math.max(0, b0 - pr0);
      b1 = Math.max(0, b1 - pr1);
    }
    if (costs <= 0 && P > 0) breakEven = 0;

    return {
      balance: P,
      months: n,
      monthlySaving: P * (r0 - r1) / 1200,
      savings12: cum12,
      totalSaving: cum,
      penaltyCost: P * penalty / 100,
      costs: costs,
      net: cum - costs,
      breakEven: breakEven,
      oldPayment: oldLoan.payment,
      newPayment: newLoan.payment,
      paymentDiff: oldLoan.payment - newLoan.payment,
      totalInterestOld: oldLoan.totalInterest,
      totalInterestNew: newLoan.totalInterest
    };
  };

  /* ---------- ② 임대수익률 ---------- */
  RECalc.rental = function (o) {
    var price = Math.max(0, o.price || 0);
    var tax = Math.max(0, o.tax || 0);
    var extra = Math.max(0, o.extra || 0);
    var deposit = Math.max(0, o.deposit || 0);
    var loanAmt = Math.max(0, o.loan || 0);
    var rate = Math.max(0, o.loanRate || 0);
    var rent = Math.max(0, o.rent || 0);
    var vacancy = Math.min(100, Math.max(0, o.vacancy || 0));
    var opex = Math.max(0, o.opex || 0);

    var cost = price + tax + extra;
    var equity = cost - deposit - loanAmt;
    var gross = rent * 12;
    var effective = gross * (1 - vacancy / 100);
    var interest = loanAmt * rate / 100;
    var net = effective - opex - interest;

    return {
      price: price,
      cost: cost,
      equity: equity,
      gross: gross,
      effective: effective,
      interest: interest,
      net: net,
      preLeverage: cost > 0 ? (effective - opex) / cost * 100 : null,
      postLeverage: equity > 0 ? net / equity * 100 : null,
      surface: price > 0 ? gross / price * 100 : null,
      ltv: price > 0 ? loanAmt / price * 100 : null,
      monthlyNet: net / 12
    };
  };

  /* ---------- ③ 취득세 ---------- */
  function baseHomeRate(price) {
    if (price <= 600000000) return 1;
    if (price <= 900000000) {
      var r = price / 100000000 * 2 / 3 - 3;
      return Math.round(r * 10000) / 10000;
    }
    return 3;
  }

  function heavyHomeRate(houses, adj) {
    if (houses >= 4) return 12;
    if (houses === 3) return adj ? 12 : 8;
    if (houses === 2) return adj ? 8 : 0;
    return 0;
  }

  RECalc.acquisition = function (o) {
    var price = Math.max(0, o.price || 0);
    if (price <= 0) return { empty: true, kind: o.kind };

    if (o.kind === 'nonres') {
      var acqN = Math.floor(price * 0.04);
      var eduN = Math.floor(price * 0.004);
      var ruralN = Math.floor(price * 0.002);
      return {
        kind: 'nonres', price: price, rate: 4, heavy: false,
        acq: acqN, edu: eduN, rural: ruralN, cut: 0,
        total: acqN + eduN + ruralN,
        effective: (acqN + eduN + ruralN) / price * 100
      };
    }

    var houses = Math.max(1, Math.round(o.houses || 1));
    var heavy = heavyHomeRate(houses, !!o.adj);
    var rate = heavy > 0 ? heavy : baseHomeRate(price);
    var acq = Math.floor(price * rate / 100);
    var edu = (heavy > 0) ? Math.floor(price * 0.004) : Math.floor(acq * 0.1);
    var rural = 0;
    if (o.over85) {
      var ruralRate = rate === 12 ? 0.01 : (rate === 8 ? 0.006 : 0.002);
      rural = Math.floor(price * ruralRate);
    }
    var cut = 0;
    if (o.firstHome && houses === 1 && price <= 1200000000) {
      cut = Math.min(acq, 2000000);
      acq -= cut;
    }
    var total = acq + edu + rural;
    return {
      kind: 'house', price: price, rate: rate, heavy: heavy > 0,
      houses: houses, acq: acq, edu: edu, rural: rural, cut: cut,
      total: total, effective: total / price * 100
    };
  };

  globalThis.RECalc = RECalc;

  /* ---------- 화면 연결 ---------- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function numVal(id) {
    var el = $(id);
    if (!el) return 0;
    var raw = String(el.value || '').replace(/[^\d.-]/g, '');
    var n = parseFloat(raw);
    return isFinite(n) ? n : 0;
  }
  function checked(name, fallback) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : fallback;
  }
  function isChecked(id) {
    var el = $(id);
    return !!(el && el.checked);
  }
  function setText(id, text, cls) {
    var el = $(id);
    if (!el) return;
    el.textContent = text;
    el.classList.remove('v-good', 'v-bad');
    if (cls) el.classList.add(cls);
  }
  function setBig(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }
  function announce(text) {
    var live = $('live');
    if (live) live.textContent = text;
  }
  function moneyInputs(root) {
    var list = (root || document).querySelectorAll('input.money');
    for (var i = 0; i < list.length; i++) {
      (function (el) {
        el.addEventListener('input', function () {
          var digits = el.value.replace(/[^\d]/g, '');
          el.value = digits ? comma(Number(digits)) : '';
        });
      })(list[i]);
    }
  }

  /* ① 대환대출 화면 */
  var REFI_DEFAULT = {
    balance: 300000000, oldRate: 5.2, newRate: 4.3, months: 60,
    penalty: 0.7, extraCost: 600000, method: 'equal'
  };

  function readRefi() {
    return {
      balance: numVal('refi-balance'),
      oldRate: numVal('refi-old-rate'),
      newRate: numVal('refi-new-rate'),
      months: numVal('refi-months'),
      penalty: numVal('refi-penalty'),
      extraCost: numVal('refi-extra'),
      method: checked('refi-method', 'equal')
    };
  }

  function renderRefi() {
    var r = RECalc.refinance(readRefi());
    var beText = '–';
    if (r.balance <= 0 || r.months <= 0 || r.monthlySaving <= 0) {
      beText = '–';
    } else if (r.breakEven === 0) {
      beText = '0';
    } else if (r.breakEven !== null) {
      beText = String(r.breakEven);
    } else {
      beText = '회수 불가';
    }
    setBig('refi-be', beText);
    setText('refi-be-unit', r.breakEven === 0 && r.monthlySaving > 0 ? '(즉시 회수)' : (typeof r.breakEven === 'number' && r.monthlySaving > 0 ? '개월' : ''));

    setText('refi-sub', r.balance > 0
      ? '잔액 ' + won(r.balance) + ' 기준, 잔여 ' + comma(r.months) + '개월'
      : '대출 잔액을 입력하면 바로 계산됩니다.');

    setText('refi-month-saving', won(r.monthlySaving), r.monthlySaving >= 0 ? 'v-good' : 'v-bad');
    setText('refi-12m', won(r.savings12), r.savings12 >= 0 ? 'v-good' : 'v-bad');
    setText('refi-total-saving', won(r.totalSaving), r.totalSaving >= 0 ? 'v-good' : 'v-bad');
    setText('refi-cost', won(r.costs), r.costs > 0 ? 'v-bad' : null);
    setText('refi-net', won(r.net), r.net >= 0 ? 'v-good' : 'v-bad');
    setText('refi-pay-old', won(r.oldPayment));
    setText('refi-pay-new', won(r.newPayment));
    var diff = r.oldPayment - r.newPayment;
    setText('refi-pay-diff', diff === 0 ? '변동 없음' : won(Math.abs(diff)), diff > 0 ? 'v-good' : (diff < 0 ? 'v-bad' : null));
    var diffLabel = $('refi-pay-diff-label');
    if (diffLabel) diffLabel.textContent = diff > 0 ? '월 상환액 감소' : (diff < 0 ? '월 상환액 증가' : '월 상환액 변동');

    var verdict;
    if (r.balance <= 0) {
      verdict = '대출 잔액을 입력하면 월 이자 절감액과 손익분기 개월을 계산합니다.';
    } else if (r.months <= 0) {
      verdict = '잔여 기간을 입력해 주세요.';
    } else if (r.monthlySaving <= 0) {
      verdict = '신규 금리가 기존 금리보다 낮지 않아 이자 절감이 없습니다. 대환 조건을 다시 확인하세요.';
    } else if (r.net <= 0) {
      verdict = '잔여 기간 전체로 <b>' + won(Math.abs(r.net)) + '</b> 손실입니다. 이자 절감액(' + won(r.totalSaving) + ')보다 비용(' + won(r.costs) + ')이 큽니다.';
    } else if (r.breakEven === null) {
      verdict = '손익분기점을 잔여 기간 안에 넘지 못합니다. 잔여 기간을 늘리거나 비용을 낮춰야 합니다.';
    } else {
      verdict = '대환 비용 <b>' + won(r.costs) + '</b>은 <b>' + r.breakEven + '개월</b>째에 회수되고, 잔여 기간 전체로 <b>' + won(r.net) + '</b>이 남습니다.';
    }
    var vEl = $('refi-verdict');
    if (vEl) vEl.innerHTML = verdict;
    announce('손익분기 ' + (typeof r.breakEven === 'number' && r.monthlySaving > 0 ? beText + '개월' : beText) + ', 순절감 ' + won(r.net));
  }

  /* ② 임대수익률 화면 */
  var YIELD_DEFAULT = {
    price: 350000000, deposit: 20000000, rent: 1800000, loan: 200000000,
    loanRate: 4.5, tax: 16100000, extra: 3000000, opex: 0, vacancy: 0
  };

  function readYield() {
    return {
      price: numVal('yield-price'),
      deposit: numVal('yield-deposit'),
      rent: numVal('yield-rent'),
      loan: numVal('yield-loan'),
      loanRate: numVal('yield-loan-rate'),
      tax: numVal('yield-tax'),
      extra: numVal('yield-extra'),
      opex: numVal('yield-opex'),
      vacancy: numVal('yield-vacancy')
    };
  }

  function renderYield() {
    var auto = $('yield-tax-auto');
    if (auto && auto.checked) {
      var taxEl = $('yield-tax');
      if (taxEl) taxEl.value = comma(Math.floor(numVal('yield-price') * 0.046));
    }
    var r = RECalc.rental(readYield());
    setBig('yield-post', r.postLeverage === null ? '–' : pct(r.postLeverage));
    setText('yield-sub', r.price > 0
      ? '자기자금 ' + won(r.equity) + ' 기준 연 순수익률'
      : '매매가를 입력하면 바로 계산됩니다.');

    setText('yield-cost', won(r.cost));
    setText('yield-equity', won(r.equity), r.equity > 0 ? null : 'v-bad');
    setText('yield-rent-out', won(r.effective));
    setText('yield-interest', won(r.interest), r.interest > 0 ? 'v-bad' : null);
    setText('yield-net', won(r.net), r.net >= 0 ? 'v-good' : 'v-bad');
    setText('yield-pre', r.preLeverage === null ? '–' : pct(r.preLeverage));
    setText('yield-surface', r.surface === null ? '–' : pct(r.surface));
    setText('yield-ltv', r.ltv === null ? '–' : pct(r.ltv));

    var verdict;
    if (r.price <= 0) {
      verdict = '매매가(낙찰가)를 입력하면 수익률을 계산합니다.';
    } else if (r.equity <= 0) {
      verdict = '보증금과 대출금이 취득원가를 넘어 자기자금이 0원 이하입니다. 레버리지 수익률은 계산할 수 없습니다.';
    } else if (r.net < 0) {
      verdict = '연 순수익이 마이너스입니다. 월세로 이자와 비용을 갚지 못하는 역마진 구조이니 대출 조건과 임대료를 다시 확인하세요.';
    } else {
      var gap = r.postLeverage - r.preLeverage;
      verdict = '자기자금 <b>' + won(r.equity) + '</b>으로 연 <b>' + won(r.net) + '</b>이 남습니다. 레버리지 전(' + pct(r.preLeverage) + ')보다 수익률이 ' + pct(Math.abs(gap)) + 'p ' + (gap >= 0 ? '높아졌습니다.' : '낮아졌습니다.');
    }
    var vEl = $('yield-verdict');
    if (vEl) vEl.innerHTML = verdict;
    announce('레버리지 후 수익률 ' + (r.postLeverage === null ? '계산 불가' : pct(r.postLeverage)));
  }

  /* ③ 취득세 화면 */
  var TAX_DEFAULT = {
    kind: 'house', price: 700000000, houses: '1', adj: 'no',
    over85: false, firstHome: false
  };

  function readTax() {
    return {
      kind: checked('tax-kind', 'house'),
      price: numVal('tax-price'),
      houses: parseInt(checked('tax-houses', '1'), 10) || 1,
      adj: checked('tax-adj', 'no') === 'yes',
      over85: isChecked('tax-over85'),
      firstHome: isChecked('tax-first')
    };
  }

  function syncTaxFields() {
    var kind = checked('tax-kind', 'house');
    var houseOnly = document.querySelectorAll('.house-only');
    for (var i = 0; i < houseOnly.length; i++) {
      houseOnly[i].style.display = kind === 'house' ? '' : 'none';
    }
  }

  function renderTax() {
    var r = RECalc.acquisition(readTax());
    if (r.empty) {
      setBig('tax-total', '–');
      setText('tax-sub', '취득가액을 입력하면 세액을 계산합니다.');
      ['tax-acq', 'tax-edu', 'tax-rural', 'tax-rate', 'tax-effective', 'tax-cut'].forEach(function (id) {
        setText(id, '–');
      });
      var emptyEl = $('tax-verdict');
      if (emptyEl) emptyEl.innerHTML = '매매가·낙찰가를 입력해 주세요.';
      return;
    }

    setBig('tax-total', won(r.total));
    setText('tax-sub', (r.kind === 'nonres' ? '비주택(상가·오피스텔 등) ' : '주택 ') + '합계 취득세·지방교육세·농어촌특별세');
    setText('tax-acq', won(r.acq));
    setText('tax-edu', won(r.edu));
    setText('tax-rural', r.rural > 0 ? won(r.rural) : (r.kind === 'house' ? '0원 (85㎡ 이하)' : '–'));
    setText('tax-rate', rateText(r.rate));
    setText('tax-effective', pct(r.effective));
    setText('tax-cut', r.cut > 0 ? '−' + won(r.cut) : '–', r.cut > 0 ? 'v-good' : null);

    var verdict;
    if (r.kind === 'nonres') {
      verdict = '상가·오피스텔·토지 등 비주택은 <b>취득세 4% + 지방교육세 0.4% + 농어촌특별세 0.2%</b>로 합계 4.6%입니다. 주거용 오피스텔은 주택으로 과세되므로 주택으로 계산하세요.';
    } else if (r.heavy) {
      verdict = '다주택 중과 구간(<b>' + rateText(r.rate) + '</b>)입니다. 일시적 2주택이나 시가표준액 기준 중과 제외 주택에 해당하면 세율이 크게 달라지므로 계약 전 관할 지자체에 확인하세요.';
    } else {
      verdict = '1~3% 기본세율 구간(<b>' + rateText(r.rate) + '</b>)입니다. 6억 초과~9억 이하 주택은 가격에 비례해 세율이 올라가고, 85㎡ 초과 주택에는 농어촌특별세 0.2%가 더해집니다.';
    }
    var vEl = $('tax-verdict');
    if (vEl) vEl.innerHTML = verdict;
    announce('취득세 합계 ' + won(r.total) + ', 실효세율 ' + pct(r.effective));
  }

  /* ---------- 초기화·이벤트 ---------- */
  function fillValues(map) {
    for (var id in map) {
      if (!Object.prototype.hasOwnProperty.call(map, id)) continue;
      var el = $(id);
      if (!el) continue;
      el.value = el.classList.contains('money') && typeof map[id] === 'number'
        ? comma(map[id])
        : map[id];
    }
  }

  function initRefi() {
    if (!$('refi-form')) return;
    moneyInputs($('refi-form'));
    var ids = ['refi-balance', 'refi-old-rate', 'refi-new-rate', 'refi-months', 'refi-penalty', 'refi-extra'];
    ids.forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', renderRefi);
    });
    var methods = document.querySelectorAll('input[name="refi-method"]');
    for (var i = 0; i < methods.length; i++) methods[i].addEventListener('change', renderRefi);

    var reset = $('refi-reset');
    if (reset) reset.addEventListener('click', function () {
      fillValues({
        'refi-balance': REFI_DEFAULT.balance,
        'refi-old-rate': REFI_DEFAULT.oldRate,
        'refi-new-rate': REFI_DEFAULT.newRate,
        'refi-months': REFI_DEFAULT.months,
        'refi-penalty': REFI_DEFAULT.penalty,
        'refi-extra': REFI_DEFAULT.extraCost
      });
      var m = document.querySelector('input[name="refi-method"][value="' + REFI_DEFAULT.method + '"]');
      if (m) m.checked = true;
      renderRefi();
    });
    renderRefi();
  }

  function initYield() {
    if (!$('yield-form')) return;
    moneyInputs($('yield-form'));
    ['yield-price', 'yield-deposit', 'yield-rent', 'yield-loan', 'yield-loan-rate',
      'yield-tax', 'yield-extra', 'yield-opex', 'yield-vacancy'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', renderYield);
    });
    var auto = $('yield-tax-auto');
    if (auto) auto.addEventListener('change', function () {
      var taxEl = $('yield-tax');
      if (!taxEl) return;
      if (auto.checked) {
        taxEl.value = comma(Math.floor(numVal('yield-price') * 0.046));
        taxEl.readOnly = true;
        taxEl.setAttribute('aria-readonly', 'true');
      } else {
        taxEl.readOnly = false;
        taxEl.removeAttribute('aria-readonly');
      }
      renderYield();
    });
    var reset = $('yield-reset');
    if (reset) reset.addEventListener('click', function () {
      fillValues({
        'yield-price': YIELD_DEFAULT.price,
        'yield-deposit': YIELD_DEFAULT.deposit,
        'yield-rent': YIELD_DEFAULT.rent,
        'yield-loan': YIELD_DEFAULT.loan,
        'yield-loan-rate': YIELD_DEFAULT.loanRate,
        'yield-tax': YIELD_DEFAULT.tax,
        'yield-extra': YIELD_DEFAULT.extra,
        'yield-opex': YIELD_DEFAULT.opex,
        'yield-vacancy': YIELD_DEFAULT.vacancy
      });
      var a = $('yield-tax-auto');
      if (a) { a.checked = false; }
      var taxEl = $('yield-tax');
      if (taxEl) taxEl.readOnly = false;
      renderYield();
    });
    renderYield();
  }

  function initTax() {
    if (!$('tax-form')) return;
    moneyInputs($('tax-form'));
    var price = $('tax-price');
    if (price) price.addEventListener('input', renderTax);
    var inputs = document.querySelectorAll('#tax-form input[type="radio"], #tax-form input[type="checkbox"]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('change', function () {
        syncTaxFields();
        renderTax();
      });
    }
    var reset = $('tax-reset');
    if (reset) reset.addEventListener('click', function () {
      var kind = document.querySelector('input[name="tax-kind"][value="' + TAX_DEFAULT.kind + '"]');
      if (kind) kind.checked = true;
      var houses = document.querySelector('input[name="tax-houses"][value="' + TAX_DEFAULT.houses + '"]');
      if (houses) houses.checked = true;
      var adj = document.querySelector('input[name="tax-adj"][value="' + TAX_DEFAULT.adj + '"]');
      if (adj) adj.checked = true;
      var over = $('tax-over85'); if (over) over.checked = TAX_DEFAULT.over85;
      var first = $('tax-first'); if (first) first.checked = TAX_DEFAULT.firstHome;
      fillValues({ 'tax-price': TAX_DEFAULT.price });
      syncTaxFields();
      renderTax();
    });
    syncTaxFields();
    renderTax();
  }

  function boot() {
    initRefi();
    initYield();
    initTax();
    var y = document.querySelectorAll('[data-year]');
    for (var i = 0; i < y.length; i++) y[i].textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
