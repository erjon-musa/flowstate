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
import { Wallet2, BarChart2, Home, List } from 'lucide-react';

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

  return (
    <div className="app-container">
      {/* Premium Floating Ambient Glows */}
      <div className="bg-glow blob-1" />
      <div className="bg-glow blob-2" />
      <div className="bg-glow blob-3" />

      {/* 1. Integrated Premium SaaS Header */}
      <header
        className="glass-card flex-between animate-fade-in"
        style={{
          padding: '0.75rem 1.5rem',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-card)',
          boxShadow: 'var(--glow-shadow)',
          marginBottom: '0.5rem'
        }}
      >
        {/* Left Side: Brand Logo */}
        <div className="flex-row" style={{ gap: '0.75rem' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))',
              color: 'white',
              padding: '0.5rem',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px 0 hsla(250, 89%, 65%, 0.25)'
            }}
          >
            <Wallet2 size={20} />
          </div>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.1, margin: 0, letterSpacing: '-0.02em' }}>
              FlowState
            </h1>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 500, display: 'block', letterSpacing: '0.01em' }}>
              Personal Expense Ledger
            </span>
          </div>
        </div>

        {/* Center: Integrated Navigation Tabs (Sleek Segment Control) */}
        <div 
          style={{
            padding: '2px',
            borderRadius: '10px',
            gap: '2px',
            display: 'flex',
            alignItems: 'center',
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)'
          }}
        >
          <button
            onClick={() => setActiveTab('dashboard')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.8rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'dashboard' ? 'var(--color-primary)' : 'transparent',
              color: activeTab === 'dashboard' ? 'white' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            <Home size={14} />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.8rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'analytics' ? 'var(--color-primary)' : 'transparent',
              color: activeTab === 'analytics' ? 'white' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            <BarChart2 size={14} />
            Analytics
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.8rem',
              fontWeight: 600,
              border: 'none',
              background: activeTab === 'ledger' ? 'var(--color-primary)' : 'transparent',
              color: activeTab === 'ledger' ? 'white' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            <List size={14} />
            Ledger
          </button>
        </div>

        {/* Right Side: Theme Controls */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <ThemeToggle />
        </div>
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
          FlowState App &copy; {new Date().getFullYear()}. Crafted for university graduates seeking financial clarity.
        </p>
      </footer>
    </div>
  );
}

export default App;
