const STORAGE_KEY = 'blue-ledger-transactions-v2';
const IMPORT_KEY = 'blue-ledger-import-meta-v2';
const ACCOUNTS_KEY = 'blue-ledger-accounts-v1';
const CATEGORIES_KEY = 'blue-ledger-categories-v1';
const BUDGET_KEY = 'blue-ledger-monthly-budget-v1';
const SELECTED_MONTH_KEY = 'tsukimi-selected-month-v1';
const defaultAccounts = [
  { id: 'alipay', name: '支付宝', openingBalance: 0, type: '支付账户' },
  { id: 'wechat', name: '微信', openingBalance: 0, type: '支付账户' },
  { id: 'bank', name: '银行卡', openingBalance: 0, type: '银行卡' },
  { id: 'cash', name: '现金', openingBalance: 0, type: '现金' }
];
const defaultTransactions = [];
const defaultCategories = [
  { id: 'expense-food', name: '餐饮', type: 'expense', subcategories: [], rules: [] },
  { id: 'expense-transport', name: '交通', type: 'expense', subcategories: [], rules: [] },
  { id: 'expense-home', name: '居住', type: 'expense', subcategories: [], rules: [] },
  { id: 'expense-shopping', name: '购物', type: 'expense', subcategories: [], rules: [] },
  { id: 'expense-entertainment', name: '娱乐', type: 'expense', subcategories: [], rules: [] },
  { id: 'income-salary', name: '工资', type: 'income', subcategories: [], rules: [] },
  { id: 'income-other', name: '其他收入', type: 'income', subcategories: [], rules: [] },
  { id: 'expense-other', name: '其他支出', type: 'expense', subcategories: [], rules: [] }
];
let transactions = loadTransactions();
let accounts = loadAccounts();
let categories = loadCategories();
let monthlyBudget = loadBudget();
let selectedMonth = loadSelectedMonth();
let pendingEntry = null;
let pendingImportRows = null;
const ledgerFilter = { search: '', type: 'all', month: 'current' };

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [...defaultTransactions];
  } catch { return [...defaultTransactions]; }
}
function saveTransactions() { localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }
function loadAccounts() {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY));
    if (!Array.isArray(saved) || !saved.length) return defaultAccounts.map((item) => ({ ...item }));
    return saved.filter((item) => item && item.name).map((item) => ({ id: item.id || `account-${Date.now()}-${Math.random()}`, name: String(item.name), openingBalance: Number(item.openingBalance) || 0, type: item.type || '其他' }));
  } catch { return defaultAccounts.map((item) => ({ ...item })); }
}
function saveAccounts() { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); }
function loadCategories() {
  try {
    const saved = JSON.parse(localStorage.getItem(CATEGORIES_KEY));
    if (!Array.isArray(saved) || !saved.length) return defaultCategories.map((item) => ({ ...item }));
    return saved.filter((item) => item && item.name).map((item) => ({ id: item.id || `category-${Date.now()}-${Math.random()}`, name: String(item.name), type: ['income', 'expense', 'both'].includes(item.type) ? item.type : 'expense', subcategories: Array.isArray(item.subcategories) ? item.subcategories : [], rules: Array.isArray(item.rules) ? item.rules.filter((rule) => rule && rule.keyword).map((rule) => ({ keyword: String(rule.keyword), subcategory: String(rule.subcategory || '') })) : [] }));
  } catch { return defaultCategories.map((item) => ({ ...item })); }
}
function saveCategories() { localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories)); }
function loadBudget() { const value = Number(localStorage.getItem(BUDGET_KEY)); return Number.isFinite(value) && value > 0 ? value : 0; }
function saveBudget() { localStorage.setItem(BUDGET_KEY, String(monthlyBudget)); }
function loadSelectedMonth() { const saved = localStorage.getItem(SELECTED_MONTH_KEY); return /^\d{4}-\d{2}$/.test(saved || '') ? saved : monthKey(new Date()); }
function ensureAccount(name) {
  const normalized = String(name || '').trim() || '未分类账户';
  const exists = accounts.find((item) => item.name === normalized);
  if (exists) return exists;
  const account = { id: `account-${Date.now()}-${Math.random()}`, name: normalized, openingBalance: 0, type: '其他' };
  accounts.push(account);
  saveAccounts();
  return account;
}

