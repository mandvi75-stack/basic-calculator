/* =============================================
   CALCULATOR — JavaScript
   Features:
   - All 4 arithmetic ops (+, -, ×, ÷)
   - Chained calculations
   - Percentage, sign toggle, decimal
   - Real-time result preview
   - Keyboard support
   - AC / clear logic
   - Error handling (div by 0)
   - Ripple effect on buttons
   ============================================= */

// ── State ──────────────────────────────────────
const state = {
  display:       '0',       // what's shown in big text
  operand:       null,      // stored left-hand number
  operator:      null,      // current pending operator
  waitingForNum: false,     // true after operator pressed
  justEvaled:    false,     // true right after = pressed
};

// ── DOM refs ───────────────────────────────────
const expressionEl  = document.getElementById('expression');
const resultPreview = document.getElementById('resultPreview');
const displayWrap   = document.querySelector('.display-wrap');
const opButtons     = document.querySelectorAll('.btn-op');

// ── Render ─────────────────────────────────────
function render() {
  expressionEl.textContent = state.display;
  expressionEl.classList.remove('shrink', 'tiny', 'error');

  const len = state.display.length;
  if (len > 12) expressionEl.classList.add('tiny');
  else if (len > 8) expressionEl.classList.add('shrink');

  // Real-time preview (only when operator is set and we have a second operand)
  if (state.operator && !state.waitingForNum && state.operand !== null) {
    const preview = calculate(state.operand, parseFloat(state.display), state.operator);
    resultPreview.textContent = preview !== null ? `= ${formatNumber(preview)}` : '';
  } else {
    resultPreview.textContent = '';
  }

  // Highlight active operator button
  opButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.value === state.operator && state.waitingForNum);
  });
}

// ── Core calculate ─────────────────────────────
function calculate(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? null : a / b;
    default:  return b;
  }
}

// ── Format number (trim floating point noise) ──
function formatNumber(n) {
  if (n === null) return 'Error';
  // Handle very large/small numbers
  if (Math.abs(n) >= 1e12 || (Math.abs(n) < 1e-6 && n !== 0)) {
    return n.toExponential(4);
  }
  // Trim float noise: 0.1 + 0.2 = 0.30000000000000004 → 0.3
  const str = parseFloat(n.toPrecision(12)).toString();
  return str;
}

// ── Input handlers ─────────────────────────────

function inputNumber(digit) {
  if (state.waitingForNum) {
    state.display = digit;
    state.waitingForNum = false;
  } else if (state.justEvaled) {
    // Start fresh after =
    state.display = digit;
    state.operand  = null;
    state.operator = null;
    state.justEvaled = false;
  } else {
    if (state.display === '0' && digit !== '.') {
      state.display = digit;
    } else if (state.display.length < 15) {
      state.display += digit;
    }
  }
  render();
}

function inputOperator(op) {
  const current = parseFloat(state.display);

  if (state.operator && !state.waitingForNum) {
    // Chain: compute before setting new operator
    const result = calculate(state.operand, current, state.operator);
    if (result === null) { showError(); return; }
    state.operand = result;
    state.display = formatNumber(result);
  } else {
    state.operand = current;
  }

  state.operator     = op;
  state.waitingForNum = true;
  state.justEvaled   = false;
  render();
}

function inputEquals() {
  if (state.operator === null || state.operand === null) return;

  const current = parseFloat(state.display);
  const result  = calculate(state.operand, current, state.operator);

  flashDisplay();

  if (result === null) { showError(); return; }

  state.display      = formatNumber(result);
  state.operand      = null;
  state.operator     = null;
  state.waitingForNum = false;
  state.justEvaled   = true;
  resultPreview.textContent = '';
  render();
}

function inputClear() {
  state.display      = '0';
  state.operand      = null;
  state.operator     = null;
  state.waitingForNum = false;
  state.justEvaled   = false;
  resultPreview.textContent = '';
  render();
}

function inputSign() {
  if (state.display === '0' || state.display === 'Error') return;
  state.display = state.display.startsWith('-')
    ? state.display.slice(1)
    : '-' + state.display;
  render();
}

