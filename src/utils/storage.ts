import type { Category, Transaction, DashboardStats, MonthlyStats, StartingBalances } from './types';
import { DEFAULT_CATEGORIES, MOCK_TRANSACTIONS } from './mockData';

const TRANSACTIONS_KEY = 'flowstate_transactions';
const CATEGORIES_KEY = 'flowstate_categories';

export const loadCategories = (): Category[] => {
  const data = localStorage.getItem(CATEGORIES_KEY);
  if (!data) {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
    return DEFAULT_CATEGORIES;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return DEFAULT_CATEGORIES;
  }
};

export const saveCategories = (categories: Category[]): void => {
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
};

export const loadTransactions = (): Transaction[] => {
  const data = localStorage.getItem(TRANSACTIONS_KEY);
  if (!data) {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(MOCK_TRANSACTIONS));
    return MOCK_TRANSACTIONS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return MOCK_TRANSACTIONS;
  }
};

export const saveTransactions = (transactions: Transaction[]): void => {
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
};

export const calculateStats = (transactions: Transaction[], startingBalances: StartingBalances): DashboardStats => {
  let salaryIncome = 0;
  let totalSavings = 0;
  
  const expenseMap: { [categoryId: string]: number } = {};
  const repaymentMap: { [categoryId: string]: number } = {};

  transactions.forEach((t) => {
    const amount = Number(t.amount) || 0;
    if (t.type === 'income') {
      if (t.categoryId === 'cat-salary') {
        salaryIncome += amount;
      } else {
        repaymentMap[t.categoryId] = (repaymentMap[t.categoryId] || 0) + amount;
      }
    } else if (t.type === 'expense') {
      expenseMap[t.categoryId] = (expenseMap[t.categoryId] || 0) + amount;
    } else if (t.type === 'savings') {
      totalSavings += amount;
    }
  });

  let totalNetExpense = 0;
  let overflowIncome = 0;

  const uniqueCategoryIds = Array.from(new Set([...Object.keys(expenseMap), ...Object.keys(repaymentMap)]));

  uniqueCategoryIds.forEach((catId) => {
    if (catId === 'cat-salary' || catId === 'cat-savings') return;

    const exp = expenseMap[catId] || 0;
    const rep = repaymentMap[catId] || 0;
    const netVal = exp - rep;

    if (netVal < 0) {
      overflowIncome += Math.abs(netVal);
    } else {
      totalNetExpense += netVal;
    }
  });

  const totalIncome = salaryIncome + overflowIncome;
  const netBalance = startingBalances.checking + totalIncome - totalNetExpense - totalSavings;
  const totalSavingsAccumulated = startingBalances.savings + totalSavings;
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.min(100, (totalSavings / totalIncome) * 100)) : 0;

  return {
    totalIncome,
    totalExpense: totalNetExpense,
    totalSavings: totalSavingsAccumulated,
    netBalance,
    savingsRate
  };
};

export const calculateMonthlyStats = (transactions: Transaction[]): MonthlyStats[] => {
  const monthlyMap: { 
    [yearMonth: string]: { 
      salaryIncome: number;
      savings: number;
      expenseMap: { [catId: string]: number };
      repaymentMap: { [catId: string]: number };
    } 
  } = {};

  transactions.forEach((t) => {
    if (!t.date) return;
    const dateParts = t.date.split('-');
    if (dateParts.length < 2) return;
    const yearMonth = `${dateParts[0]}-${dateParts[1]}`;

    if (!monthlyMap[yearMonth]) {
      monthlyMap[yearMonth] = {
        salaryIncome: 0,
        savings: 0,
        expenseMap: {},
        repaymentMap: {}
      };
    }

    const amount = Number(t.amount) || 0;
    if (t.type === 'income') {
      if (t.categoryId === 'cat-salary') {
        monthlyMap[yearMonth].salaryIncome += amount;
      } else {
        monthlyMap[yearMonth].repaymentMap[t.categoryId] = (monthlyMap[yearMonth].repaymentMap[t.categoryId] || 0) + amount;
      }
    } else if (t.type === 'expense') {
      monthlyMap[yearMonth].expenseMap[t.categoryId] = (monthlyMap[yearMonth].expenseMap[t.categoryId] || 0) + amount;
    } else if (t.type === 'savings') {
      monthlyMap[yearMonth].savings += amount;
    }
  });

  const sortedKeys = Object.keys(monthlyMap).sort();
  
  return sortedKeys.map((key) => {
    const dateObj = new Date(key + '-02T00:00:00');
    const formattedLabel = dateObj.toLocaleString('default', { month: 'short', year: '2-digit' });
    const data = monthlyMap[key];

    let monthlyNetExpense = 0;
    let monthlyOverflowIncome = 0;

    const uniqueCatIds = Array.from(new Set([...Object.keys(data.expenseMap), ...Object.keys(data.repaymentMap)]));
    uniqueCatIds.forEach((catId) => {
      if (catId === 'cat-salary' || catId === 'cat-savings') return;
      const exp = data.expenseMap[catId] || 0;
      const rep = data.repaymentMap[catId] || 0;
      const netVal = exp - rep;

      if (netVal < 0) {
        monthlyOverflowIncome += Math.abs(netVal);
      } else {
        monthlyNetExpense += netVal;
      }
    });

    return {
      month: formattedLabel,
      key,
      income: data.salaryIncome + monthlyOverflowIncome,
      expense: monthlyNetExpense,
      savings: data.savings
    };
  });
};

const STARTING_BALANCES_KEY = 'flowstate_starting_balances';

export const loadStartingBalances = (): StartingBalances => {
  const data = localStorage.getItem(STARTING_BALANCES_KEY);
  if (!data) {
    return { checking: 0, savings: 0 };
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return { checking: 0, savings: 0 };
  }
};

export const saveStartingBalances = (balances: StartingBalances): void => {
  localStorage.setItem(STARTING_BALANCES_KEY, JSON.stringify(balances));
};

export const fetchLocalDb = async (): Promise<{
  transactions: Transaction[] | null;
  categories: Category[] | null;
  startingBalances: StartingBalances | null;
}> => {
  try {
    const res = await fetch('/api/data');
    if (!res.ok) throw new Error('Failed to fetch from API');
    return await res.json();
  } catch (e) {
    console.error('Error fetching local DB:', e);
    return { transactions: null, categories: null, startingBalances: null };
  }
};

export const saveToLocalDb = async (data: {
  transactions?: Transaction[];
  categories?: Category[];
  startingBalances?: StartingBalances;
}): Promise<boolean> => {
  try {
    const res = await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.ok;
  } catch (e) {
    console.error('Error saving to local DB:', e);
    return false;
  }
};
