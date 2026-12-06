
"use strict";

// ---------- HTML ELEMENTS ----------

const form = document.getElementById("transaction-form");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const balanceDisplay = document.getElementById("balance");
const incomeDisplay = document.getElementById("income");
const expensesDisplay = document.getElementById("expenses");
const dailyExpenseDisplay = document.getElementById("daily-expenses");

const transactionList = document.getElementById("transaction-list");
const filterDateInput = document.getElementById("filter-date");

const dailyBudgetInput = document.getElementById("daily-budget");
const monthlyBudgetInput = document.getElementById("monthly-budget");
const saveBudgetButton = document.getElementById("save-budget");
const budgetWarning = document.getElementById("budget-warning");

const survivalDaysDisplay = document.getElementById("survival-days");
const survivalMessage = document.getElementById("survival-message");
const averageDailyInput =
    document.getElementById("average-daily-expense");

const billForm = document.getElementById("bill-form");
const billNameInput = document.getElementById("bill-name");
const billAmountInput = document.getElementById("bill-amount");
const billDateInput = document.getElementById("bill-date");
const billList = document.getElementById("bill-list");

const savingSuggestions = document.getElementById("saving-suggestions");


// ---------- DATE AND CURRENCY HELPERS ----------

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    if (!dateString) return "";

    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatMoney(amount) {
    return "₹" + amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function getMonth(dateString) {
    return dateString.slice(0, 7);
}

function getDaysBetween(date1, date2) {
    const first = new Date(date1 + "T00:00:00");
    const second = new Date(date2 + "T00:00:00");

    return Math.round((second - first) / 86400000);
}


// ---------- SAVE AND LOAD DATA ----------

function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);

        return saved ? JSON.parse(saved) : fallback;
    } catch {
        return fallback;
    }
}

let transactions = loadData("expenseTransactions", []);
let bills = loadData("expenseBills", []);

let budgets = loadData("expenseBudgets", {
    daily: 0,
    monthly: 0
});

function saveData() {
    localStorage.setItem(
        "expenseTransactions",
        JSON.stringify(transactions)
    );

    localStorage.setItem(
        "expenseBills",
        JSON.stringify(bills)
    );

    localStorage.setItem(
        "expenseBudgets",
        JSON.stringify(budgets)
    );
}


// ---------- INITIAL SETUP ----------

dateInput.value = getToday();
billDateInput.value = getToday();

document.getElementById("current-date").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

dailyBudgetInput.value = budgets.daily || "";
monthlyBudgetInput.value = budgets.monthly || "";


// ---------- ADD TRANSACTION ----------

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!description || amount <= 0 || !Number.isFinite(amount)) {
        alert("Enter a valid description and amount.");
        return;
    }

    if (!date) {
        alert("Please select a date.");
        return;
    }

    const transaction = {
        id: crypto.randomUUID(),
        description: description,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    transactions.push(transaction);

    saveData();
    updateDashboard();

    form.reset();

    dateInput.value = getToday();
});


// ---------- DELETE TRANSACTION ----------

function deleteTransaction(id) {
    transactions = transactions.filter(function(transaction) {
        return transaction.id !== id;
    });

    saveData();
    updateDashboard();
}


// ---------- DISPLAY TRANSACTIONS ----------

function renderTransactions() {
    transactionList.replaceChildren();

    const selectedDate = filterDateInput.value;

    let filteredTransactions = [...transactions];

    if (selectedDate) {
        filteredTransactions = filteredTransactions.filter(
            function(transaction) {
                return transaction.date === selectedDate;
            }
        );
    }

    filteredTransactions.sort(function(a, b) {
        return b.date.localeCompare(a.date);
    });

    if (filteredTransactions.length === 0) {
        const message = document.createElement("p");

        message.className = "muted";
        message.textContent = selectedDate
            ? "No transactions on this date."
            : "No transactions yet.";

        transactionList.appendChild(message);
        return;
    }

    filteredTransactions.forEach(function(transaction) {
        const item = document.createElement("div");
        item.className = "transaction-item";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = transaction.description;

        const info = document.createElement("p");

        info.textContent =
            `${transaction.category || "Other"} • ${formatDate(transaction.date)}`;

        details.append(title, info);

        const right = document.createElement("div");
        right.className = "transaction-right";

        const amount = document.createElement("strong");

        const sign = transaction.type === "income" ? "+" : "-";

        amount.textContent = sign + formatMoney(transaction.amount);
        amount.className = transaction.type;

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function() {
            deleteTransaction(transaction.id);
        });

        right.append(amount, deleteButton);
        item.append(details, right);

        transactionList.appendChild(item);
    });
}