function inputPercent() {
  const n = parseFloat(state.display);
  if (isNaN(n)) return;
  state.display = formatNumber(n / 100);
  state.justEvaled = false;
  render();
}

function inputDecimal() {
  if (state.waitingForNum) {
    state.display = '0.';
    state.waitingForNum = false;
    render();
    return;
  }
  if (!state.display.includes('.')) {
    state.display += '.';
    render();
  }
}

// ── Error state ────────────────────────────────
function showError() {
  state.display      = 'Error';
  state.operand      = null;
  state.operator     = null;
  state.waitingForNum = false;
  state.justEvaled   = false;
  resultPreview.textContent = 'Division by zero';
  expressionEl.textContent  = 'Error';
  expressionEl.classList.add('error');
}

// ── Flash display ──────────────────────────────
function flashDisplay() {
  displayWrap.classList.remove('flash');
  void displayWrap.offsetWidth; // reflow
  displayWrap.classList.add('flash');
  setTimeout(() => displayWrap.classList.remove('flash'), 350);
}

// ── Ripple effect ──────────────────────────────
function addRipple(btn, event) {
  const circle = document.createElement('span');
  circle.classList.add('ripple-circle');
  const rect = btn.getBoundingClientRect();
  const x = event.clientX - rect.left - 15;
  const y = event.clientY - rect.top  - 15;
  circle.style.left = x + 'px';
  circle.style.top  = y + 'px';
  btn.appendChild(circle);
  setTimeout(() => circle.remove(), 500);
}

// ── Button click routing ───────────────────────
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    addRipple(btn, e);

    const action = btn.dataset.action;
    const value  = btn.dataset.value;

    switch (action) {
      case 'number':   inputNumber(value);   break;
      case 'operator': inputOperator(value); break;
      case 'equals':   inputEquals();        break;
      case 'clear':    inputClear();         break;
      case 'sign':     inputSign();          break;
      case 'percent':  inputPercent();       break;
      case 'decimal':  inputDecimal();       break;
    }
  });
});

// ── Keyboard support ───────────────────────────
const keyMap = {
  '0': () => inputNumber('0'),
  '1': () => inputNumber('1'),
  '2': () => inputNumber('2'),
  '3': () => inputNumber('3'),
  '4': () => inputNumber('4'),
  '5': () => inputNumber('5'),
  '6': () => inputNumber('6'),
  '7': () => inputNumber('7'),
  '8': () => inputNumber('8'),
  '9': () => inputNumber('9'),
  '.': () => inputDecimal(),
  ',': () => inputDecimal(),
  '+': () => inputOperator('+'),
  '-': () => inputOperator('−'),
  '*': () => inputOperator('×'),
  '/': () => inputOperator('÷'),
  'Enter':     () => inputEquals(),
  '=':         () => inputEquals(),
  'Backspace': () => {
    if (state.display.length > 1 && state.display !== 'Error') {
      state.display = state.display.slice(0, -1) || '0';
    } else {
      state.display = '0';
    }
    render();
  },
  'Escape': () => inputClear(),
  '%':      () => inputPercent(),
};

document.addEventListener('keydown', (e) => {
  const handler = keyMap[e.key];
  if (handler) {
    e.preventDefault();
    handler();

    // Briefly highlight the corresponding button
    const keyToBtn = {
      '+': '[data-value="+"]',
      '-': '[data-value="−"]',
      '*': '[data-value="×"]',
      '/': '[data-value="÷"]',
      'Enter': '[data-action="equals"]',
      '=':     '[data-action="equals"]',
      'Escape':    '[data-action="clear"]',
      'Backspace': '[data-action="clear"]',
    };

    let selector = keyToBtn[e.key];
    if (!selector && /^\d$/.test(e.key)) selector = `[data-value="${e.key}"]`;
    if (!selector && e.key === '.') selector = '[data-action="decimal"]';
    if (!selector && e.key === '%') selector = '[data-action="percent"]';

    if (selector) {
      const el = document.querySelector(selector);
      if (el) {
        el.classList.add('active');
        setTimeout(() => el.classList.remove('active'), 120);
      }
    }
  }
});

// ── Init ───────────────────────────────────────
render();