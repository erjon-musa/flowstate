import type { Category, Transaction } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'cat-salary',
    name: 'Salary & Income',
    color: 'hsl(142, 72%, 40%)', // Emerald Green
    icon: 'Briefcase'
  },
  {
    id: 'cat-rent',
    name: 'Housing & Rent',
    color: 'hsl(262, 83%, 62%)', // Purple
    icon: 'Home'
  },
  {
    id: 'cat-food',
    name: 'Food & Dining',
    color: 'hsl(24, 95%, 53%)', // Coral Orange
    icon: 'Utensils'
  },
  {
    id: 'cat-transit',
    name: 'Transportation',
    color: 'hsl(199, 89%, 48%)', // Sky Blue
    icon: 'Bus'
  },
  {
    id: 'cat-bills',
    name: 'Bills & Utilities',
    color: 'hsl(0, 84%, 60%)', // Red
    icon: 'CreditCard'
  },
  {
    id: 'cat-tech',
    name: 'Tech & Gadgets',
    color: 'hsl(329, 86%, 56%)', // Neon Pink
    icon: 'Cpu'
  },
  {
    id: 'cat-leisure',
    name: 'Leisure & Fun',
    color: 'hsl(43, 96%, 50%)', // Amber Yellow
    icon: 'Sparkles'
  },
  {
    id: 'cat-savings',
    name: 'Savings Account',
    color: 'hsl(215, 80%, 55%)', // Indigo Blue
    icon: 'PiggyBank'
  },
  {
    id: 'cat-groceries',
    name: 'Groceries',
    color: 'hsl(100, 45%, 45%)', // Sage Green
    icon: 'ShoppingBag'
  },
  {
    id: 'cat-coffee',
    name: 'Coffee & Cafes',
    color: 'hsl(28, 45%, 45%)', // Coffee Brown
    icon: 'Coffee'
  },
  {
    id: 'cat-health',
    name: 'Health & Fitness',
    color: 'hsl(174, 84%, 41%)', // Fresh Teal
    icon: 'Activity'
  },
  {
    id: 'cat-shopping',
    name: 'Shopping & Clothes',
    color: 'hsl(291, 64%, 55%)', // Plum/Magenta
    icon: 'ShoppingBag'
  },
  {
    id: 'cat-gifts',
    name: 'Gifts & Donations',
    color: 'hsl(49, 90%, 45%)', // Gold
    icon: 'Gift'
  },
  {
    id: 'cat-snacks',
    name: 'Snacks & Convenience',
    color: 'hsl(15, 85%, 55%)', // Peach/Coral
    icon: 'Apple'
  }
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 't-1',
    title: 'Bi-Weekly Paycheck',
    amount: 2250.00,
    date: '2026-06-15',
    categoryId: 'cat-salary',
    type: 'income',
    details: 'Regular bi-weekly salary installment from my entry-level role as a junior developer. Automatically deposited.'
  },
  {
    id: 't-2',
    title: 'Monthly Rent Payment',
    amount: 1200.00,
    date: '2026-06-01',
    categoryId: 'cat-rent',
    type: 'expense',
    details: 'E-transfer transaction for my room in our shared 3-bedroom university-grad flat. Includes heating.'
  },
  {
    id: 't-3',
    title: 'Loblaws Groceries',
    amount: 142.50,
    date: '2026-06-03',
    categoryId: 'cat-food',
    type: 'expense',
    details: 'Stocked up on weekly essentials at Loblaws: fresh veggies, bread, eggs, chicken breast, rice, and soy milk.'
  },
  {
    id: 't-4',
    title: 'Presto Card Autoload',
    amount: 50.00,
    date: '2026-06-05',
    categoryId: 'cat-transit',
    type: 'expense',
    details: 'Presto card autoload triggered for TTC streetcars and GO transit. Necessary for hybrid office commute.'
  },
  {
    id: 't-5',
    title: 'Rogers Internet & Phone',
    amount: 85.00,
    date: '2026-06-08',
    categoryId: 'cat-bills',
    type: 'expense',
    details: 'Shared internet invoice split plus my monthly mobile phone plan installment.'
  },
  {
    id: 't-6',
    title: 'BestBuy - JBL Speaker',
    amount: 129.99,
    date: '2026-06-12',
    categoryId: 'cat-tech',
    type: 'expense',
    details: 'Purchased a JBL Flip 6 bluetooth speaker on summer clearance to play music in the apartment common area.'
  },
  {
    id: 't-7',
    title: 'Sushi Dinner with Grad Friends',
    amount: 34.20,
    date: '2026-06-16',
    categoryId: 'cat-food',
    type: 'expense',
    details: 'Dinner at Kenzo Sushi celebrating my friend getting their full-time return offer. Had a bento box and tempura.'
  },
  {
    id: 't-8',
    title: 'Netflix Subscription',
    amount: 16.49,
    date: '2026-06-18',
    categoryId: 'cat-leisure',
    type: 'expense',
    details: 'Monthly automatic deduction for standard tier Netflix streaming services.'
  },
  {
    id: 't-9',
    title: 'IMAX Cinema Tickets',
    amount: 28.00,
    date: '2026-06-20',
    categoryId: 'cat-leisure',
    type: 'expense',
    details: 'Two tickets to watch the new Sci-Fi epic at the IMAX theater on Saturday evening with a friend.'
  },
  {
    id: 't-10',
    title: 'Presto Card Autoload',
    amount: 50.00,
    date: '2026-06-22',
    categoryId: 'cat-transit',
    type: 'expense',
    details: 'Presto card top-up. Transit charges for commuting during the hot weather stretch.'
  },
  {
    id: 't-11',
    title: 'Loblaws Groceries',
    amount: 118.40,
    date: '2026-06-24',
    categoryId: 'cat-food',
    type: 'expense',
    details: 'Mid-month grocery restock: got pasta, canned tomatoes, ground turkey, snack chips, and sparkling water.'
  },
  {
    id: 't-12',
    title: 'NSLSC Student Loan Pay',
    amount: 250.00,
    date: '2026-06-25',
    categoryId: 'cat-bills',
    type: 'expense',
    details: 'Monthly government student loan repayment. Auto-debited on the 25th to gradually chip away at my degree debt.'
  },
  {
    id: 't-13',
    title: 'Freelance Landing Page',
    amount: 450.00,
    date: '2026-06-26',
    categoryId: 'cat-salary',
    type: 'income',
    details: 'Contract payment from a local coffee roastery for coding their custom splash page and newsletter signup.'
  },
  {
    id: 't-14',
    title: 'Gym Membership Charge',
    amount: 40.00,
    date: '2026-06-27',
    categoryId: 'cat-leisure',
    type: 'expense',
    details: 'Monthly local gym and fitness center access. Keeps me active and helps clear my head after desk work.'
  },
  {
    id: 't-15',
    title: 'Bi-Weekly Paycheck',
    amount: 2250.00,
    date: '2026-06-29',
    categoryId: 'cat-salary',
    type: 'income',
    details: 'Second regular bi-weekly paycheck of June from my full-time software engineering job.'
  },
  {
    id: 't-16',
    title: 'Wealthsimple TFSA Deposit',
    amount: 500.00,
    date: '2026-06-15',
    categoryId: 'cat-savings',
    type: 'savings',
    details: 'Monthly automated transfer into my TFSA index fund portfolio. Investing for long term growth.'
  },
  {
    id: 't-17',
    title: 'Emergency Fund Transfer',
    amount: 250.00,
    date: '2026-06-30',
    categoryId: 'cat-savings',
    type: 'savings',
    details: 'Transferred leftovers from June paycheck to High Interest Savings Account to beef up my emergency fund.'
  }
];