filterDateInput.addEventListener("change", renderTransactions);


// ---------- CALCULATE BUDGET WARNINGS ----------

function updateBudgetWarning(todayExpenses, monthExpenses) {
    budgetWarning.className = "notice";

    const warnings = [];

    if (budgets.daily > 0 && todayExpenses > budgets.daily) {
        warnings.push(
            `Daily budget exceeded by ${formatMoney(todayExpenses - budgets.daily)}.`
        );
    }

    if (budgets.monthly > 0 && monthExpenses > budgets.monthly) {
        warnings.push(
            `Monthly budget exceeded by ${formatMoney(monthExpenses - budgets.monthly)}.`
        );
    }

    if (warnings.length > 0) {
        budgetWarning.textContent = warnings.join(" ");
        budgetWarning.classList.add("danger");
        return;
    }

    if (
        budgets.daily > 0 &&
        todayExpenses >= budgets.daily * 0.8
    ) {
        budgetWarning.textContent =
            "Warning: You have used at least 80% of your daily budget.";

        budgetWarning.classList.add("warning");
        return;
    }

    if (
        budgets.monthly > 0 &&
        monthExpenses >= budgets.monthly * 0.8
    ) {
        budgetWarning.textContent =
            "Warning: You have used at least 80% of your monthly budget.";

        budgetWarning.classList.add("warning");
        return;
    }

    if (budgets.daily > 0 || budgets.monthly > 0) {
        budgetWarning.textContent = "You are within your budgets.";
    } else {
        budgetWarning.textContent =
            "Set your budgets to start tracking your spending.";
    }
}


// ---------- DAYS OF SURVIVAL ----------


function updateSurvival(balance) {
    const averageDailySpending = Number(averageDailyInput.value);

    if (!averageDailySpending || averageDailySpending <= 0) {
        survivalDaysDisplay.textContent = "--";

        survivalMessage.textContent =
            "Enter your average daily expenditure to calculate your estimate.";

        return;
    }

    if (balance <= 0) {
        survivalDaysDisplay.textContent = "0 days";

        survivalMessage.textContent =
            "Your available balance is zero or negative.";

        return;
    }

    const days = Math.floor(balance / averageDailySpending);

    survivalDaysDisplay.textContent = days + " days";

    survivalMessage.textContent =
        `With ${formatMoney(balance)} available and daily spending of ${formatMoney(averageDailySpending)}, your money could last approximately ${days} days.`;
}



// ---------- SAVING SUGGESTIONS ----------

function updateSavingSuggestions(monthExpenses) {
    savingSuggestions.replaceChildren();

    const suggestions = [];

    if (monthExpenses === 0) {
        suggestions.push(
            "Record your expenses to receive personalized saving suggestions."
        );
    } else {
        const categoryTotals = {};

        transactions.forEach(function(transaction) {
            if (
                transaction.type === "expense" &&
                getMonth(transaction.date) === getMonth(getToday())
            ) {
                const category = transaction.category || "Other";

                categoryTotals[category] =
                    (categoryTotals[category] || 0) + transaction.amount;
            }
        });

        const largestCategory = Object.entries(categoryTotals)
            .sort(function(a, b) {
                return b[1] - a[1];
            })[0];

        if (largestCategory) {
            suggestions.push(
                `Your highest spending category this month is ${largestCategory[0]} at ${formatMoney(largestCategory[1])}. Review these purchases for possible savings.`
            );
        }

        if (budgets.monthly > 0) {
            const remaining = budgets.monthly - monthExpenses;

            if (remaining > 0) {
                suggestions.push(
                    `You have ${formatMoney(remaining)} left in your monthly budget. Consider setting aside some of it as savings.`
                );
            } else {
                suggestions.push(
                    "Your monthly budget has been reached. Reduce optional spending before making additional purchases."
                );
            }
        }

        if (monthExpenses > 0) {
            const potentialSavings = monthExpenses * 0.1;

            suggestions.push(
                `Reducing optional spending by 10% could free up about ${formatMoney(potentialSavings)} this month.`
            );
        }
    }

    suggestions.forEach(function(text) {
        const item = document.createElement("div");

        item.className = "suggestion";
        item.textContent = text;

        savingSuggestions.appendChild(item);
    });
}


