
/* ==========================================
   NEBULA X - SCIENTIFIC CALCULATOR ENGINE
   Vanilla JavaScript | No eval()
========================================== */

/* ---------- DOM ELEMENTS ---------- */

const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");
const angleLabel = document.getElementById("angleLabel");

const calculator = document.querySelector(".calculator");
const historyButton = document.getElementById("historyBtn");
const sciToggleBtn = document.getElementById("sciToggleBtn");
const sciToggleLabel = document.getElementById("sciToggleLabel");
const modeButtons = document.querySelectorAll(".mode-btn");

/* ---------- APPLICATION STATE ---------- */

let expression = "";
let angleMode = "DEG";
let isScientificMode = true;
let justEvaluated = false;
let lastAnswer = "0";

const calculationHistory = [];


/* ==========================================
   1. DISPLAY FUNCTIONS
========================================== */

function updateDisplay() {
  expressionDisplay.textContent = expression || "Ready for calculation";
}

function showResult(value) {
  resultDisplay.textContent = value;
}

function formatResult(value) {
  if (!Number.isFinite(value)) {
    throw new Error("Math Error");
  }

  if (Object.is(value, -0)) {
    value = 0;
  }

  return Number.parseFloat(value.toPrecision(12)).toString();
}

function showError(message) {
  showResult(message);
  resultDisplay.classList.add("error");
}

function clearError() {
  resultDisplay.classList.remove("error");
}


/* ==========================================
   2. INPUT FUNCTIONS
========================================== */

function appendNumber(number) {
  clearError();

  if (justEvaluated) {
    expression = "";
    justEvaluated = false;
  }

  const parts = expression.split(/[+\-×÷*/^()%]/);
  const currentNumber = parts[parts.length - 1];

  // Avoid multiple leading zeros.
  if (currentNumber === "0" && number === "0") {
    return;
  }

  if (currentNumber === "0" && number !== "0") {
    expression = expression.slice(0, -1);
  }

  if (expression.endsWith("Ans")) {
    expression += "×";
  }

  expression += number;

  updateDisplay();
}

function appendDecimal() {
  clearError();

  if (justEvaluated) {
    expression = "";
    justEvaluated = false;
  }

  const parts = expression.split(/[+\-×÷*/^()%]/);
  const currentNumber = parts[parts.length - 1];

  if (currentNumber.includes(".")) {
    return;
  }

  if (!currentNumber) {
    expression += "0.";
  } else {
    expression += ".";
  }

  updateDisplay();
}

function appendOperator(operator) {
  clearError();

  if (justEvaluated) {
    justEvaluated = false;
  }

  if (!expression) {
    if (operator === "−") {
      expression = "−";
      updateDisplay();
    }

    return;
  }

  const lastCharacter = expression.slice(-1);

  if (["+", "−", "×", "÷", "^"].includes(lastCharacter)) {
    // Allow negative numbers after an operator.
    if (operator === "−" && lastCharacter !== "−") {
      expression += operator;
    } else {
      expression = expression.slice(0, -1) + operator;
    }
  } else {
    expression += operator;
  }

  updateDisplay();
}

function appendFunction(name) {
  clearError();

  if (justEvaluated) {
    expression = "";
    justEvaluated = false;
  }

  const last = expression.slice(-1);

  if (/[0-9πe)%]/.test(last) || expression.endsWith("Ans")) {
    expression += "×";
  }

  expression += name + "(";

  updateDisplay();
}

function appendConstant(value) {
  clearError();

  if (justEvaluated) {
    expression = "";
    justEvaluated = false;
  }

  const last = expression.slice(-1);

  if (/[0-9πe)%]/.test(last) || expression.endsWith("Ans")) {
    expression += "×";
  }

  expression += value;

  updateDisplay();
}

