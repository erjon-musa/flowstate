import React, { useState, useRef, useEffect } from 'react';
import type { Transaction, Category } from '../utils/types';
import { Search, Plus, Download, Upload, Info, Trash2, Settings, Coins } from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  categories: Category[];
  onSelectTransaction: (transaction: Transaction) => void;
  onOpenAddTransaction: () => void;
  onImportTransactions: (transactions: Transaction[]) => void;
  onClearLedger: () => void;
  onOpenReconcile: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  categories,
  onSelectTransaction,
  onOpenAddTransaction,
  onImportTransactions,
  onClearLedger,
  onOpenReconcile
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleClearLedger = () => {
    if (confirm('This will permanently delete all logged transactions. Are you sure you want to clear your ledger?')) {
      onClearLedger();
    }
  };
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [flowFilter, setFlowFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(val);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-CA', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // CSV Export handler
  const handleExportCSV = () => {
    if (transactions.length === 0) return;

    // Header row
    const headers = ['ID', 'Title', 'Amount', 'Date', 'Type', 'CategoryName', 'Details'];

    const rows = transactions.map((t) => {
      const cat = categories.find((c) => c.id === t.categoryId);
      const catName = cat ? cat.name : 'Unknown';
      // Escape details to prevent CSV breaking
      const cleanDetails = t.details ? t.details.replace(/"/g, '""') : '';
      return [
        t.id,
        `"${t.title.replace(/"/g, '""')}"`,
        t.amount,
        t.date,
        t.type,
        `"${catName}"`,
        `"${cleanDetails}"`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `flowstate_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV Import handler
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      try {
        const lines = text.split('\n');
        if (lines.length < 2) {
          alert('CSV file is empty or formatted incorrectly.');
          return;
        }

        const importedList: Transaction[] = [];

        // Parse CSV fields carefully, ignoring header
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple regex-based CSV splitter to handle quotes
          const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
          if (matches.length < 5) continue;

          const id = matches[0]?.replace(/^"|"$/g, '').trim() || `imported-${Date.now()}-${i}`;
          const title = matches[1]?.replace(/^"|"$/g, '').trim() || 'Imported Transaction';
          const amount = parseFloat(matches[2]?.replace(/^"|"$/g, '').trim()) || 0;
          const date = matches[3]?.replace(/^"|"$/g, '').trim() || new Date().toISOString().slice(0,10);
          const raw = matches[4]?.replace(/^"|"$/g, '').trim();
          const type: Transaction['type'] = raw === 'income' ? 'income' : raw === 'savings' ? 'savings' : 'expense';
          const catName = matches[5]?.replace(/^"|"$/g, '').trim() || 'Other';
          const details = matches[6]?.replace(/^"|"$/g, '').trim() || '';

          // Map category name to category ID
          let matchedCat = categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
          if (!matchedCat) {
            // Find default category depending on flow type
            matchedCat = categories.find(c => type === 'income' ? c.id === 'cat-salary' : c.id !== 'cat-salary') || categories[0];
          }

          importedList.push({
            id,
            title,
            amount,
            date,
            type,
            categoryId: matchedCat.id,
            details
          });
        }

        if (importedList.length > 0) {
          onImportTransactions(importedList);
          alert(`Successfully imported ${importedList.length} transactions!`);
        } else {
          alert('Could not parse any transactions. Make sure the headers match FlowState export.');
        }
      } catch (err) {
        alert('Failed to parse CSV file. Error: ' + (err as Error).message);
      }
    };
    reader.readAsText(file);
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Filter & Sort Logic
  const filteredTransactions = transactions
    .filter((t) => {
      const matchesSearch =
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        (t.details && t.details.toLowerCase().includes(search.toLowerCase()));

      const matchesCategory = categoryFilter === 'all' || t.categoryId === categoryFilter;
      const matchesFlow =
        flowFilter === 'all' ||
        (flowFilter === 'income' && t.type === 'income') ||
        (flowFilter === 'expense' && t.type === 'expense') ||
        (flowFilter === 'savings' && t.type === 'savings');

      return matchesSearch && matchesCategory && matchesFlow;
    })
    .sort((a, b) => {
      if (sortBy === 'date-desc') {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      } else if (sortBy === 'date-asc') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortBy === 'amount-desc') {
        return b.amount - a.amount;
      } else {
        return a.amount - b.amount;
      }
    });

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

      {/* Header: title + entry count */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem' }}>
        <h2 style={{ fontSize: '1.25rem' }}>Ledger</h2>
        <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-tertiary)' }}>
          {filteredTransactions.length} entries
        </span>
      </div>

      {/* Toolbar: search + filters + settings + primary action */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          flexWrap: 'wrap',
          alignItems: 'center',
          width: '100%'
        }}
      >
        {/* Search Input Box */}
        <div style={{ position: 'relative', flex: 1, minWidth: '150px' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Search title/notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem', paddingTop: '0.45rem', paddingBottom: '0.45rem', fontSize: '0.85rem', borderRadius: '8px' }}
          />
        </div>

        {/* Category Dropdown */}
        <select
          className="form-input"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{ width: 'auto', padding: '0.45rem 2rem 0.45rem 0.75rem', fontSize: '0.85rem', borderRadius: '8px', flexShrink: 0, appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%236b7280\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.6rem center', backgroundSize: '0.85rem' }}
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        {/* Flow Dropdown */}
        <select
          className="form-input"
          value={flowFilter}
          onChange={(e) => setFlowFilter(e.target.value)}
          style={{ width: 'auto', padding: '0.45rem 2rem 0.45rem 0.75rem', fontSize: '0.85rem', borderRadius: '8px', flexShrink: 0, appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%236b7280\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.6rem center', backgroundSize: '0.85rem' }}
        >
          <option value="all">All Flows</option>
          <option value="expense">Expenses Only</option>
          <option value="income">Income Only</option>
          <option value="savings">Savings Only</option>
        </select>

        {/* Sort Dropdown */}
        <select
          className="form-input"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          style={{ width: 'auto', padding: '0.45rem 2rem 0.45rem 0.75rem', fontSize: '0.85rem', borderRadius: '8px', flexShrink: 0, appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%236b7280\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.6rem center', backgroundSize: '0.85rem' }}
        >
          <option value="date-desc">Newest First</option>
          <option value="date-asc">Oldest First</option>
          <option value="amount-desc">Highest Amount</option>
          <option value="amount-asc">Lowest Amount</option>
        </select>

        {/* Settings Menu Dropdown Container */}
        <div ref={settingsRef} style={{ position: 'relative', flexShrink: 0 }}>
          <button
            className="btn btn-secondary"
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            title="More Actions"
            style={{ padding: '0.5rem', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Settings size={18} style={{ color: 'var(--text-secondary)' }} />
          </button>

          {isSettingsOpen && (
            <div className="settings-menu">
              <input
                type="file"
                accept=".csv"
                ref={fileInputRef}
                onChange={handleImportCSV}
                style={{ display: 'none' }}
              />
              <button
                className="btn btn-text flex-row"
                onClick={() => {
                  fileInputRef.current?.click();
                  setIsSettingsOpen(false);
                }}
                style={{ justifyContent: 'flex-start', fontSize: '0.85rem', width: '100%', padding: '0.45rem 0.75rem', borderRadius: '8px' }}
              >
                <Upload size={14} />
                Import Backup
              </button>
              <button
                className="btn btn-text flex-row"
                onClick={() => {
                  handleExportCSV();
                  setIsSettingsOpen(false);
                }}
                style={{ justifyContent: 'flex-start', fontSize: '0.85rem', width: '100%', padding: '0.45rem 0.75rem', borderRadius: '8px' }}
              >
                <Download size={14} />
                Export CSV
              </button>
              <button
                className="btn btn-text flex-row"
                onClick={() => {
                  onOpenReconcile();
                  setIsSettingsOpen(false);
                }}
                style={{ justifyContent: 'flex-start', fontSize: '0.85rem', width: '100%', padding: '0.45rem 0.75rem', borderRadius: '8px' }}
              >
                <Coins size={14} />
                Reconcile Balances
              </button>
              <div style={{ height: '1px', background: 'var(--border-color)', margin: '0.2rem 0' }} />
              <button
                className="btn btn-text flex-row"
                onClick={() => {
                  handleClearLedger();
                  setIsSettingsOpen(false);
                }}
                style={{ justifyContent: 'flex-start', fontSize: '0.85rem', width: '100%', padding: '0.45rem 0.75rem', borderRadius: '8px', color: 'var(--color-danger)' }}
              >
                <Trash2 size={14} />
                Clear Ledger
              </button>
            </div>
          )}
        </div>

        {/* Primary Action Button */}
        <button
          className="btn btn-primary flex-row"
          onClick={onOpenAddTransaction}
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', flexShrink: 0 }}
        >
          <Plus size={16} />
          Log Purchase
        </button>
      </div>

      {/* Ledger Entries List */}
      <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '420px', overflowY: 'auto', paddingRight: '0.25rem', borderTop: '1px solid var(--border-color)' }}>
        {filteredTransactions.length === 0 ? (
          <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
            <Info size={32} style={{ color: 'var(--text-tertiary)' }} />
            <p style={{ fontWeight: 500 }}>No entries matching filter parameters.</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Try resetting the search terms or log a new purchase.</p>
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const cat = categories.find((c) => c.id === tx.categoryId);

            return (
              <div
                key={tx.id}
                onClick={() => onSelectTransaction(tx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  minHeight: '48px',
                  padding: '0.35rem 0.25rem',
                  borderBottom: '1px solid var(--border-color)',
                  cursor: 'pointer',
                  transition: 'background var(--transition-fast)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-card-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                {/* Category color dot */}
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '2px',
                    background: cat?.color || 'var(--text-tertiary)',
                    flexShrink: 0,
                    display: 'inline-block'
                  }}
                />

                {/* Title + meta */}
                <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: '0.6rem' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tx.title}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {formatDate(tx.date)} · {cat?.name || 'Uncategorized'}
                  </span>
                </div>

                {/* Notes hint + amount */}
                {tx.details ? (
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 500, flexShrink: 0 }}>
                    Notes
                  </span>
                ) : null}
                <p
                  className="money"
                  style={{
                    fontSize: '0.9rem',
                    textAlign: 'right',
                    flexShrink: 0,
                    color: tx.type === 'income'
                      ? 'var(--color-income)'
                      : tx.type === 'savings'
                        ? 'var(--color-primary)'
                        : 'var(--text-primary)'
                  }}
                >
                  {tx.type === 'income' ? '+' : tx.type === 'savings' ? '→' : '−'}{formatCurrency(tx.amount)}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