// ---------- UPDATE DASHBOARD ----------

function updateDashboard() {
    let income = 0;
    let expenses = 0;
    let todayExpenses = 0;
    let monthExpenses = 0;

    const today = getToday();
    const currentMonth = getMonth(today);

    transactions.forEach(function(transaction) {
        if (transaction.type === "income") {
            income += transaction.amount;
        } else {
            expenses += transaction.amount;

            if (transaction.date === today) {
                todayExpenses += transaction.amount;
            }

            if (getMonth(transaction.date) === currentMonth) {
                monthExpenses += transaction.amount;
            }
        }
    });

    const balance = income - expenses;

    balanceDisplay.textContent = formatMoney(balance);
    incomeDisplay.textContent = formatMoney(income);
    expensesDisplay.textContent = formatMoney(expenses);
    dailyExpenseDisplay.textContent = formatMoney(todayExpenses);

    updateBudgetWarning(todayExpenses, monthExpenses);
    updateSurvival(balance);
    updateSavingSuggestions(monthExpenses);

    renderTransactions();
    renderBills();
}


// ---------- SAVE BUDGETS ----------

saveBudgetButton.addEventListener("click", function() {
    const daily = Number(dailyBudgetInput.value);
    const monthly = Number(monthlyBudgetInput.value);

    if (
        daily < 0 ||
        monthly < 0 ||
        !Number.isFinite(daily) ||
        !Number.isFinite(monthly)
    ) {
        alert("Enter valid budget amounts.");
        return;
    }

    budgets = {
        daily: daily,
        monthly: monthly
    };

    saveData();
    updateDashboard();
});


// ---------- ADD MONTHLY BILL ----------

billForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = billNameInput.value.trim();
    const amount = Number(billAmountInput.value);
    const dueDate = billDateInput.value;

    if (!name || amount <= 0 || !Number.isFinite(amount)) {
        alert("Enter a valid bill name and amount.");
        return;
    }

    if (!dueDate) {
        alert("Select a due date.");
        return;
    }

    bills.push({
        id: crypto.randomUUID(),
        name: name,
        amount: amount,
        dueDate: dueDate,
        paid: false
    });

    saveData();
    updateDashboard();

    billForm.reset();
    billDateInput.value = getToday();
});


// ---------- BILL REMINDERS ----------

function renderBills() {
    billList.replaceChildren();

    if (bills.length === 0) {
        const message = document.createElement("p");

        message.className = "muted";
        message.textContent = "No bills added yet.";

        billList.appendChild(message);
        return;
    }

    const today = getToday();

    bills.sort(function(a, b) {
        return a.dueDate.localeCompare(b.dueDate);
    });

    bills.forEach(function(bill) {
        const item = document.createElement("div");
        item.className = "bill-item";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = bill.name;

        const info = document.createElement("p");

        info.textContent =
            `${formatMoney(bill.amount)} • Due ${formatDate(bill.dueDate)}`;

        const status = document.createElement("span");
        status.className = "bill-status";

        if (bill.paid) {
            status.textContent = "Paid";
        } else {
            const daysUntilDue = getDaysBetween(today, bill.dueDate);

            if (daysUntilDue < 0) {
                status.textContent = "Overdue";
                status.classList.add("overdue");
            } else if (daysUntilDue <= 7) {
                status.textContent =
                    daysUntilDue === 0
                        ? "Due today"
                        : `Due in ${daysUntilDue} day(s)`;

                status.classList.add("upcoming");
            } else {
                status.textContent = "Upcoming";
            }
        }

        details.append(title, info, status);

        const actions = document.createElement("div");
        actions.className = "transaction-right";

        if (!bill.paid) {
            const paidButton = document.createElement("button");

            paidButton.textContent = "Mark Paid";

            paidButton.addEventListener("click", function() {
                bill.paid = true;

                saveData();
                updateDashboard();
            });

            actions.appendChild(paidButton);
        }

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function() {
            bills = bills.filter(function(item) {
                return item.id !== bill.id;
            });

            saveData();
            updateDashboard();
        });

        actions.appendChild(deleteButton);

        item.append(details, actions);
        billList.appendChild(item);
    });
}

averageDailyInput.addEventListener("input", function() {
    updateDashboard();
});
// ---------- START WEBSITE ----------

updateDashboard();