function appendAns() {
  clearError();

  if (justEvaluated) {
    expression = "";
    justEvaluated = false;
  }

  const last = expression.slice(-1);

  if (/[0-9πe)%]/.test(last) || expression.endsWith("Ans")) {
    expression += "×";
  }

  expression += "Ans";

  updateDisplay();
}

function appendParenthesis(value) {
  clearError();

  if (justEvaluated) {
    if (value === "(") {
      expression = "";
    }

    justEvaluated = false;
  }

  if (value === "(") {
    const last = expression.slice(-1);

    if (/[0-9πe)%]/.test(last) || expression.endsWith("Ans")) {
      expression += "×";
    }
  }

  expression += value;

  updateDisplay();
}

function appendPercent() {
  clearError();

  if (!expression || justEvaluated) {
    return;
  }

  const last = expression.slice(-1);

  if (/[0-9πe)]/.test(last) || expression.endsWith("Ans")) {
    expression += "%";
    updateDisplay();
  }
}

function appendSquare() {
  clearError();

  if (!expression) return;

  if (justEvaluated) {
    justEvaluated = false;
  }

  const last = expression.slice(-1);

  if (/[0-9πe)%]/.test(last) || expression.endsWith("Ans")) {
    expression += "^2";
    updateDisplay();
  }
}


/* ==========================================
   3. CLEAR AND BACKSPACE
========================================== */

function clearCalculator() {
  expression = "";
  justEvaluated = false;

  clearError();
  updateDisplay();
  showResult("0");
}

function backspace() {
  clearError();

  if (justEvaluated) {
    clearCalculator();
    return;
  }

  if (expression.endsWith("Ans")) {
    expression = expression.slice(0, -3);
  } else {
    expression = expression.slice(0, -1);
  }

  updateDisplay();
}


/* ==========================================
   4. MATHEMATICAL EXPRESSION PARSER
========================================== */

// Convert visible symbols into parser symbols.

function tokenize(input) {
  const normalized = input
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-");

  const pattern =
    /\s*(?:(\d+(?:\.\d*)?|\.\d+)|([a-zA-Z]+|π)|([+\-*/^()%]))/gy;

  const tokens = [];
  let position = 0;

  while (position < normalized.length) {
    pattern.lastIndex = position;

    const match = pattern.exec(normalized);

    if (!match) {
      throw new Error("Invalid Expression");
    }

    position = pattern.lastIndex;

    if (match[1] !== undefined) {
      tokens.push({
        type: "number",
        value: Number(match[1])
      });
    } else if (match[2] !== undefined) {
      tokens.push({
        type: "name",
        value: match[2]
      });
    } else {
      tokens.push({
        type: "operator",
        value: match[3]
      });
    }
  }

  return tokens;
}


// Recursive descent parser.

class ExpressionParser {
  constructor(tokens, mode, ansValue = 0) {
    this.tokens = tokens;
    this.position = 0;
    this.angleMode = mode;
    this.ansValue = ansValue;
  }

  peek() {
    return this.tokens[this.position];
  }

  consume(value) {
    const token = this.peek();

    if (!token || token.value !== value) {
      throw new Error("Invalid Expression");
    }

    this.position++;
    return token;
  }

  parse() {
    if (this.tokens.length === 0) {
      throw new Error("Empty Expression");
    }

    const value = this.parseExpression();

    if (this.position !== this.tokens.length) {
      throw new Error("Invalid Expression");
    }

    return value;
  }

  // Addition and subtraction.

  parseExpression() {
    let value = this.parseTerm();

    while (
      this.peek() &&
      ["+", "-"].includes(this.peek().value)
    ) {
      const operator = this.peek().value;
      this.position++;

      const right = this.parseTerm();

      value = operator === "+"
        ? value + right
        : value - right;
    }

    return value;
  }

  // Multiplication and division.