const icon = (name) => {
  const paths = {
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 9h18"/><path d="M16 14h2"/>', home: '<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/>', plus: '<path d="M12 5v14M5 12h14"/>', chart: '<path d="M4 19V5M4 19h17"/><rect x="8" y="11" width="2.8" height="5" rx="1"/><rect x="13" y="8" width="2.8" height="8" rx="1"/><rect x="18" y="6" width="2.8" height="10" rx="1"/>', settings: '<path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z"/><path d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3.1 1.3v.2a1.8 1.8 0 0 1-3.6 0v-.2a1.8 1.8 0 0 0-3.1-1.3l-.1.1a1.8 1.8 0 0 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-1.3-3.1h-.2a1.8 1.8 0 0 1 0-3.6h.2a1.8 1.8 0 0 0 1.3-3.1l-.1-.1a1.8 1.8 0 0 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3.1-1.3v-.2a1.8 1.8 0 0 1 3.6 0v.2a1.8 1.8 0 0 0 3.1 1.3l.1-.1a1.8 1.8 0 0 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 1.3 3.1h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-1.3 3.1Z"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/>', arrowUp: '<path d="m6 11 6-6 6 6M12 5v14"/>', arrowDown: '<path d="m6 13 6 6 6-6M12 19V5"/>', check: '<path d="m5 12 4 4L19 6"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 14v5h14v-5"/>', transfer: '<path d="M7 7h13l-3-3M17 17H4l3 3"/><path d="M20 7v4M4 17v-4"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
};

function findCategoryRule(text, type = '') {
  const candidates = [];
  categories.forEach((category) => {
    if (type && category.type !== 'both' && category.type !== type) return;
    if (text.includes(category.name)) candidates.push({ category, subcategory: '', keyword: category.name });
    (category.rules || []).forEach((rule) => { if (rule.keyword && text.includes(rule.keyword)) candidates.push({ category, subcategory: rule.subcategory || '', keyword: rule.keyword }); });
  });
  return candidates.sort((a, b) => b.keyword.length - a.keyword.length)[0] || null;
}

function removeNaturalDateTokens(text) {
  return String(text || '').replace(/20\d{2}[年./-]\d{1,2}[月./-]\d{1,2}日?/g, '').replace(/\d{1,2}月\d{1,2}日/g, '').replace(/今天|昨天|前天/g, '');
}
function parseNaturalEntryDate(text) {
  const now = new Date();
  let year = now.getFullYear(); let month = now.getMonth(); let day = now.getDate();
  if (text.includes('前天')) day -= 2;
  else if (text.includes('昨天')) day -= 1;
  const fullMatch = text.match(/(20\d{2})[年./-](\d{1,2})[月./-](\d{1,2})日?/);
  const monthDayMatch = text.match(/(\d{1,2})月(\d{1,2})日/);
  if (fullMatch) { year = Number(fullMatch[1]); month = Number(fullMatch[2]) - 1; day = Number(fullMatch[3]); }
  else if (monthDayMatch) { month = Number(monthDayMatch[1]) - 1; day = Number(monthDayMatch[2]); }
  else if (!text.includes('前天') && !text.includes('昨天') && !text.includes('今天')) return null;
  const result = new Date(year, month, day, now.getHours(), now.getMinutes(), now.getSeconds(), 0);
  if (result.getFullYear() !== year || result.getMonth() !== month || result.getDate() !== day) return null;
  return result;
}
function findEntryAmount(text) {
  const dateFreeText = removeNaturalDateTokens(text);
  const explicit = dateFreeText.match(/(?:[¥￥]\s*)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)\s*(?:元|块)/);
  if (explicit) return { value: Number(explicit[1].replaceAll(',', '')), text: explicit[0] };
  const currency = dateFreeText.match(/(?:[¥￥]\s*)([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/);
  if (currency) return { value: Number(currency[1].replaceAll(',', '')), text: currency[0] };
  const bare = dateFreeText.match(/(?:^|[^\d])([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)(?=\s*$)/);
  return bare ? { value: Number(bare[1].replaceAll(',', '')), text: bare[1] } : null;
}

function parseEntry(raw) {
  const text = raw.trim();
  const account = [...new Set([...accounts.map((item) => item.name), '支付宝', '微信', '银行卡', '现金', '花呗', '信用卡'])].filter(Boolean).sort((a, b) => b.length - a.length).find((item) => text.includes(item)) || '支付宝';
  const entryDate = parseNaturalEntryDate(text);
  const amountInfo = findEntryAmount(text);
  const amount = amountInfo?.value ?? null;
  const incomeWords = ['工资', '奖金', '报销', '退款', '收入', '到账', '收款', '转入', '朋友转账'];
  const expenseWords = ['午饭', '晚饭', '早餐', '奶茶', '咖啡', '买菜', '打车', '地铁', '公交', '加油', '房租', '水电', '电影', '游戏', '会员', '购物', '支出', '消费', '还款'];
  const isIncome = incomeWords.some((word) => text.includes(word));
  const isExpense = expenseWords.some((word) => text.includes(word));
  const untypedMatch = findCategoryRule(text);
  const type = isIncome ? 'income' : isExpense ? 'expense' : untypedMatch && untypedMatch.category.type !== 'both' ? untypedMatch.category.type : 'unknown';
  const categoryMap = [['餐饮', ['午饭', '晚饭', '早餐', '奶茶', '咖啡', '买菜']], ['交通', ['打车', '地铁', '公交', '加油']], ['居住', ['房租', '水电']], ['娱乐', ['电影', '游戏', '会员']], ['购物', ['购物']], ['工资', ['工资', '奖金']], ['报销', ['报销', '退款']]];
  const matchedCategory = type === 'unknown' ? untypedMatch : findCategoryRule(text, type);
  const fallbackCategory = categoryMap.find(([, words]) => words.some((word) => text.includes(word)))?.[0] || (type === 'income' ? '其他收入' : '其他支出');
  const category = matchedCategory?.category.name || fallbackCategory;
  const subcategory = matchedCategory?.subcategory || '';
  const removeTokens = [...new Set([account, '支付宝', '微信', '银行卡', '现金', '花呗', '信用卡', '收入', '支出', '消费', '转入', '收款', '到账', '朋友转账', '工资', '奖金', '报销', '退款', '元', '块', '¥', '￥'])];
  let note = removeNaturalDateTokens(text);
  if (amountInfo) note = note.replace(amountInfo.text, '');
  removeTokens.forEach((token) => { note = note.replaceAll(token, ''); });
  note = note.replace(/[\s,，。.!！?？]/g, '').trim() || category;
  return { account, amount, type, category, subcategory, note, raw: text, entryDate: entryDate ? entryDate.toISOString() : '', entryDateLabel: entryDate ? formatDeviceDate(entryDate) : formatDeviceDate() };
}
function typeLabel(type) { return type === 'income' ? '收入' : type === 'expense' ? '支出' : type === 'transfer' ? '转账' : type === 'adjustment' ? '余额调整' : '待确认'; }
function formatMoney(value) { return Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function getBalances() { const balances = Object.fromEntries(accounts.map((item) => [item.name, Number(item.openingBalance) || 0])); transactions.forEach((item) => { if (item.type === 'transfer') { if (balances[item.fromAccount] === undefined) balances[item.fromAccount] = 0; if (balances[item.toAccount] === undefined) balances[item.toAccount] = 0; balances[item.fromAccount] -= Number(item.amount) || 0; balances[item.toAccount] += Number(item.amount) || 0; return; } if (item.type === 'adjustment') { if (balances[item.account] === undefined) balances[item.account] = 0; balances[item.account] += item.direction === 'in' ? Number(item.amount) || 0 : -(Number(item.amount) || 0); return; } if (balances[item.account] === undefined) balances[item.account] = 0; balances[item.account] += item.type === 'income' ? item.amount : -item.amount; }); return balances; }
function currentPeriod() { const [year, month] = selectedMonth.split('-').map(Number); return { year, month, label: formatDeviceDate() }; }
function transactionDate(item) { if (item.createdAt) { const date = new Date(item.createdAt); if (!Number.isNaN(date.getTime())) return date; } return null; }
function isCurrentMonth(item) { const date = transactionDate(item); if (!date) return selectedMonth === monthKey(new Date()); return monthKey(date) === selectedMonth; }
function monthKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; }
function formatMonthKey(key) { const [year, month] = key.split('-'); return `${year}年${Number(month)}月`; }
function formatDeviceDate(date = new Date()) { return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`; }
function currentMonthTransactions() { return transactions.filter(isCurrentMonth); }
function updateSelectedMonth(value) { if (!/^\d{4}-\d{2}$/.test(value || '')) return; selectedMonth = value; localStorage.setItem(SELECTED_MONTH_KEY, selectedMonth); ledgerFilter.month = selectedMonth; renderAll(); }
function shiftSelectedMonth(delta) { const target = new Date(`${selectedMonth}-01T00:00:00`); if (Number.isNaN(target.getTime())) return; target.setMonth(target.getMonth() + Number(delta || 0)); updateSelectedMonth(monthKey(target)); }
function showAllMonths() { ledgerFilter.month = 'all'; const select = document.querySelector('#ledger-month-filter'); if (select) select.value = 'all'; renderActivity(); updateMonthFilterStatus(); }
let monthDialogYear = Number(selectedMonth.slice(0, 4));
function renderMonthDialog() { const yearNode = document.querySelector('#month-dialog-year'); const grid = document.querySelector('#month-grid'); if (!yearNode || !grid) return; yearNode.textContent = `${monthDialogYear}年`; grid.innerHTML = Array.from({ length: 12 }, (_, index) => { const month = index + 1; const key = `${monthDialogYear}-${String(month).padStart(2, '0')}`; return `<button type="button" class="month-option${key === selectedMonth ? ' active' : ''}" data-month-value="${key}">${month}月</button>`; }).join(''); }
function openMonthDialog() { monthDialogYear = Number(selectedMonth.slice(0, 4)); renderMonthDialog(); const dialog = document.querySelector('#month-dialog'); dialog.classList.add('is-open'); try { if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal(); else dialog.setAttribute('open', ''); } catch { dialog.setAttribute('open', ''); } }
function closeMonthDialog() { const dialog = document.querySelector('#month-dialog'); try { if (typeof dialog.close === 'function' && dialog.open) dialog.close(); } catch {} dialog.removeAttribute('open'); dialog.classList.remove('is-open'); }
function selectMonthFromDialog(value) { updateSelectedMonth(value); closeMonthDialog(); }
function toDateTimeInput(date) {
  const target = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(target.getTime())) return '';
  const pad = (value) => String(value).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:${pad(target.getMinutes())}`;
}
function parseDateInput(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
function parseImportedDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string') {
    const match = value.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  if (typeof value === 'number' && window.XLSX?.SSF?.parse_date_code) {
    const parts = window.XLSX.SSF.parse_date_code(value);
    if (parts) return new Date(parts.y, parts.m - 1, parts.d, parts.H || 0, parts.M || 0, Math.floor(parts.S || 0));
  }
  return parseDateInput(value);
}
function parseImportedDateTime(dateValue, timeValue) {
  const base = parseImportedDate(dateValue);
  if (!base) return null;
  let hours = 0; let minutes = 0; let seconds = 0;
  if (timeValue instanceof Date) { hours = timeValue.getHours(); minutes = timeValue.getMinutes(); seconds = timeValue.getSeconds(); }
  else if (typeof timeValue === 'number' && timeValue >= 0 && timeValue < 1) { const total = Math.round(timeValue * 86400); hours = Math.floor(total / 3600); minutes = Math.floor((total % 3600) / 60); seconds = total % 60; }
  else { const match = String(timeValue || '').match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/); if (match) { hours = Number(match[1]); minutes = Number(match[2]); seconds = Number(match[3] || 0); } }
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes, seconds);
}
function expandWorksheetRange(sheet) {
  if (!sheet || !window.XLSX?.utils) return { declared: sheet?.['!ref'] || '', actual: sheet?.['!ref'] || '' };
  const declared = sheet['!ref'] || '';
  const refs = Object.keys(sheet).filter((key) => /^[A-Z]{1,3}\d+$/.test(key));
  if (!refs.length) return { declared, actual: declared };
  const cells = refs.map((ref) => window.XLSX.utils.decode_cell(ref));
  const range = cells.reduce((acc, cell) => ({ s: { r: Math.min(acc.s.r, cell.r), c: Math.min(acc.s.c, cell.c) }, e: { r: Math.max(acc.e.r, cell.r), c: Math.max(acc.e.c, cell.c) } }), { s: { r: Infinity, c: Infinity }, e: { r: -1, c: -1 } });
  const actual = window.XLSX.utils.encode_range(range);
  if (!declared || declared === 'A1' || actual !== declared) sheet['!ref'] = actual;
  return { declared, actual: sheet['!ref'] || actual };
}
function cleanRemarkKeyword(note, account, amount) {
  let text = String(note || '');
  [...new Set([...accounts.map((item) => item.name), account])].sort((a, b) => b.length - a.length).forEach((name) => { if (name) text = text.replaceAll(name, ''); });
  text = text.replace(/[+-]?\d+(?:,\d{3})*(?:\.\d+)?/g, '');
  ['人民币', '元', '块', '收入', '支出', '消费', '支付', '转入', '转出', '收款', '到账', '付款', '余额调整'].forEach((word) => { text = text.replaceAll(word, ''); });
  text = text.replace(/[\s，。,.!！?？:：;；_\-]+/g, '').trim();
  return text.length >= 2 ? text : '';
}
function deleteTransaction(id) {
  const item = transactions.find((entry) => String(entry.id) === String(id));
  if (!item || !window.confirm(`确定删除“${item.note}”这笔账吗？`)) return;
  transactions = transactions.filter((entry) => String(entry.id) !== String(id));
  saveTransactions();
  renderAll();
}

function renderAccounts() {
  const balances = getBalances();
  const total = Object.values(balances).reduce((sum, value) => sum + value, 0);
  document.querySelectorAll('[data-account-total]').forEach((node) => { node.textContent = `¥${formatMoney(total)}`; });
  document.querySelectorAll('[data-accounts]').forEach((container) => {
    const full = container.dataset.accountList === 'full';
    container.innerHTML = accounts.map((account) => `<div class="account-row" data-account-id="${account.id}"><div class="account-icon">${account.name.slice(0, 1)}</div><div class="account-meta"><strong>${account.name}</strong><small>${account.type}</small></div><div class="account-amount">¥${formatMoney(balances[account.name] || 0)}</div>${full ? `<div class="account-actions"><button class="account-detail" data-account-detail-id="${account.id}">明细</button><button class="account-edit" data-account-action="edit" data-account-id="${account.id}">编辑</button></div>` : ''}</div>`).join('');
  });
  document.querySelectorAll('[data-account-action="edit"]').forEach((button) => button.addEventListener('click', () => openAccountEditor(button.dataset.accountId)));
  document.querySelectorAll('[data-account-detail-id]').forEach((button) => button.addEventListener('click', () => openAccountDetail(button.dataset.accountDetailId)));
}
function getAccountBreakdown(accountName) {
  const account = accounts.find((item) => item.name === accountName);
  const result = { opening: Number(account?.openingBalance) || 0, income: 0, expense: 0, transferIn: 0, transferOut: 0, adjustmentIn: 0, adjustmentOut: 0 };
  transactions.forEach((item) => {
    const amount = Number(item.amount) || 0;
    if (item.type === 'transfer') { if (item.toAccount === accountName) result.transferIn += amount; if (item.fromAccount === accountName) result.transferOut += amount; return; }
    if (item.type === 'adjustment') { if (item.account !== accountName) return; if (item.direction === 'in') result.adjustmentIn += amount; else result.adjustmentOut += amount; return; }
    if (item.account !== accountName) return;
    if (item.type === 'income') result.income += amount;
    if (item.type === 'expense') result.expense += amount;
  });
  result.balance = result.opening + result.income - result.expense + result.transferIn - result.transferOut + result.adjustmentIn - result.adjustmentOut;
  return result;
}
function openAccountDetail(accountId) {
  const account = accounts.find((item) => String(item.id) === String(accountId)); if (!account) return;
  const detail = getAccountBreakdown(account.name); const dialog = document.querySelector('#account-detail-dialog');
  document.querySelector('#account-detail-title').textContent = `${account.name} · 余额明细`;
  document.querySelector('[data-account-detail-balance]').textContent = `¥${formatMoney(detail.balance)}`;
  document.querySelector('[data-account-detail-opening]').textContent = `¥${formatMoney(detail.opening)}`;
  document.querySelector('[data-account-detail-income]').textContent = `+ ¥${formatMoney(detail.income)}`;
  document.querySelector('[data-account-detail-expense]').textContent = `- ¥${formatMoney(detail.expense)}`;
  document.querySelector('[data-account-detail-transfer-in]').textContent = `+ ¥${formatMoney(detail.transferIn)}`;
  document.querySelector('[data-account-detail-transfer-out]').textContent = `- ¥${formatMoney(detail.transferOut)}`;
  document.querySelector('[data-account-detail-adjustment-in]').textContent = `+ ¥${formatMoney(detail.adjustmentIn)}`;
  document.querySelector('[data-account-detail-adjustment-out]').textContent = `- ¥${formatMoney(detail.adjustmentOut)}`;
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
}
function closeAccountDetail() { const dialog = document.querySelector('#account-detail-dialog'); if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
function renderSummary() {
  const monthTransactions = currentMonthTransactions();
  const included = monthTransactions.filter((item) => item.includeInTotals !== false);
  const income = included.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0);
  const expense = included.filter((item) => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0);
  const balances = getBalances();
  const total = Object.values(balances).reduce((sum, value) => sum + value, 0);
  const period = currentPeriod();
  document.querySelector('[data-period]').textContent = period.label;
  document.querySelectorAll('[data-current-month]').forEach((node) => { node.textContent = `${period.month} 月`; });
  document.querySelector('[data-total]').textContent = `¥${formatMoney(expense)}`;
  const monthPicker = document.querySelector('#month-picker'); if (monthPicker) monthPicker.value = selectedMonth;
  document.querySelector('[data-income]').textContent = `+ ¥${formatMoney(income)}`;
  document.querySelector('[data-month-balance]').textContent = `${income - expense < 0 ? '- ' : '+ '}¥${formatMoney(Math.abs(income - expense))}`;
  const recordCount = document.querySelector('[data-record-count]');
  if (recordCount) recordCount.textContent = `${monthTransactions.length} 笔`;
  renderMonthFilter();
  renderAccounts();
  renderTrend();
  renderStats(income, expense);
}
function renderTrend() {
  const weeks = [0, 0, 0, 0, 0];
  currentMonthTransactions().filter((item) => item.type === 'expense' && item.includeInTotals !== false).forEach((item, index) => { const date = transactionDate(item); const week = date ? Math.min(4, Math.floor((date.getDate() - 1) / 7)) : index % 5; weeks[week] += Number(item.amount); });
  const max = Math.max(...weeks, 1);
  const labels = ['1 周', '2 周', '3 周', '4 周', '本周'];
  const node = document.querySelector('[data-trend]');
  if (node) node.innerHTML = weeks.map((value, index) => `<div class="bar-col"><div class="bar ${value === 0 ? 'soft' : ''}" style="height:${Math.max(12, value / max * 86)}%"></div><span class="bar-label">${labels[index]}</span></div>`).join('');
}
function renderStats(income, expense) {
  const incomeNode = document.querySelector('[data-stat-income]'); const expenseNode = document.querySelector('[data-stat-expense]');
  if (incomeNode) incomeNode.textContent = `¥${formatMoney(income)}`; if (expenseNode) expenseNode.textContent = `¥${formatMoney(expense)}`;
  const budgetInput = document.querySelector('#budget-amount'); const progress = document.querySelector('[data-budget-progress]'); const caption = document.querySelector('[data-budget-caption]');
  if (budgetInput && document.activeElement !== budgetInput) budgetInput.value = monthlyBudget || '';
  const budgetExpense = currentMonthTransactions().filter((item) => item.type === 'expense' && item.includeInBudget !== false).reduce((sum, item) => sum + Number(item.amount), 0);
  if (progress && caption) { const ratio = monthlyBudget > 0 ? budgetExpense / monthlyBudget : 0; progress.style.width = `${Math.min(100, ratio * 100)}%`; progress.classList.toggle('over-budget', ratio >= 1); caption.textContent = monthlyBudget > 0 ? `${Math.round(ratio * 100)}% · 剩余 ¥${formatMoney(Math.max(0, monthlyBudget - budgetExpense))}` : '设置预算，查看本月使用进度'; }
  const grouped = {}; currentMonthTransactions().filter((item) => item.type === 'expense' && item.includeInTotals !== false).forEach((item) => { grouped[item.category] = (grouped[item.category] || 0) + Number(item.amount); });
  const rows = Object.entries(grouped).sort((a, b) => b[1] - a[1]); const max = rows[0]?.[1] || 1; const list = document.querySelector('[data-category-list]');
  if (list) list.innerHTML = rows.length ? rows.map(([name, value]) => `<div class="category-row"><strong>${name}</strong><div class="category-bar"><i style="width:${value / max * 100}%"></i></div><span class="category-amount">¥${formatMoney(value)}</span></div>`).join('') : '<div class="empty" style="display:block">暂无支出分类</div>';
}
function renderActivity() {
  const list = document.querySelector('.activity-list');
  const query = ledgerFilter.search.trim().toLowerCase();
  const visible = transactions.map((item, index) => ({ item, index })).filter(({ item }) => {
    const matchesQuery = !query || [item.note, item.account, item.category, item.subcategory, item.fromAccount, item.toAccount].some((value) => String(value || '').toLowerCase().includes(query));
    const matchesType = ledgerFilter.type === 'all' || item.type === ledgerFilter.type;
    const itemDate = transactionDate(item); const matchesMonth = ledgerFilter.month === 'all' || (itemDate ? monthKey(itemDate) === ledgerFilter.month : ledgerFilter.month === selectedMonth);
    return matchesQuery && matchesType && matchesMonth;
  }).sort((a, b) => {
    const aTime = transactionDate(a.item)?.getTime() ?? Number.NEGATIVE_INFINITY;
    const bTime = transactionDate(b.item)?.getTime() ?? Number.NEGATIVE_INFINITY;
    return bTime === aTime ? a.index - b.index : bTime - aTime;
  }).map(({ item }) => item);
  list.innerHTML = visible.map((item) => { const isTransfer = item.type === 'transfer'; const isAdjustment = item.type === 'adjustment'; const accountLabel = isTransfer ? `${item.fromAccount} → ${item.toAccount}` : item.account; const amountLabel = isTransfer ? `¥${formatMoney(item.amount)}` : `${item.type === 'income' || (isAdjustment && item.direction === 'in') ? '+' : '-'} ¥${formatMoney(item.amount)}`; const iconName = isTransfer || isAdjustment ? 'transfer' : item.type === 'income' ? 'arrowUp' : 'arrowDown'; const categoryLabel = isTransfer ? '账户转账' : isAdjustment ? '余额调整' : `${item.category || ''}${item.subcategory ? ` · ${item.subcategory}` : ''}`; return `<div class="activity"><div class="activity-icon ${item.type}">${icon(iconName)}</div><div class="activity-main"><strong>${item.note}</strong><small>${accountLabel} · ${categoryLabel} · ${item.date}</small></div><div class="activity-amount ${item.type}">${amountLabel}</div><div class="activity-actions"><button class="text-button edit-entry" data-id="${item.id}">编辑</button><button class="icon-btn delete-entry" data-id="${item.id}" aria-label="删除${item.note}">${icon('trash')}</button></div></div>`; }).join('');
  const empty = document.querySelector('.empty'); empty.style.display = visible.length ? 'none' : 'block'; if (!transactions.length) { empty.querySelector('strong').textContent = '还没有账目'; empty.querySelector('span').textContent = '先记一笔，或者到“账户”导入 XLSX。'; } else if (!visible.length) { empty.querySelector('strong').textContent = '没有匹配账目'; empty.querySelector('span').textContent = '试试修改关键词或筛选条件。'; }
  list.querySelectorAll('.delete-entry').forEach((button) => button.addEventListener('click', () => deleteTransaction(button.dataset.id)));
  list.querySelectorAll('.edit-entry').forEach((button) => button.addEventListener('click', () => openTransactionEditor(button.dataset.id)));
}
function renderMonthFilter() {
  const select = document.querySelector('#ledger-month-filter'); if (!select) return;
  const year = selectedMonth.slice(0, 4); const keys = Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, '0')}`).reverse();
  select.innerHTML = [`<option value="all">全部月份</option>`, ...keys.map((key) => `<option value="${key}">${key === selectedMonth ? '选中月份 · ' : ''}${formatMonthKey(key)}</option>`)].join('');
  if (ledgerFilter.month !== 'all') ledgerFilter.month = selectedMonth;
  select.value = ledgerFilter.month;
  updateMonthFilterStatus();
}
function updateMonthFilterStatus() { const status = document.querySelector('[data-month-filter-status]'); if (status) status.textContent = ledgerFilter.month === 'all' ? '正在查看全部月份' : `当前：${formatMonthKey(selectedMonth)}`; }
function renderCategories() {
  const list = document.querySelector('.category-manage-list'); if (!list) return;
  list.innerHTML = categories.map((item) => `<div class="category-manage-row"><div><strong>${item.name}</strong><small>${item.type === 'income' ? '收入' : item.type === 'both' ? '收入与支出' : '支出'} · ${item.subcategories?.length || 0} 个二级分类 · ${item.rules?.length || 0} 条识别规则</small></div><div><button class="text-button" data-category-action="edit" data-category-id="${item.id}">编辑</button><button class="text-button" data-category-action="delete" data-category-id="${item.id}">删除</button></div></div>`).join('');
  list.querySelectorAll('[data-category-action="edit"]').forEach((button) => button.addEventListener('click', () => openCategoryEditor(button.dataset.categoryId)));
  list.querySelectorAll('[data-category-action="delete"]').forEach((button) => button.addEventListener('click', () => deleteCategory(button.dataset.categoryId)));
}
function renderAll() { renderSummary(); renderActivity(); renderCategories(); }
function showParseResult(result) {
  pendingEntry = result; const box = document.querySelector('.parse-result'); box.classList.add('visible');
  box.querySelector('[data-result-account]').textContent = result.account; box.querySelector('[data-result-type]').textContent = typeLabel(result.type); box.querySelector('[data-result-category]').textContent = `${result.category}${result.subcategory ? ` · ${result.subcategory}` : ''}`; box.querySelector('[data-result-amount]').textContent = result.amount ? `¥${formatMoney(result.amount)}` : '未识别'; box.querySelector('[data-result-date]').textContent = result.entryDateLabel; box.querySelector('[data-result-note]').textContent = result.note;
  const button = box.querySelector('.confirm-btn'); button.disabled = !result.amount || result.type === 'unknown'; button.textContent = result.type === 'unknown' ? '请补充“收入”或“支出”' : '确认记账'; button.style.opacity = result.amount && result.type !== 'unknown' ? '1' : '.55';
}
function switchView(view) {
  document.querySelectorAll('.nav button').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  document.querySelectorAll('[data-view-panel]').forEach((panel) => panel.classList.toggle('active', panel.dataset.viewPanel === view));
  const titles = { overview: '今天，也把每一笔记清楚。', stats: '统计', accounts: '账户', settings: '设置' };
  document.querySelector('[data-page-title]').textContent = titles[view] || titles.overview;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function dateLabel(date = new Date()) {
  const now = new Date();
  const target = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(target.getTime())) return '刚刚';
  const time = target.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const sameDay = target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth() && target.getDate() === now.getDate();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const isYesterday = target.getFullYear() === yesterday.getFullYear() && target.getMonth() === yesterday.getMonth() && target.getDate() === yesterday.getDate();
  if (sameDay) return `今天 ${time}`;
  if (isYesterday) return `昨天 ${time}`;
  return `${target.getMonth() + 1} 月 ${target.getDate()} 日 ${time}`;
}
function toAmount(value) { if (typeof value === 'number') return Math.abs(value); const cleaned = String(value ?? '').replace(/[,，￥¥\s]/g, ''); const number = Number.parseFloat(cleaned); return Number.isFinite(number) ? Math.abs(number) : null; }
function findValue(row, keys) { const key = Object.keys(row).find((item) => keys.some((word) => String(item).includes(word))); return key ? row[key] : ''; }
function normalizeImportedRow(row, rowNumber, fileTag = 'xlsx') {
  const rawAmount = findValue(row, ['金额', '数额', '金额(元)']); const amount = toAmount(rawAmount); if (!amount) return null;
  const rawType = String(findValue(row, ['类型', '收支', '交易类型'])); const type = rawType.includes('收入') ? 'income' : rawType.includes('支出') ? 'expense' : '';
  if (!type) return null;
  const account = String(findValue(row, ['账户', '账户名称', '支付方式', '付款账户']) || '未分类账户').trim(); const category = String(findValue(row, ['一级分类', '分类', '类别']) || (type === 'income' ? '其他收入' : '其他支出')).trim(); const subcategory = String(findValue(row, ['二级分类']) || '').trim(); const note = String(findValue(row, ['备注', '说明', '商户', '名称', '项目']) || category).trim(); const parsedDate = parseImportedDateTime(findValue(row, ['日期']), findValue(row, ['时间']));
  return { id: `${fileTag}-income-${rowNumber}`, sourceId: `${fileTag}-income-${rowNumber}`, type, account, amount, category, subcategory, note, createdAt: parsedDate ? parsedDate.toISOString() : new Date().toISOString(), date: parsedDate ? dateLabel(parsedDate) : dateLabel(), includeInTotals: String(findValue(row, ['计入收支']) || '是') !== '否', includeInBudget: String(findValue(row, ['计入预算']) || '是') !== '否', ledgerName: String(findValue(row, ['所属账本']) || '') };
}
function normalizeInternalRow(row, rowNumber, fileTag = 'xlsx') {
  const amount = toAmount(findValue(row, ['金额', '数额'])); if (!amount) return null;
  const incoming = String(findValue(row, ['转入账户']) || '').trim(); const outgoing = String(findValue(row, ['转出账户']) || '').trim(); if (!incoming && !outgoing) return null;
  const parsedDate = parseImportedDateTime(findValue(row, ['日期']), findValue(row, ['时间'])); const common = { id: `${fileTag}-internal-${rowNumber}`, sourceId: `${fileTag}-internal-${rowNumber}`, amount, note: String(findValue(row, ['备注']) || '余额调整').trim(), createdAt: parsedDate ? parsedDate.toISOString() : new Date().toISOString(), date: parsedDate ? dateLabel(parsedDate) : dateLabel(), includeInTotals: false, includeInBudget: false, source: '咔皮记账' };
  if (incoming && outgoing) return { ...common, type: 'transfer', fromAccount: outgoing, toAccount: incoming };
  return { ...common, type: 'adjustment', account: incoming || outgoing, direction: incoming ? 'in' : 'out', category: '余额调整', subcategory: '' };
}
function buildImportedCategories(rows) {
  const grouped = new Map();
  rows.filter((item) => item.type === 'income' || item.type === 'expense').forEach((item) => {
    const key = `${item.category}|${item.type}`; if (!grouped.has(key)) grouped.set(key, { name: item.category, type: item.type, subcategories: new Set(), ruleTargets: new Map() });
    const group = grouped.get(key); if (item.subcategory) group.subcategories.add(item.subcategory);
    const keyword = cleanRemarkKeyword(item.note, item.account, item.amount);
    [[keyword, item.subcategory || ''], [item.subcategory, item.subcategory || '']].forEach(([word, sub]) => { if (!word) return; if (!group.ruleTargets.has(word)) group.ruleTargets.set(word, new Map()); const targets = group.ruleTargets.get(word); targets.set(sub, (targets.get(sub) || 0) + 1); });
  });
  const byName = new Map();
  [...grouped.values()].forEach((group) => {
    const id = `imported-${encodeURIComponent(group.name)}`; const record = { id, name: group.name, type: group.type, subcategories: [...group.subcategories], rules: [...group.ruleTargets.entries()].filter(([, targets]) => targets.size === 1).map(([keyword, targets]) => ({ keyword, subcategory: [...targets.keys()][0] })) };
    if (!byName.has(group.name)) byName.set(group.name, record);
    else { const existing = byName.get(group.name); existing.type = existing.type === group.type ? group.type : 'both'; existing.subcategories = [...new Set([...existing.subcategories, ...record.subcategories])]; existing.rules = [...existing.rules, ...record.rules]; }
  });
  return [...byName.values()];
}
function expandWorksheetRange(sheet) {
  if (!sheet || !window.XLSX?.utils) return { declared: '', actual: '' };
  const declared = sheet['!ref'] || ''; const refs = Object.keys(sheet).filter((key) => /^[A-Z]{1,3}\d+$/.test(key));
  if (!refs.length) return { declared, actual: declared };
  const cells = refs.map((ref) => window.XLSX.utils.decode_cell(ref)); const range = cells.reduce((acc, cell) => ({ s: { r: Math.min(acc.s.r, cell.r), c: Math.min(acc.s.c, cell.c) }, e: { r: Math.max(acc.e.r, cell.r), c: Math.max(acc.e.c, cell.c) } }), { s: { r: Infinity, c: Infinity }, e: { r: -1, c: -1 } }); const actual = window.XLSX.utils.encode_range(range);
  if (!declared || declared === 'A1' || declared !== actual) sheet['!ref'] = actual;
  return { declared, actual: sheet['!ref'] || actual };
}
async function sha256Hex(buffer) { if (!window.crypto?.subtle) return ''; const digest = await window.crypto.subtle.digest('SHA-256', buffer); return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join(''); }
function stageImport(rows, accountsToAdd, fileName, report) {
  const seen = new Set(transactions.map(transactionSignature)); const unique = []; let duplicates = 0;
  rows.forEach((item) => { const signature = transactionSignature(item); if (seen.has(signature)) duplicates += 1; else { unique.push(item); seen.add(signature); } });
  pendingImportRows = { rows: unique, accounts: accountsToAdd, categories: buildImportedCategories(rows), report: { ...report, duplicates, added: unique.length, fileName } };
  const status = document.querySelector('[data-import-status]'); if (status) status.hidden = false;
  const preview = document.querySelector('[data-import-preview]'); const text = document.querySelector('[data-import-preview-text]');
  text.textContent = `识别 ${report.incomeRows} 笔收支、${report.internalRows} 笔内部调整；跳过 ${report.skipped} 行；已有重复 ${duplicates} 笔；本次可追加 ${unique.length} 笔。`;
  preview.hidden = false;
  if (!unique.length) document.querySelector('#confirm-import').disabled = true; else document.querySelector('#confirm-import').disabled = false;
}
function commitPendingImport() {
  if (!pendingImportRows) return;
  const batch = pendingImportRows; const seen = new Set(transactions.map(transactionSignature));
  batch.accounts.forEach((account) => { if (!accounts.some((item) => item.name === account.name)) accounts.push({ ...account, id: account.id || `import-account-${Date.now()}-${Math.random()}` }); });
  batch.categories.forEach((incoming) => {
    const existing = categories.find((item) => item.name === incoming.name && (item.type === incoming.type || item.type === 'both' || incoming.type === 'both'));
    if (!existing) categories.push({ ...incoming });
    else { if (existing.type !== incoming.type) existing.type = 'both'; existing.subcategories = [...new Set([...(existing.subcategories || []), ...(incoming.subcategories || [])])]; const keys = new Set((existing.rules || []).map((rule) => `${rule.keyword}|${rule.subcategory}`)); incoming.rules.forEach((rule) => { const key = `${rule.keyword}|${rule.subcategory}`; if (!keys.has(key)) { existing.rules.push(rule); keys.add(key); } }); }
  });
  batch.rows.forEach((item) => { const signature = transactionSignature(item); if (!seen.has(signature)) { transactions.push(item); seen.add(signature); } });
  saveTransactions(); saveAccounts(); saveCategories(); localStorage.setItem(IMPORT_KEY, JSON.stringify({ name: batch.report.fileName, count: batch.rows.length, importedAt: new Date().toISOString(), incomeRows: batch.report.incomeRows, internalRows: batch.report.internalRows, skipped: batch.report.skipped }));
  const status = document.querySelector('[data-import-status]'); status.hidden = false; status.textContent = `已追加 ${batch.rows.length} 笔账目：${batch.report.fileName}。`; pendingImportRows = null; document.querySelector('[data-import-preview]').hidden = true; document.querySelector('#xlsx-input').value = ''; renderAll(); switchView('overview');
}
async function importXlsx(file) {
  const status = document.querySelector('[data-import-status]'); status.hidden = false; if (!window.XLSX) { status.textContent = 'XLSX 解析模块未加载，请联网后刷新页面再试。'; return; }
  try {
    const buffer = await file.arrayBuffer(); const digest = await sha256Hex(buffer);
    const workbook = window.XLSX.read(buffer, { type: 'array', cellDates: true }); const report = { incomeRows: 0, internalRows: 0, skipped: 0 }; const rows = []; const accountsToAdd = new Map();
    for (const [sheetName, kind] of [['收支账单', 'income'], ['内部转账', 'internal']]) {
      const sheet = workbook.Sheets[sheetName]; if (!sheet) continue; const rangeInfo = expandWorksheetRange(sheet); const records = window.XLSX.utils.sheet_to_json(sheet, { defval: '', range: sheet['!ref'] || rangeInfo.actual }); let rowNumber = 1;
      records.forEach((record) => { rowNumber += 1; const item = kind === 'income' ? normalizeImportedRow(record, rowNumber, digest || file.name) : normalizeInternalRow(record, rowNumber, digest || file.name); if (!item) { report.skipped += 1; return; } rows.push(item); if (kind === 'income') report.incomeRows += 1; else report.internalRows += 1; [item.account, item.fromAccount, item.toAccount].filter(Boolean).forEach((name) => { if (!accountsToAdd.has(name)) accountsToAdd.set(name, { name, openingBalance: 0, type: /卡|银行/.test(name) ? '银行卡' : name === '支付宝' || name === '微信' ? '支付账户' : '其他' }); }); });
      if (rangeInfo.declared === 'A1' && rangeInfo.actual === 'A1') status.textContent = `${sheetName} 的范围元数据是 A1，解析后仍未发现其他单元格。`;
    }
    if (!rows.length) { status.textContent = '没有识别到可导入记录；请检查工作表范围、金额列及表头。'; return; }
    stageImport(rows, [...accountsToAdd.values()], file.name, report);
  } catch (error) { status.textContent = `导入失败：${error.message}`; }
}
function openAccountEditor(accountId = '') {
  const dialog = document.querySelector('#account-dialog'); const form = document.querySelector('#account-form'); const account = accounts.find((item) => item.id === accountId); const balances = getBalances(); form.reset(); document.querySelector('#account-id').value = account?.id || ''; document.querySelector('#account-dialog-title').textContent = account ? '编辑账户' : '新增账户'; document.querySelector('#account-name').value = account?.name || ''; document.querySelector('#account-opening').value = account ? balances[account.name] || 0 : 0; document.querySelector('#account-type').value = account?.type || '其他'; document.querySelector('.dialog-delete').style.display = account ? 'inline-flex' : 'none'; document.querySelector('[data-account-form-status]').textContent = ''; if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', ''); setTimeout(() => document.querySelector('#account-name').focus(), 0);
}
function closeAccountEditor() { const dialog = document.querySelector('#account-dialog'); if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
function saveAccountFromForm(event) {
  event.preventDefault(); const id = document.querySelector('#account-id').value; const name = document.querySelector('#account-name').value.trim(); const openingBalance = Number(document.querySelector('#account-opening').value); const type = document.querySelector('#account-type').value; const status = document.querySelector('[data-account-form-status]');
  if (!name) { status.textContent = '请填写账户名称。'; return; }
  if (!Number.isFinite(openingBalance)) { status.textContent = '当前余额需要是有效数字。'; return; }
  const duplicate = accounts.find((item) => item.name === name && item.id !== id); if (duplicate) { status.textContent = '已经有同名账户，请换一个名称。'; return; }
  if (id) { const account = accounts.find((item) => item.id === id); if (!account) return; const oldName = account.name; const currentBalance = getBalances()[oldName] || 0; account.name = name; account.type = type; if (oldName !== name) transactions.forEach((item) => { if (item.account === oldName) item.account = name; if (item.fromAccount === oldName) item.fromAccount = name; if (item.toAccount === oldName) item.toAccount = name; }); const delta = Number((openingBalance - currentBalance).toFixed(2)); if (delta !== 0) transactions.push({ id: `adjustment-${Date.now()}-${Math.random()}`, type: 'adjustment', account: name, amount: Math.abs(delta), direction: delta > 0 ? 'in' : 'out', category: '余额调整', subcategory: '', note: '手动调整账户余额', date: dateLabel(), createdAt: new Date().toISOString(), includeInTotals: false, includeInBudget: false }); } else { accounts.push({ id: `account-${Date.now()}-${Math.random()}`, name, openingBalance, type }); }
  saveAccounts(); saveTransactions(); closeAccountEditor(); renderAll();
}
function deleteAccountFromDialog() {
  const id = document.querySelector('#account-id').value; const account = accounts.find((item) => item.id === id); if (!account) return; const hasTransactions = transactions.some((item) => item.account === account.name || item.fromAccount === account.name || item.toAccount === account.name); const status = document.querySelector('[data-account-form-status]');
  if (hasTransactions) { status.textContent = '该账户已有账目，不能直接删除；请先迁移或删除相关账目。'; return; }
  if (window.confirm(`确定删除“${account.name}”吗？`)) { accounts = accounts.filter((item) => item.id !== id); saveAccounts(); closeAccountEditor(); renderAll(); }
}
function openTransactionEditor(transactionId) {
  const item = transactions.find((entry) => String(entry.id) === String(transactionId));
  if (!item) return;
  const dialog = document.querySelector('#transaction-dialog');
  document.querySelector('#transaction-dialog-kicker').textContent = '账目编辑';
  document.querySelector('[data-transaction-action="delete"]').style.display = 'inline-flex';
  document.querySelector('#transaction-dialog-title').textContent = '编辑账目';
  document.querySelector('#transaction-submit').textContent = '保存修改';
  document.querySelector('#transaction-id').value = item.id;
  document.querySelector('#transaction-type').value = item.type;
  document.querySelector('#transaction-amount').value = item.amount;
  document.querySelector('#transaction-date').value = toDateTimeInput(transactionDate(item) || new Date());
  document.querySelector('#transaction-account').innerHTML = accounts.map((account) => `<option value="${account.name}">${account.name}</option>`).join('');
  document.querySelector('#transaction-account').value = item.account;
  document.querySelector('#transaction-from').innerHTML = accounts.map((account) => `<option value="${account.name}">${account.name}</option>`).join('');
  document.querySelector('#transaction-to').innerHTML = accounts.map((account) => `<option value="${account.name}">${account.name}</option>`).join('');
  document.querySelector('#transaction-from').value = item.fromAccount || accounts[0]?.name || '';
  document.querySelector('#transaction-to').value = item.toAccount || accounts[1]?.name || '';
  document.querySelector('#transaction-adjustment-direction').value = item.direction || 'in';
  updateTransactionTypeFields(item.type, item.category, item.subcategory);
  document.querySelector('#transaction-note').value = item.note;
  document.querySelector('[data-transaction-form-status]').textContent = '';
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
}
function openNewTransactionEditor() {
  const dialog = document.querySelector('#transaction-dialog');
  document.querySelector('#transaction-dialog-kicker').textContent = '手动记账';
  document.querySelector('#transaction-dialog-title').textContent = '手动填写账目';
  document.querySelector('[data-transaction-action="delete"]').style.display = 'none';
  document.querySelector('#transaction-submit').textContent = '保存账目';
  document.querySelector('#transaction-id').value = '';
  document.querySelector('#transaction-type').value = 'expense';
  document.querySelector('#transaction-amount').value = '';
  document.querySelector('#transaction-date').value = toDateTimeInput(new Date());
  const options = accounts.map((account) => `<option value="${account.name}">${account.name}</option>`).join('');
  document.querySelector('#transaction-account').innerHTML = options;
  document.querySelector('#transaction-account').value = accounts[0]?.name || '';
  document.querySelector('#transaction-from').innerHTML = options;
  document.querySelector('#transaction-to').innerHTML = options;
  document.querySelector('#transaction-from').value = accounts[0]?.name || '';
  document.querySelector('#transaction-to').value = accounts[1]?.name || '';
  document.querySelector('#transaction-adjustment-direction').value = 'in';
  updateTransactionTypeFields('expense');
  document.querySelector('#transaction-note').value = '';
  document.querySelector('[data-transaction-form-status]').textContent = '';
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
}
function closeTransactionEditor() { const dialog = document.querySelector('#transaction-dialog'); if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
function refreshTransactionCategories(type, selected = '', selectedSubcategory = '') {
  const select = document.querySelector('#transaction-category');
  select.innerHTML = categories.filter((item) => item.type === type || item.type === 'both').map((item) => `<option value="${item.name}">${item.name}</option>`).join('');
  if (selected && !categories.some((item) => item.name === selected)) { categories.push({ id: `category-${Date.now()}-${Math.random()}`, name: selected, type, subcategories: [], rules: [] }); saveCategories(); select.insertAdjacentHTML('beforeend', `<option value="${selected}">${selected}</option>`); }
  select.value = selected || select.options[0]?.value || '';
  refreshTransactionSubcategories(select.value, selectedSubcategory);
}
function refreshTransactionSubcategories(categoryName, selected = '') {
  const label = document.querySelector('label[for="transaction-subcategory"]'); const select = document.querySelector('#transaction-subcategory'); const category = categories.find((item) => item.name === categoryName); const subcategories = category?.subcategories || [];
  select.innerHTML = ['<option value="">无</option>', ...subcategories.map((name) => `<option value="${name}">${name}</option>`)].join('');
  select.value = selected && subcategories.includes(selected) ? selected : '';
  label.hidden = subcategories.length === 0; select.hidden = subcategories.length === 0;
}
function updateTransactionTypeFields(type, selectedCategory = '', selectedSubcategory = '') {
  const isTransfer = type === 'transfer';
  const isAdjustment = type === 'adjustment';
  document.querySelector('.transaction-transfer-fields').hidden = !isTransfer;
  document.querySelector('.transaction-adjustment-fields').hidden = !isAdjustment;
  document.querySelector('label[for="transaction-account"]').hidden = isTransfer;
  document.querySelector('#transaction-account').hidden = isTransfer;
  document.querySelector('label[for="transaction-category"]').hidden = isTransfer || isAdjustment;
  document.querySelector('#transaction-category').hidden = isTransfer || isAdjustment;
  if (!isTransfer && !isAdjustment) refreshTransactionCategories(type, selectedCategory, selectedSubcategory);
}
function saveTransactionFromForm(event) {
  event.preventDefault();
  const id = document.querySelector('#transaction-id').value; const item = transactions.find((entry) => String(entry.id) === String(id)); const status = document.querySelector('[data-transaction-form-status]');
  if (id && !item) return;
  const amount = Number(document.querySelector('#transaction-amount').value); const date = parseDateInput(document.querySelector('#transaction-date').value); const note = document.querySelector('#transaction-note').value.trim();
  if (!Number.isFinite(amount) || amount <= 0) { status.textContent = '请输入大于 0 的金额。'; return; }
  if (!date) { status.textContent = '请选择有效的记账时间。'; return; }
  if (!note) { status.textContent = '请填写备注。'; return; }
  const type = document.querySelector('#transaction-type').value; const account = document.querySelector('#transaction-account').value; const category = document.querySelector('#transaction-category').value; const fromAccount = document.querySelector('#transaction-from').value; const toAccount = document.querySelector('#transaction-to').value;
  if (type === 'transfer' && (!fromAccount || !toAccount || fromAccount === toAccount)) { status.textContent = '转出和转入账户需要不同。'; return; }
  const target = item || { id: `manual-${Date.now()}-${Math.random()}` }; const wasIncludedInTotals = item ? item.includeInTotals !== false : true; const wasIncludedInBudget = item ? item.includeInBudget !== false : true;
  target.type = type; target.amount = amount; target.createdAt = date.toISOString(); target.date = dateLabel(date); target.note = note;
  if (type === 'transfer') { target.fromAccount = fromAccount; target.toAccount = toAccount; target.includeInTotals = false; target.includeInBudget = false; delete target.account; delete target.category; }
  else if (type === 'adjustment') { target.account = account; target.direction = document.querySelector('#transaction-adjustment-direction').value; target.category = '余额调整'; target.subcategory = ''; target.includeInTotals = false; target.includeInBudget = false; delete target.fromAccount; delete target.toAccount; }
  else { target.account = account; target.category = category; target.subcategory = document.querySelector('#transaction-subcategory').value; target.includeInTotals = wasIncludedInTotals; target.includeInBudget = wasIncludedInBudget; delete target.direction; delete target.fromAccount; delete target.toAccount; }
  if (!item) transactions.push(target);
  saveTransactions(); closeTransactionEditor(); renderAll();
}
function openCategoryEditor(categoryId = '') {
  const dialog = document.querySelector('#category-dialog'); const item = categories.find((entry) => entry.id === categoryId);
  document.querySelector('#category-id').value = item?.id || ''; document.querySelector('#category-dialog-title').textContent = item ? '编辑分类' : '新增分类'; document.querySelector('#category-name').value = item?.name || ''; document.querySelector('#category-type').value = item?.type || 'expense'; document.querySelector('#category-subcategories').value = (item?.subcategories || []).join('，'); document.querySelector('#category-rules').value = (item?.rules || []).map((rule) => `${rule.keyword}${rule.subcategory ? `=${rule.subcategory}` : ''}`).join('\n'); const deleteButton = document.querySelector('#category-dialog [data-category-action="delete"]'); if (deleteButton) deleteButton.style.display = item ? 'inline-flex' : 'none'; document.querySelector('[data-category-form-status]').textContent = '';
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
}
function closeCategoryEditor() { const dialog = document.querySelector('#category-dialog'); if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
function saveCategoryFromForm(event) {
  event.preventDefault(); const id = document.querySelector('#category-id').value; const name = document.querySelector('#category-name').value.trim(); const type = document.querySelector('#category-type').value; const subcategories = [...new Set(document.querySelector('#category-subcategories').value.split(/[，,\n]/).map((item) => item.trim()).filter(Boolean))]; const rules = document.querySelector('#category-rules').value.split(/\n/).map((line) => line.trim()).filter(Boolean).map((line) => { const parts = line.split(/\s*(?:=|→|->)\s*/); return { keyword: parts[0].trim(), subcategory: (parts[1] || '').trim() }; }).filter((rule) => rule.keyword); const status = document.querySelector('[data-category-form-status]');
  if (!name) { status.textContent = '请填写分类名称。'; return; }
  if (categories.some((item) => item.name === name && item.id !== id)) { status.textContent = '已经有同名分类，请换一个名称。'; return; }
  if (id) { const item = categories.find((entry) => entry.id === id); if (!item) return; const oldName = item.name; item.name = name; item.type = type; item.subcategories = subcategories; item.rules = rules; transactions.forEach((entry) => { if (entry.category === oldName) entry.category = name; if (entry.category === name && entry.subcategory && !subcategories.includes(entry.subcategory)) entry.subcategory = ''; }); } else categories.push({ id: `category-${Date.now()}-${Math.random()}`, name, type, subcategories, rules });
  saveCategories(); saveTransactions(); closeCategoryEditor(); renderAll();
}
function deleteCategory(categoryId) {
  const item = categories.find((entry) => entry.id === categoryId); if (!item) return;
  if (transactions.some((entry) => entry.category === item.name)) { window.alert('该分类已有账目，不能直接删除；请先编辑相关账目。'); return; }
  if (window.confirm(`确定删除“${item.name}”分类吗？`)) { categories = categories.filter((entry) => entry.id !== categoryId); saveCategories(); renderAll(); }
}
function openTransferEditor() {
  const dialog = document.querySelector('#transfer-dialog'); const from = document.querySelector('#transfer-from'); const to = document.querySelector('#transfer-to');
  const options = accounts.map((item) => `<option value="${item.name}">${item.name}</option>`).join(''); from.innerHTML = options; to.innerHTML = options;
  if (accounts.length > 1) to.selectedIndex = 1;
  document.querySelector('#transfer-amount').value = ''; document.querySelector('#transfer-date').value = toDateTimeInput(new Date()); document.querySelector('#transfer-note').value = '账户转账'; document.querySelector('[data-transfer-form-status]').textContent = '';
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
}
function closeTransferEditor() { const dialog = document.querySelector('#transfer-dialog'); if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); }
function saveTransferFromForm(event) {
  event.preventDefault(); const fromAccount = document.querySelector('#transfer-from').value; const toAccount = document.querySelector('#transfer-to').value; const amount = Number(document.querySelector('#transfer-amount').value); const date = parseDateInput(document.querySelector('#transfer-date').value); const note = document.querySelector('#transfer-note').value.trim(); const status = document.querySelector('[data-transfer-form-status]');
  if (accounts.length < 2) { status.textContent = '请先新增至少两个账户再转账。'; return; }
  if (!fromAccount || !toAccount || fromAccount === toAccount) { status.textContent = '转出和转入账户需要不同。'; return; }
  if (!Number.isFinite(amount) || amount <= 0) { status.textContent = '请输入大于 0 的转账金额。'; return; }
  if (!date) { status.textContent = '请选择有效的转账时间。'; return; }
  transactions.push({ id: `transfer-${Date.now()}-${Math.random()}`, type: 'transfer', fromAccount, toAccount, amount, note: note || '账户转账', date: dateLabel(date), createdAt: date.toISOString() });
  saveTransactions(); closeTransferEditor(); renderAll();
}
function exportBackup() {
  const backup = { app: 'Tsukimi', version: 1, exportedAt: new Date().toISOString(), transactions, accounts, categories, monthlyBudget };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `tsukimi-backup-${new Date().toISOString().slice(0, 10)}.json`; link.click(); URL.revokeObjectURL(url);
}
async function importBackup(file) {
  const input = document.querySelector('#import-json');
  try {
    const backup = JSON.parse(await file.text());
    if (!backup || !Array.isArray(backup.transactions) || !Array.isArray(backup.accounts) || !Array.isArray(backup.categories)) throw new Error('备份文件结构无效。');
    const validTransactions = backup.transactions.every((item) => item && item.type && Number.isFinite(Number(item.amount)) && item.amount > 0 && (item.type === 'transfer' ? item.fromAccount && item.toAccount : item.account));
    if (!validTransactions) throw new Error('备份中的账目数据不完整。');
    if (!window.confirm(`将用备份中的 ${backup.transactions.length} 笔账目、${backup.accounts.length} 个账户和 ${backup.categories.length} 个分类替换当前数据，继续吗？`)) return;
    transactions = backup.transactions; accounts = backup.accounts; categories = backup.categories; monthlyBudget = Number(backup.monthlyBudget) > 0 ? Number(backup.monthlyBudget) : 0; saveTransactions(); saveAccounts(); saveCategories(); saveBudget(); renderAll();
  } catch (error) { window.alert(`导入备份失败：${error.message}`); }
  finally { input.value = ''; }
}
function transactionSignature(item) { if (item.sourceId) return `${item.source || 'import'}|${item.sourceId}`; return [item.type, item.createdAt || item.date || '', item.account || item.fromAccount || '', item.toAccount || '', Number(item.amount).toFixed(2), item.category || '', item.subcategory || '', item.note || ''].join('|'); }
function bindEvents() {
   const input = document.querySelector('#entry-input'); document.querySelector('#parse-btn').addEventListener('click', () => showParseResult(parseEntry(input.value))); input.addEventListener('keydown', (event) => { if (event.key === 'Enter') showParseResult(parseEntry(input.value)); });
   document.querySelector('#manual-entry-btn').addEventListener('click', openNewTransactionEditor);
  document.querySelectorAll('.example-chip').forEach((chip) => chip.addEventListener('click', () => { input.value = chip.dataset.example; input.focus(); showParseResult(parseEntry(input.value)); }));
   document.querySelector('.confirm-btn').addEventListener('click', () => { if (!pendingEntry || !pendingEntry.amount || pendingEntry.type === 'unknown') return; const now = new Date(); const entryDate = pendingEntry.entryDate ? new Date(pendingEntry.entryDate) : now; const savedEntry = { ...pendingEntry }; delete savedEntry.entryDate; delete savedEntry.entryDateLabel; ensureAccount(savedEntry.account); if (!categories.some((item) => item.name === savedEntry.category)) { categories.push({ id: `category-${Date.now()}-${Math.random()}`, name: savedEntry.category, type: savedEntry.type, subcategories: savedEntry.subcategory ? [savedEntry.subcategory] : [], rules: [] }); saveCategories(); } transactions.push({ ...savedEntry, id: Date.now(), date: dateLabel(entryDate), createdAt: entryDate.toISOString(), includeInTotals: true, includeInBudget: true }); saveTransactions(); input.value = ''; document.querySelector('.parse-result').classList.remove('visible'); pendingEntry = null; renderAll(); });
  document.querySelector('.result-edit').addEventListener('click', () => { input.focus(); input.select(); });
  document.querySelectorAll('.nav button').forEach((button) => button.addEventListener('click', () => switchView(button.dataset.view)));
  document.querySelectorAll('[data-view-link]').forEach((button) => button.addEventListener('click', () => { const view = button.dataset.viewLink; if (view === 'category-manager') { switchView('settings'); setTimeout(() => document.querySelector('[data-category-manager]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0); } else switchView(view); }));
  document.querySelector('#ledger-search').addEventListener('input', (event) => { ledgerFilter.search = event.target.value; renderActivity(); });
  document.querySelector('#ledger-type-filter').addEventListener('change', (event) => { ledgerFilter.type = event.target.value; renderActivity(); });
    document.querySelector('#ledger-month-filter').addEventListener('change', (event) => { if (event.target.value === 'all') { ledgerFilter.month = 'all'; renderActivity(); updateMonthFilterStatus(); } else updateSelectedMonth(event.target.value); });
   document.querySelectorAll('[data-month-shift]').forEach((button) => button.addEventListener('click', () => shiftSelectedMonth(button.dataset.monthShift)));
   document.querySelector('#ledger-all-months').addEventListener('click', showAllMonths);
    document.querySelector('#month-picker-button').addEventListener('click', openMonthDialog);
    document.querySelector('#month-picker').addEventListener('change', (event) => updateSelectedMonth(event.target.value));
    document.querySelector('#month-dialog-close').addEventListener('click', closeMonthDialog);
    document.querySelector('#month-prev-year').addEventListener('click', () => { monthDialogYear -= 1; renderMonthDialog(); });
    document.querySelector('#month-next-year').addEventListener('click', () => { monthDialogYear += 1; renderMonthDialog(); });
    document.querySelector('#month-grid').addEventListener('click', (event) => { const button = event.target.closest('[data-month-value]'); if (button) selectMonthFromDialog(button.dataset.monthValue); });
   const profileButton = document.querySelector('#profile-button'); const profileMenu = document.querySelector('#profile-menu');
   profileButton.addEventListener('click', () => { const open = profileMenu.hidden; profileMenu.hidden = !open; profileButton.setAttribute('aria-expanded', String(open)); });
   document.querySelectorAll('[data-profile-action="settings"]').forEach((button) => button.addEventListener('click', () => { profileMenu.hidden = true; profileButton.setAttribute('aria-expanded', 'false'); switchView('settings'); }));
   document.querySelector('#profile-export').addEventListener('click', () => { profileMenu.hidden = true; profileButton.setAttribute('aria-expanded', 'false'); exportBackup(); });
   document.addEventListener('click', (event) => { if (!event.target.closest('.top-actions') && !profileMenu.hidden) { profileMenu.hidden = true; profileButton.setAttribute('aria-expanded', 'false'); } });
   document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !profileMenu.hidden) { profileMenu.hidden = true; profileButton.setAttribute('aria-expanded', 'false'); profileButton.focus(); } });
  document.querySelector('#xlsx-input').addEventListener('change', (event) => { if (event.target.files[0]) importXlsx(event.target.files[0]); });
  document.querySelector('#confirm-import').addEventListener('click', commitPendingImport);
  document.querySelector('#cancel-import').addEventListener('click', () => { pendingImportRows = null; document.querySelector('[data-import-preview]').hidden = true; document.querySelector('#xlsx-input').value = ''; });
  document.querySelector('#account-form').addEventListener('submit', saveAccountFromForm);
  document.querySelectorAll('[data-account-action="new"]').forEach((button) => button.addEventListener('click', () => openAccountEditor()));
  document.querySelectorAll('[data-account-action="close"]').forEach((button) => button.addEventListener('click', closeAccountEditor));
   document.querySelector('[data-account-action="delete"]').addEventListener('click', deleteAccountFromDialog);
   document.querySelector('#account-detail-close').addEventListener('click', closeAccountDetail);
  document.querySelector('#transaction-form').addEventListener('submit', saveTransactionFromForm);
  document.querySelectorAll('[data-transaction-action="close"]').forEach((button) => button.addEventListener('click', closeTransactionEditor));
  document.querySelector('[data-transaction-action="delete"]').addEventListener('click', () => { const id = document.querySelector('#transaction-id').value; closeTransactionEditor(); deleteTransaction(id); });
   document.querySelector('#transaction-type').addEventListener('change', (event) => updateTransactionTypeFields(event.target.value));
   document.querySelector('#transaction-category').addEventListener('change', (event) => refreshTransactionSubcategories(event.target.value));
  document.querySelector('#category-form').addEventListener('submit', saveCategoryFromForm);
  document.querySelectorAll('[data-category-action="new"]').forEach((button) => button.addEventListener('click', () => openCategoryEditor()));
  document.querySelectorAll('[data-category-action="close"]').forEach((button) => button.addEventListener('click', closeCategoryEditor));
  document.querySelector('[data-category-action="delete"]').addEventListener('click', () => { const id = document.querySelector('#category-id').value; closeCategoryEditor(); deleteCategory(id); });
  document.querySelectorAll('[data-transfer-action="new"]').forEach((button) => button.addEventListener('click', openTransferEditor));
  document.querySelectorAll('[data-transfer-action="close"]').forEach((button) => button.addEventListener('click', closeTransferEditor));
  document.querySelector('#transfer-form').addEventListener('submit', saveTransferFromForm);
  document.querySelector('#export-json').addEventListener('click', exportBackup);
  document.querySelector('#import-json').addEventListener('change', (event) => { if (event.target.files[0]) importBackup(event.target.files[0]); });
  document.querySelector('#budget-amount').addEventListener('change', (event) => { monthlyBudget = Math.max(0, Number(event.target.value) || 0); saveBudget(); renderAll(); });
  document.querySelector('#clear-data').addEventListener('click', () => { if (!transactions.length || window.confirm('确定清空当前浏览器保存的所有账目吗？')) { transactions = []; saveTransactions(); renderAll(); } });
}
document.addEventListener('DOMContentLoaded', () => { document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon); }); bindEvents(); renderAll(); });
