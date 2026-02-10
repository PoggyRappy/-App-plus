import { Transaction, TransactionType } from '../types';

const TRANSACTIONS_KEY = 'ledger_transactions';
const BUDGET_KEY = 'ledger_budget';
const EXPENSE_CATEGORIES_KEY = 'ledger_expense_categories';
const INCOME_CATEGORIES_KEY = 'ledger_income_categories';

const DEFAULT_EXPENSE_CATEGORIES = ['飲食', '交通', '購物', '娛樂', '居住', '醫療', '教育', '其它'];
const DEFAULT_INCOME_CATEGORIES = ['薪水', '獎金', '投資', '零用', '其它'];

export const getTransactions = (): Transaction[] => {
  try {
    const data = localStorage.getItem(TRANSACTIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const saveTransaction = (transaction: Transaction) => {
  const transactions = getTransactions();
  transactions.push(transaction);
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  // Dispatch a storage event to sync across tabs/components if needed, 
  // though simplistic re-fetching works for this scale.
  window.dispatchEvent(new Event('storage'));
};

export const getBudget = (): number => {
  const data = localStorage.getItem(BUDGET_KEY);
  return data ? parseFloat(data) : 20000;
};

export const saveBudget = (amount: number) => {
  localStorage.setItem(BUDGET_KEY, amount.toString());
  window.dispatchEvent(new Event('storage'));
};

export const getMonthlyStats = (year: number, month: number) => {
  const transactions = getTransactions();
  const monthlyTransactions = transactions.filter(t => {
    const date = new Date(t.date);
    return date.getFullYear() === year && date.getMonth() === month;
  });

  const income = monthlyTransactions
    .filter(t => t.type === TransactionType.INCOME)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expense = monthlyTransactions
    .filter(t => t.type === TransactionType.EXPENSE)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return { income, expense, balance: income - expense, transactions: monthlyTransactions };
};

// Category Management

export const getExpenseCategories = (): string[] => {
  try {
    const data = localStorage.getItem(EXPENSE_CATEGORIES_KEY);
    return data ? JSON.parse(data) : DEFAULT_EXPENSE_CATEGORIES;
  } catch {
    return DEFAULT_EXPENSE_CATEGORIES;
  }
};

export const saveExpenseCategory = (category: string) => {
  const categories = getExpenseCategories();
  if (!categories.includes(category)) {
    categories.push(category);
    localStorage.setItem(EXPENSE_CATEGORIES_KEY, JSON.stringify(categories));
    // Dispatch a specific event for category updates
    window.dispatchEvent(new Event('storage_categories'));
  }
};

export const getIncomeCategories = (): string[] => {
  try {
    const data = localStorage.getItem(INCOME_CATEGORIES_KEY);
    return data ? JSON.parse(data) : DEFAULT_INCOME_CATEGORIES;
  } catch {
    return DEFAULT_INCOME_CATEGORIES;
  }
};

export const saveIncomeCategory = (category: string) => {
  const categories = getIncomeCategories();
  if (!categories.includes(category)) {
    categories.push(category);
    localStorage.setItem(INCOME_CATEGORIES_KEY, JSON.stringify(categories));
    window.dispatchEvent(new Event('storage_categories'));
  }
};