  parseTerm() {
    let value = this.parseUnary();

    while (
      this.peek() &&
      ["*", "/"].includes(this.peek().value)
    ) {
      const operator = this.peek().value;
      this.position++;

      const right = this.parseUnary();

      if (operator === "*") {
        value *= right;
      } else {
        if (right === 0) {
          throw new Error("Cannot divide by zero");
        }

        value /= right;
      }
    }

    return value;
  }

  // Positive and negative numbers.

  parseUnary() {
    if (this.peek()?.value === "+") {
      this.position++;
      return this.parseUnary();
    }

    if (this.peek()?.value === "-") {
      this.position++;
      return -this.parseUnary();
    }

    return this.parsePower();
  }

  // Exponentiation.

  parsePower() {
    let value = this.parsePostfix();

    if (this.peek()?.value === "^") {
      this.position++;

      const exponent = this.parseUnary();
      value = Math.pow(value, exponent);
    }

    return value;
  }

  // Percentage.

  parsePostfix() {
    let value = this.parsePrimary();

    while (this.peek()?.value === "%") {
      this.position++;
      value /= 100;
    }

    return value;
  }

  // Numbers, constants, functions and parentheses.

  parsePrimary() {
    const token = this.peek();

    if (!token) {
      throw new Error("Incomplete Expression");
    }

    // Number.
    if (token.type === "number") {
      this.position++;
      return token.value;
    }

    // Parentheses.
    if (token.value === "(") {
      this.position++;

      const value = this.parseExpression();

      this.consume(")");

      return value;
    }

    // Constants and scientific functions.
    if (token.type === "name") {
      this.position++;

      const name = token.value;

      if (name === "π") {
        return Math.PI;
      }

      if (name === "e") {
        return Math.E;
      }

      if (name === "Ans") {
        return this.ansValue;
      }

      this.consume("(");

      const value = this.parseExpression();

      this.consume(")");

      return this.calculateFunction(name, value);
    }

    throw new Error("Invalid Expression");
  }

  // Scientific function calculations.

  calculateFunction(name, value) {
    switch (name) {
      case "sin":
        return Math.sin(this.toRadians(value));

      case "cos":
        return Math.cos(this.toRadians(value));

      case "tan":
        if (this.angleMode === "DEG") {
          const normalized = ((value % 180) + 180) % 180;

          if (Math.abs(normalized - 90) < 1e-10) {
            throw new Error("Undefined Result");
          }
        }

        return Math.tan(this.toRadians(value));

      case "sqrt":
        if (value < 0) {
          throw new Error("Invalid Square Root");
        }

        return Math.sqrt(value);

      case "log":
        if (value <= 0) {
          throw new Error("Invalid Logarithm");
        }

        return Math.log10(value);

      case "ln":
        if (value <= 0) {
          throw new Error("Invalid Logarithm");
        }

        return Math.log(value);

      default:
        throw new Error("Unknown Function");
    }
  }

  toRadians(value) {
    return this.angleMode === "DEG"
      ? value * (Math.PI / 180)
      : value;
  }
}


/* ==========================================
   5. EVALUATE EXPRESSION
========================================== */

function evaluateExpression(input) {
  const tokens = tokenize(input);

  const parser = new ExpressionParser(tokens, angleMode, Number(lastAnswer) || 0);

  return parser.parse();
}

function calculate() {
  if (!expression) return;

  const originalExpression = expression;

  try {
    const answer = evaluateExpression(expression);
    const formattedAnswer = formatResult(answer);

    lastAnswer = formattedAnswer;

    calculationHistory.unshift({
      expression: originalExpression,
      result: formattedAnswer
    });

    expressionDisplay.textContent = originalExpression;
    expression = formattedAnswer;

    showResult(formattedAnswer);

    clearError();
    justEvaluated = true;

  } catch (error) {
    showError(error.message || "Math Error");
    justEvaluated = false;
  }
}


/* ==========================================
   6. BUTTON EVENT LISTENERS
========================================== */

