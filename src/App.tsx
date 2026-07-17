import { useState, useMemo, useEffect } from 'react';
import { 
  loadTransactions, 
  saveTransactions, 
  loadCategories, 
  saveCategories, 
  loadStartingBalances, 
  saveStartingBalances,
  fetchLocalDb,
  saveToLocalDb
} from './utils/storage';
import type { Transaction, Category, StartingBalances } from './utils/types';
import { ThemeToggle } from './components/ThemeToggle';
import { DashboardStats } from './components/DashboardStats';
import { ChartsView } from './components/ChartsView';
import { TransactionList } from './components/TransactionList';
import { TransactionForm } from './components/TransactionForm';
import { CategoryForm } from './components/CategoryForm';
import { TransactionDetailModal } from './components/TransactionDetailModal';
import { ReconcileModal } from './components/ReconcileModal';
import { AnalyticsView } from './components/AnalyticsView';

function App() {
  // Load initial states from LocalStorage or seed defaults
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [categories, setCategories] = useState<Category[]>(() => loadCategories());
  const [startingBalances, setStartingBalances] = useState<StartingBalances>(() => loadStartingBalances());

  // Navigation / Modal States
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isReconcileOpen, setIsReconcileOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'ledger'>('dashboard');

  // Find the latest transaction month (current active month)
  const currentMonthKey = useMemo(() => {
    if (transactions.length === 0) {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
    const dates = transactions.map((t) => t.date).filter(Boolean);
    if (dates.length === 0) {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
    const latestDate = dates.reduce((max, d) => (d > max ? d : max), dates[0]);
    return latestDate.slice(0, 7); // YYYY-MM
  }, [transactions]);

  // Dynamic month name for Dashboard stats display
  const currentMonthLabel = useMemo(() => {
    const [year, month] = currentMonthKey.split('-');
    return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-US', {
      month: 'long'
    });
  }, [currentMonthKey]);



  // Compute live dashboard stats using useMemo for caching (keeping balances cumulative, but income/expenses MTD)
  const stats = useMemo(() => {
    let allTimeIncome = 0;
    let allTimeExpense = 0;
    let allTimeSavings = 0;

    let currentMonthIncome = 0;
    let currentMonthExpense = 0;
    let currentMonthSavings = 0;

    transactions.forEach((t) => {
      const amount = Number(t.amount) || 0;
      
      // All-time accumulation
      if (t.type === 'income') {
        allTimeIncome += amount;
      } else if (t.type === 'expense') {
        allTimeExpense += amount;
      } else if (t.type === 'savings') {
        allTimeSavings += amount;
      }

      // Current month filter accumulation
      if (t.date && t.date.startsWith(currentMonthKey)) {
        if (t.type === 'income') {
          currentMonthIncome += amount;
        } else if (t.type === 'expense') {
          currentMonthExpense += amount;
        } else if (t.type === 'savings') {
          currentMonthSavings += amount;
        }
      }
    });

    const netBalance = startingBalances.checking + allTimeIncome - allTimeExpense - allTimeSavings;
    const totalSavings = startingBalances.savings + allTimeSavings;
    const savingsRate = currentMonthIncome > 0 
      ? Math.max(0, Math.min(100, (currentMonthSavings / currentMonthIncome) * 100)) 
      : 0;

    return {
      totalIncome: currentMonthIncome,
      totalExpense: currentMonthExpense,
      totalSavings: totalSavings,
      netBalance,
      savingsRate
    };
  }, [transactions, startingBalances, currentMonthKey]);


  // Load data from local filesystem database on load
  useEffect(() => {
    const syncDatabase = async () => {
      const db = await fetchLocalDb();
      
      // If the file database has records, load them into the frontend state
      if (db.transactions !== null || db.categories !== null || db.startingBalances !== null) {
        if (db.transactions !== null) {
          setTransactions(db.transactions);
          saveTransactions(db.transactions);
        }
        if (db.categories !== null) {
          setCategories(db.categories);
          saveCategories(db.categories);
        }
        if (db.startingBalances !== null) {
          setStartingBalances(db.startingBalances);
          saveStartingBalances(db.startingBalances);
        }
      } else {
        // If the file database is empty (first run), migrate the current state to the file database
        await saveToLocalDb({
          transactions,
          categories,
          startingBalances
        });
      }
    };
    syncDatabase();
  }, []);

  // Handlers for data mutations
  const handleAddTransaction = async (newTx: Omit<Transaction, 'id'>) => {
    const transaction: Transaction = {
      ...newTx,
      id: `t-${Date.now()}`
    };
    const updated = [transaction, ...transactions];
    setTransactions(updated);
    saveTransactions(updated);
    await saveToLocalDb({ transactions: updated });
  };

  const handleDeleteTransaction = async (id: string) => {
    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    saveTransactions(updated);
    await saveToLocalDb({ transactions: updated });
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    const updated = transactions.map((t) => (t.id === updatedTx.id ? updatedTx : t));
    setTransactions(updated);
    saveTransactions(updated);
    await saveToLocalDb({ transactions: updated });
    setEditingTransaction(null);
  };


  const handleAddCategory = async (newCat: Omit<Category, 'id'>) => {
    const category: Category = {
      ...newCat,
      id: `cat-${Date.now()}`
    };
    const updated = [...categories, category];
    setCategories(updated);
    saveCategories(updated);
    await saveToLocalDb({ categories: updated });
  };

  const handleImportTransactions = async (importedList: Transaction[]) => {
    // Merge existing and imported transactions, prioritizing imported ones for duplicate IDs
    const txMap = new Map<string, Transaction>();
    transactions.forEach((tx) => txMap.set(tx.id, tx));
    importedList.forEach((tx) => txMap.set(tx.id, tx));

    const merged = Array.from(txMap.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    
    setTransactions(merged);
    saveTransactions(merged);
    await saveToLocalDb({ transactions: merged });
  };

  const handleClearLedger = async () => {
    setTransactions([]);
    saveTransactions([]);
    await saveToLocalDb({ transactions: [] });
  };

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const headerDate = `${now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · Day ${now.getDate()} of ${daysInMonth}`;

  const tabs = [
    { id: 'dashboard' as const, label: 'Dashboard' },
    { id: 'analytics' as const, label: 'Analytics' },
    { id: 'ledger' as const, label: 'Ledger' }
  ];

  return (
    <div className="app-container">
      {/* Slim open header — brand, text tabs, date, theme */}
      <header
        className="animate-fade-in"
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.5rem',
          padding: '0.25rem 0 0.9rem',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        <h1 style={{ fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.1, margin: 0, letterSpacing: '-0.02em' }}>
          Flow<span style={{ color: 'var(--color-primary)' }}>State</span>
        </h1>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: 'none',
                border: 'none',
                padding: '0.2rem 0 0.35rem',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.85rem',
                fontWeight: activeTab === tab.id ? 650 : 500,
                color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-tertiary)',
                boxShadow: activeTab === tab.id ? '0 2px 0 0 var(--color-primary)' : 'none',
                cursor: 'pointer',
                transition: 'color var(--transition-fast)'
              }}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
          {headerDate}
        </span>
        <ThemeToggle />
      </header>

      {/* 2. Main Content Tabs */}
      {activeTab === 'dashboard' && (
        <>
          {/* Key Metrics Cards */}
          <DashboardStats stats={stats} monthLabel={currentMonthLabel} />

          {/* Visual Charts Grid */}
          <ChartsView transactions={transactions} categories={categories} />
        </>
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView transactions={transactions} categories={categories} />
      )}

      {activeTab === 'ledger' && (
        <TransactionList
          transactions={transactions}
          categories={categories}
          onSelectTransaction={setSelectedTransaction}
          onOpenAddTransaction={() => setIsAddTransactionOpen(true)}
          onImportTransactions={handleImportTransactions}
          onClearLedger={handleClearLedger}
          onOpenReconcile={() => setIsReconcileOpen(true)}
        />
      )}

      {/* 5. Modals for User Flows */}
      
      {/* Transaction Details Inspector */}
      {selectedTransaction && (
        <TransactionDetailModal
          transaction={selectedTransaction}
          categories={categories}
          onClose={() => setSelectedTransaction(null)}
          onDelete={handleDeleteTransaction}
          onEdit={() => {
            setEditingTransaction(selectedTransaction);
            setSelectedTransaction(null);
          }}
        />
      )}

      {/* Log Transaction Modal Form */}
      {isAddTransactionOpen && (
        <TransactionForm
          categories={categories}
          onAddTransaction={handleAddTransaction}
          onOpenCategoryForm={() => setIsAddCategoryOpen(true)}
          onClose={() => setIsAddTransactionOpen(false)}
          transactions={transactions}
        />
      )}

      {/* Edit Transaction Modal Form */}
      {editingTransaction && (
        <TransactionForm
          categories={categories}
          onAddTransaction={handleAddTransaction}
          onOpenCategoryForm={() => setIsAddCategoryOpen(true)}
          onClose={() => setEditingTransaction(null)}
          transactionToEdit={editingTransaction}
          onUpdateTransaction={handleUpdateTransaction}
          transactions={transactions}
        />
      )}

      {/* Add Custom Category Form */}
      {isAddCategoryOpen && (
        <CategoryForm
          onAddCategory={handleAddCategory}
          onClose={() => setIsAddCategoryOpen(false)}
        />
      )}

      {/* Reconcile Balances Modal Form */}
      {isReconcileOpen && (
        <ReconcileModal
          transactions={transactions}
          onSaveStartingBalances={async (newBalances) => {
            setStartingBalances(newBalances);
            saveStartingBalances(newBalances);
            setIsReconcileOpen(false);
            await saveToLocalDb({ startingBalances: newBalances });
          }}
          onClose={() => setIsReconcileOpen(false)}
        />
      )}

      {/* Footer Branding */}
      <footer style={{ marginTop: 'auto', textAlign: 'center', padding: '1.5rem 0 0 0', borderTop: '1px solid var(--border-color)' }}>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
          FlowState &copy; {new Date().getFullYear()} — a local-first personal expense ledger.
        </p>
      </footer>
    </div>
  );
}

export default App;
