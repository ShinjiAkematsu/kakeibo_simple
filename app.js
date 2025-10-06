(() => {
  const STORAGE_KEY = "simple-ledger-entries";

  /**
   * Entry shape
   * { id: string, date: string(YYYY-MM-DD), type: 'income'|'expense', amount: number, category: string, memo: string }
   */
  let entries = [];

  const monthInput = document.getElementById("month");
  const form = document.getElementById("add-form");
  const dateInput = document.getElementById("date");
  const typeInput = document.getElementById("type");
  const amountInput = document.getElementById("amount");
  const categoryInput = document.getElementById("category");
  const memoInput = document.getElementById("memo");
  const tbody = document.getElementById("entries-body");

  const totalIncomeEl = document.getElementById("total-income");
  const totalExpenseEl = document.getElementById("total-expense");
  const balanceEl = document.getElementById("balance");

  function yyyymm(date) {
    return date.slice(0, 7);
  }

  function getCurrentMonth() {
    const now = new Date();
    const m = (now.getMonth() + 1).toString().padStart(2, "0");
    return `${now.getFullYear()}-${m}`;
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }

  function addEntry(entry) {
    entries.push(entry);
    save();
  }

  function deleteEntry(id) {
    entries = entries.filter(e => e.id !== id);
    save();
  }

  function filteredEntries(month) {
    return entries
      .filter(e => yyyymm(e.date) === month)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  function computeTotals(list) {
    let income = 0;
    let expense = 0;
    for (const e of list) {
      if (e.type === "income") income += e.amount;
      else expense += e.amount;
    }
    return { income, expense, balance: income - expense };
  }

  function renderTable(list) {
    tbody.innerHTML = "";
    for (const e of list) {
      const tr = document.createElement("tr");
      const typeClass = e.type === "income" ? "income" : "expense";
      tr.innerHTML = `
        <td>${e.date}</td>
        <td>${escapeHtml(e.category)}</td>
        <td>${escapeHtml(e.memo || "")}</td>
        <td class="${typeClass}">${e.type === "income" ? "収入" : "支出"}</td>
        <td class="num ${typeClass}">${formatCurrency(e.amount)}</td>
        <td><button class="btn" data-action="delete" data-id="${e.id}">削除</button></td>
      `;
      tbody.appendChild(tr);
    }
  }

  function renderSummary(totals) {
    totalIncomeEl.textContent = formatCurrency(totals.income);
    totalExpenseEl.textContent = formatCurrency(totals.expense);
    balanceEl.textContent = formatCurrency(totals.balance);
  }

  function rerender() {
    const m = monthInput.value || getCurrentMonth();
    const list = filteredEntries(m);
    renderTable(list);
    renderSummary(computeTotals(list));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function uuid() {
    if (crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function initDefaults() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    monthInput.value = `${yyyy}-${mm}`;
    dateInput.value = `${yyyy}-${mm}-${dd}`;
  }

  function onSubmit(e) {
    e.preventDefault();
    const date = dateInput.value;
    const type = typeInput.value;
    const amount = Number(amountInput.value);
    const category = categoryInput.value.trim();
    const memo = memoInput.value.trim();

    if (!date || !type || !Number.isFinite(amount) || amount < 0 || !category) {
      alert("入力内容を確認してください。");
      return;
    }

    const entry = { id: uuid(), date, type, amount: Math.round(amount), category, memo };
    addEntry(entry);
    form.reset();
    dateInput.value = date; // keep selected date
    rerender();
  }

  function onClickTable(e) {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    const action = target.getAttribute("data-action");
    if (action === "delete") {
      const id = target.getAttribute("data-id");
      if (!id) return;
      if (confirm("この明細を削除しますか？")) {
        deleteEntry(id);
        rerender();
      }
    }
  }

  // Initialize
  entries = load();
  initDefaults();
  form.addEventListener("submit", onSubmit);
  monthInput.addEventListener("change", rerender);
  tbody.addEventListener("click", onClickTable);
  rerender();
})();


