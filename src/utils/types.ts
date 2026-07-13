export interface Category {
  id: string;
  name: string;
  color: string; // HSL color value (e.g. "hsl(142, 70%, 45%)")
  icon: string;  // Name of the Lucide icon (e.g. "Bus", "ShoppingBag")
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  date: string;       // YYYY-MM-DD
  categoryId: string; // Links to Category.id
  type: 'income' | 'expense' | 'savings';
  details: string;    // Detailed description/notes
}

export interface DashboardStats {
  totalIncome: number;
  totalExpense: number;
  totalSavings: number;
  netBalance: number;
  savingsRate: number;
}

export interface MonthlyStats {
  month: string;
  key: string; // YYYY-MM original key
  income: number;
  expense: number;
  savings: number;
}

export interface StartingBalances {
  checking: number;
  savings: number;
}