calculator.addEventListener("click", function (event) {
  const button = event.target.closest(".calc-btn");

  if (!button) return;

  const action = button.dataset.action;
  const value = button.dataset.value;

  switch (action) {
    case "number":
      appendNumber(value);
      break;

    case "decimal":
      appendDecimal();
      break;

    case "operator":
      appendOperator(value);
      break;

    case "function":
      if (value === "square") {
        appendSquare();
      } else if (value === "power") {
        appendOperator("^");
      } else {
        appendFunction(value);
      }
      break;

    case "constant":
      appendConstant(value === "pi" ? "π" : "e");
      break;

    case "ans":
      appendAns();
      break;

    case "parenthesis":
      appendParenthesis(value);
      break;

    case "percent":
      appendPercent();
      break;

    case "clear":
      clearCalculator();
      break;

    case "backspace":
      backspace();
      break;

    case "equals":
      calculate();
      break;
  }
});


/* ==========================================
   7. DEG / RAD MODE
========================================== */

modeButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    angleMode = button.dataset.mode;

    modeButtons.forEach(function (modeButton) {
      modeButton.classList.remove("active");
    });

    button.classList.add("active");

    angleLabel.textContent = isScientificMode
      ? angleMode + " MODE"
      : "BASIC MODE";
  });
});

/* ==========================================
   7B. 3D BASIC <-> SCIENTIFIC MODE SWITCH
   ========================================== */

if (sciToggleBtn) {
  sciToggleBtn.addEventListener("click", function () {
    isScientificMode = !isScientificMode;

    calculator.classList.toggle("basic-mode", !isScientificMode);
    sciToggleBtn.classList.toggle("active", isScientificMode);
    sciToggleBtn.setAttribute("aria-pressed", String(isScientificMode));
    sciToggleLabel.textContent = isScientificMode ? "Scientific" : "Basic";
    angleLabel.textContent = isScientificMode ? angleMode + " MODE" : "BASIC MODE";
  });
}

/* ==========================================
   7C. SUBTLE 3D MOUSE PARALLAX TILT
   ========================================== */

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.addEventListener("mousemove", function (event) {
  if (prefersReducedMotion.matches || !historyOverlay.hidden) {
    return;
  }

  const rect = calculator.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const deltaX = (event.clientX - centerX) / (window.innerWidth / 2);
  const deltaY = (event.clientY - centerY) / (window.innerHeight / 2);

  const rotateY = Math.max(-5, Math.min(5, deltaX * 4.5));
  const rotateX = Math.max(-4, Math.min(6, 2 - deltaY * 4));

  calculator.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
});

document.addEventListener("mouseleave", function () {
  calculator.style.transform = "perspective(1200px) rotateX(2deg) rotateY(0deg)";
});


/* ==========================================
   8. KEYBOARD SUPPORT
========================================== */

function pulseButtonForKey(selector) {
  const btn = calculator.querySelector(selector);
  if (!btn) return;
  btn.classList.add("is-pressed");
  setTimeout(function () {
    btn.classList.remove("is-pressed");
  }, 130);
}

document.addEventListener("keydown", function (event) {
  const key = event.key;

  // Avoid interfering with browser shortcuts.
  if (event.ctrlKey || event.altKey || event.metaKey) {
    return;
  }

  if (/^\d$/.test(key)) {
    appendNumber(key);
    pulseButtonForKey(`.calc-btn[data-action="number"][data-value="${key}"]`);
  } else if (key === ".") {
    appendDecimal();
    pulseButtonForKey(`.calc-btn[data-action="decimal"]`);
  } else if (["+", "-", "*", "/", "^"].includes(key)) {
    const operators = {
      "+": "+",
      "-": "−",
      "*": "×",
      "/": "÷",
      "^": "^"
    };

    const op = operators[key];
    appendOperator(op);
    if (op === "^") {
      pulseButtonForKey(`.calc-btn[data-action="function"][data-value="power"]`);
    } else {
      pulseButtonForKey(`.calc-btn[data-action="operator"][data-value="${op}"]`);
    }
  } else if (key === "(" || key === ")") {
    appendParenthesis(key);
    pulseButtonForKey(`.calc-btn[data-action="parenthesis"][data-value="${key}"]`);
  } else if (key === "%") {
    appendPercent();
    pulseButtonForKey(`.calc-btn[data-action="percent"]`);
  } else if (key === "Enter" || key === "=") {
    calculate();
    pulseButtonForKey(`.calc-btn[data-action="equals"]`);
  } else if (key === "Backspace") {
    backspace();
    pulseButtonForKey(`.calc-btn[data-action="backspace"]`);
  } else if (key === "Escape") {
    if (!historyOverlay.hidden) {
      historyOverlay.hidden = true;
    } else {
      clearCalculator();
      pulseButtonForKey(`.calc-btn[data-action="clear"]`);
    }
  } else {
    return;
  }

  event.preventDefault();
});


