
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. GET HTML ELEMENTS
    // =====================================

    const inputBox = document.getElementById("inputBox");
    const previousExpression = document.getElementById("previousExpression");
    const status = document.getElementById("status");

    const historyList = document.getElementById("historyList");
    const historyPanel = document.getElementById("historyPanel");

    const historyToggle = document.getElementById("historyToggle");
    const themeToggle = document.getElementById("themeToggle");
    const clearHistory = document.getElementById("clearHistory");

    const buttonGrid = document.querySelector(".button-grid");
    const scientificSection = document.querySelector(".scientific-section");

    // =====================================
    // 2. CALCULATOR VARIABLES
    // =====================================

    let expression = "";
    let history = [];
    let isDegree = true;
    let justCalculated = false;

    // =====================================
    // 3. DISPLAY FUNCTIONS
    // =====================================

    function updateDisplay() {
        inputBox.value = expression || "";

        inputBox.placeholder = expression ? "" : "0";
    }

    function showStatus(message) {
        status.textContent = message;
    }

    function clearDisplay() {
        expression = "";
        justCalculated = false;

        previousExpression.textContent = "";

        updateDisplay();
        showStatus("Ready");
    }

    // =====================================
    // 4. INSERT VALUE
    // =====================================

    function insertValue(value) {

        if (justCalculated) {

            const isOperator = ["+", "-", "*", "/", "%", "**"].includes(value);

            if (!isOperator) {
                expression = "";
            }

            justCalculated = false;
        }

        expression += value;

        updateDisplay();
        showStatus("Calculating...");
    }

    // =====================================
    // 5. DELETE LAST CHARACTER
    // =====================================

    function deleteLast() {

        if (justCalculated) {
            clearDisplay();
            return;
        }

        expression = expression.slice(0, -1);

        updateDisplay();
        showStatus("Ready");
    }

    // =====================================
    // 6. SIGN CHANGE
    // =====================================

    function changeSign() {

        if (!expression) {
            expression = "-";
        } else {
            expression = `-(${expression})`;
        }

        justCalculated = false;

        updateDisplay();
    }

    // =====================================
    // 7. MATHEMATICAL PARSER
    // =====================================

    function tokenize(source) {

        const tokens = [];

        const pattern =
            /\s*(Math\.log10|Math\.sqrt|Math\.sin|Math\.cos|Math\.tan|Math\.log|Math\.PI|Math\.E|[0-9]*\.?[0-9]+(?:[eE][+-]?[0-9]+)?|\*\*|[()+\-*/%])\s*/gy;

        let position = 0;

        while (position < source.length) {

            pattern.lastIndex = position;

            const match = pattern.exec(source);

            if (!match || match[0].length === 0) {
                throw new Error("Invalid expression");
            }

            tokens.push(match[1]);

            position = pattern.lastIndex;
        }

        return tokens;
    }

    // =====================================
    // 8. RECURSIVE DESCENT PARSER
    // =====================================

    function evaluateExpression(source) {

        const tokens = tokenize(source);

        let position = 0;

        function peek() {
            return tokens[position];
        }

        function consume() {
            return tokens[position++];
        }

        function parsePrimary() {

            const token = consume();

            if (token === undefined) {
                throw new Error("Incomplete expression");
            }

            // Parentheses
            if (token === "(") {

                const value = parseAddSubtract();

                if (consume() !== ")") {
                    throw new Error("Missing closing bracket");
                }

                return value;
            }

            // Unary operators
            if (token === "+") {
                return parseUnary();
            }

            if (token === "-") {
                return -parseUnary();
            }

            // Mathematical constants
            if (token === "Math.PI") {
                return Math.PI;
            }

            if (token === "Math.E") {
                return Math.E;
            }

            // Numbers
            if (/^[0-9]/.test(token)) {

                const number = Number(token);

                if (!Number.isFinite(number)) {
                    throw new Error("Invalid number");
                }

                return number;
            }

            throw new Error("Invalid input");
        }

        function parseFunction() {

            const token = peek();

            const functions = [
                "Math.sin",
                "Math.cos",
                "Math.tan",
                "Math.log",
                "Math.log10",
                "Math.sqrt"
            ];

            if (functions.includes(token)) {

                consume();

                if (consume() !== "(") {
                    throw new Error("Function requires parentheses");
                }

                const value = parseAddSubtract();

                if (consume() !== ")") {
                    throw new Error("Missing closing bracket");
                }

                switch (token) {

                    case "Math.sin":
                        return Math.sin(
                            isDegree ? value * Math.PI / 180 : value
                        );

                    case "Math.cos":
                        return Math.cos(
                            isDegree ? value * Math.PI / 180 : value
                        );

                    case "Math.tan":
                        return Math.tan(
                            isDegree ? value * Math.PI / 180 : value
                        );

                    case "Math.log":
                        return Math.log(value);

                    case "Math.log10":
                        return Math.log10(value);

                    case "Math.sqrt":
                        return Math.sqrt(value);
                }
            }

            return parsePrimary();
        }

        function parsePower() {

            let left = parseFunction();

            if (peek() === "**") {

                consume();

                const right = parseUnary();

                left = Math.pow(left, right);
            }

            return left;
        }

        function parseUnary() {

            if (peek() === "+") {
                consume();
                return parseUnary();
            }

            if (peek() === "-") {
                consume();
                return -parseUnary();
            }

            return parsePower();
        }

        function parseMultiplyDivide() {

            let left = parseUnary();

            while (["*", "/", "%"].includes(peek())) {

                const operator = consume();

                const right = parseUnary();

                if (operator === "*") {
                    left *= right;
                }

                if (operator === "/") {

                    if (right === 0) {
                        throw new Error("Cannot divide by zero");
                    }

                    left /= right;
                }

                if (operator === "%") {

                    if (right === 0) {
                        throw new Error("Cannot divide by zero");
                    }

                    left %= right;
                }
            }

            return left;
        }

        function parseAddSubtract() {

            let left = parseMultiplyDivide();

            while (peek() === "+" || peek() === "-") {

                const operator = consume();

                const right = parseMultiplyDivide();

                if (operator === "+") {
                    left += right;
                }

                if (operator === "-") {
                    left -= right;
                }
            }

            return left;
        }

        const result = parseAddSubtract();

        if (position !== tokens.length) {
            throw new Error("Invalid mathematical expression");
        }

        if (!Number.isFinite(result)) {
            throw new Error("Math error");
        }

        return result;
    }

    // =====================================
    // 9. FORMAT RESULT
    // =====================================

    function formatResult(value) {

        if (Object.is(value, -0)) {
            value = 0;
        }

        return Number(value.toPrecision(12)).toString();
    }

    // =====================================
    // 10. CALCULATE
    // =====================================

    function calculate() {

        if (!expression.trim()) {
            showStatus("Enter an expression");
            return;
        }

        const originalExpression = expression;

        try {

            const result = evaluateExpression(expression);

            const formattedResult = formatResult(result);

            // Save calculation
            addToHistory(originalExpression, formattedResult);

            previousExpression.textContent =
                originalExpression + " =";

            expression = formattedResult;

            justCalculated = true;

            updateDisplay();

            showStatus("Calculation successful");

        } catch (error) {

            showStatus(error.message);

        }
    }

    // =====================================
    // 11. CALCULATION HISTORY
    // =====================================

    function addToHistory(expressionValue, resultValue) {

        history.unshift({
            expression: expressionValue,
            result: resultValue
        });

        if (history.length > 20) {
            history.pop();
        }

        renderHistory();
    }

    function renderHistory() {

        historyList.innerHTML = "";

        if (history.length === 0) {

            historyList.innerHTML = `
                <div class="empty-history">
                    <span>◷</span>
                    <p>No calculations yet</p>
                </div>
            `;

            return;
        }

        history.forEach((item, index) => {

            const historyItem = document.createElement("div");

            historyItem.className = "history-item";

            const expressionText = document.createElement("p");
            expressionText.className = "history-expression";
            expressionText.textContent = item.expression;

            const resultText = document.createElement("h3");
            resultText.className = "history-result";
            resultText.textContent = "= " + item.result;

            historyItem.append(expressionText, resultText);

            historyItem.addEventListener("click", () => {

                expression = item.result;

                justCalculated = true;

                previousExpression.textContent =
                    item.expression + " =";

                updateDisplay();

                showStatus("History result loaded");
            });

            historyList.appendChild(historyItem);

        });
    }

    // =====================================
    // 12. CLEAR HISTORY
    // =====================================

    clearHistory.addEventListener("click", () => {

        history = [];

        renderHistory();

        showStatus("History cleared");

    });

    // =====================================
    // 13. BUTTON EVENT HANDLING
    // =====================================

    function handleButtonClick(event) {

        const button = event.target.closest("button");

        if (!button) return;

        if (button.dataset.action === "clear") {
            clearDisplay();
            return;
        }

        if (button.dataset.action === "delete") {
            deleteLast();
            return;
        }

        if (button.dataset.action === "calculate") {
            calculate();
            return;
        }

        if (button.dataset.action === "sign") {
            changeSign();
            return;
        }

        const value = button.dataset.value;

        if (value !== undefined) {
            insertValue(value);
        }
    }

    buttonGrid.addEventListener("click", handleButtonClick);

    scientificSection.addEventListener("click", handleButtonClick);

    // =====================================
    // 14. DEGREE / RADIAN MODE
    // =====================================

    function updateAngleMode() {

        const modeLabel = document.querySelector(".display-footer span");

        if (modeLabel) {
            modeLabel.textContent = isDegree ? "DEG" : "RAD";
        }

        showStatus(isDegree ? "Degree mode" : "Radian mode");
    }

    document.querySelector(".display-footer span")
        ?.addEventListener("click", () => {

            isDegree = !isDegree;

            updateAngleMode();

        });

    // =====================================
    // 15. HISTORY PANEL TOGGLE
    // =====================================

    historyToggle.addEventListener("click", () => {

        historyPanel.classList.toggle("active");

    });

    // =====================================
    // 16. DARK / LIGHT THEME
    // =====================================

    themeToggle.addEventListener("click", () => {

        document.body.classList.toggle("light-theme");

        const isLight =
            document.body.classList.contains("light-theme");

        themeToggle.textContent = isLight ? "☾" : "☀";

    });

    // =====================================
    // 17. KEYBOARD SUPPORT
    // =====================================

    document.addEventListener("keydown", (event) => {

        const key = event.key;

        if (/^[0-9.]$/.test(key)) {

            insertValue(key);

        }

        else if (["+", "-", "*", "/", "%", "(", ")"].includes(key)) {

            insertValue(key);

        }

        else if (key === "^") {

            insertValue("**");

        }

        else if (key === "Enter" || key === "=") {

            event.preventDefault();

            calculate();

        }

        else if (key === "Backspace") {

            deleteLast();

        }

        else if (key === "Escape") {

            clearDisplay();

        }

    });

    // =====================================
    // 18. INITIALIZE CALCULATOR
    // =====================================

    updateDisplay();

    renderHistory();

    updateAngleMode();

    console.log("NovaCalc initialized successfully!");

});