/* ==========================================
   9. CALCULATION HISTORY
========================================== */

/* ==========================================
   9. FULL-SCREEN CALCULATION HISTORY
   ========================================== */

const historyOverlay = document.createElement("div");

historyOverlay.className = "history-overlay";
historyOverlay.hidden = true;
historyOverlay.setAttribute("role", "dialog");
historyOverlay.setAttribute("aria-modal", "true");
historyOverlay.setAttribute("aria-label", "Calculation History");

historyOverlay.innerHTML = `
  <div class="history-modal">
    <div class="history-heading">
      <strong>CALCULATION HISTORY</strong>
      <div class="history-actions">
        <button type="button" class="history-clear-all" id="historyClearAll">Clear All</button>
        <button type="button" class="history-close" aria-label="Close history">✕</button>
      </div>
    </div>
    <div class="history-list"></div>
  </div>
`;

document.body.appendChild(historyOverlay);

const historyList = historyOverlay.querySelector(".history-list");
const historyClearAllBtn = historyOverlay.querySelector("#historyClearAll");

function renderHistory() {
  historyList.replaceChildren();
  historyClearAllBtn.hidden = calculationHistory.length === 0;

  if (calculationHistory.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "history-empty";
    emptyMessage.textContent = "No calculations yet. Start calculating!";
    historyList.appendChild(emptyMessage);
    return;
  }

  calculationHistory.forEach(function (item, index) {
    const row = document.createElement("div");
    row.className = "history-row";

    const entry = document.createElement("button");
    entry.type = "button";
    entry.className = "history-entry";

    const oldExpression = document.createElement("span");
    oldExpression.textContent = item.expression;

    const oldResult = document.createElement("strong");
    oldResult.textContent = "= " + item.result;

    entry.append(oldExpression, oldResult);

    entry.addEventListener("click", function () {
      expression = item.result;
      justEvaluated = true;

      clearError();
      updateDisplay();
      showResult(item.result);

      historyOverlay.hidden = true;
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "history-delete";
    deleteBtn.setAttribute("aria-label", "Delete history item");
    deleteBtn.title = "Delete";
    deleteBtn.textContent = "🗑";

    deleteBtn.addEventListener("click", function () {
      calculationHistory.splice(index, 1);
      renderHistory();
    });

    row.append(entry, deleteBtn);
    historyList.appendChild(row);
  });
}

historyButton.addEventListener("click", function () {
  renderHistory();
  historyOverlay.hidden = false;
});

historyOverlay.querySelector(".history-close")
  .addEventListener("click", function () {
    historyOverlay.hidden = true;
  });

historyClearAllBtn.addEventListener("click", function () {
  calculationHistory.length = 0;
  renderHistory();
});

historyOverlay.addEventListener("click", function (event) {
  if (event.target === historyOverlay) {
    historyOverlay.hidden = true;
  }
});


/* ==========================================
   10. INITIALIZE CALCULATOR
========================================== */

clearCalculator();

console.log("NEBULA X Calculator Engine Ready.");
