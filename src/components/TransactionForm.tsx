import React, { useState, useEffect } from 'react';
import type { Category, Transaction } from '../utils/types';
import { Plus, X } from 'lucide-react';

interface TransactionFormProps {
  categories: Category[];
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  onOpenCategoryForm: () => void;
  onClose: () => void;
  transactionToEdit?: Transaction | null;
  onUpdateTransaction?: (transaction: Transaction) => void;
  transactions?: Transaction[];
}

export const TransactionForm: React.FC<TransactionFormProps> = ({
  categories,
  onAddTransaction,
  onOpenCategoryForm,
  onClose,
  transactionToEdit = null,
  onUpdateTransaction,
  transactions = []
}) => {
  const [title, setTitle] = useState(transactionToEdit?.title || '');
  const [type, setType] = useState<'income' | 'expense' | 'savings'>(transactionToEdit?.type || 'expense');
  const [amount, setAmount] = useState(transactionToEdit ? String(transactionToEdit.amount) : '');
  const [categoryId, setCategoryId] = useState(transactionToEdit?.categoryId || '');
  const [date, setDate] = useState(transactionToEdit?.date || '');
  const [details, setDetails] = useState(transactionToEdit?.details || '');

  // Extract unique past transaction titles for autocomplete suggestions
  const titleSuggestions = React.useMemo(() => {
    if (!transactions) return [];
    const titles = transactions.map((t) => t.title.trim());
    return Array.from(new Set(titles)).filter((title) => title.length > 0);
  }, [transactions]);

  // Handle title input changes with smart category and type auto-fill
  const handleTitleChange = (val: string) => {
    setTitle(val);

    if (!transactionToEdit && val.trim() && transactions.length > 0) {
      // Find the most recent transaction matching this title
      const match = transactions.find(
        (t) => t.title.trim().toLowerCase() === val.trim().toLowerCase()
      );
      if (match) {
        setCategoryId(match.categoryId);
        setType(match.type);
      }
    }
  };

  // Default date to local YYYY-MM-DD
  useEffect(() => {
    if (!transactionToEdit) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      setDate(`${yyyy}-${mm}-${dd}`);
    }
  }, [transactionToEdit]);

  // Filter categories by type prefix if needed, or show appropriate selection.
  // Standard setup: category filter or selection.
  useEffect(() => {
    // Select first category as default if list changes and we are NOT editing
    if (!transactionToEdit && categories.length > 0) {
      // Find a category matching the type if possible, otherwise default to first
      const defaultCat = categories.find(c => {
        if (type === 'income') return c.id === 'cat-salary';
        if (type === 'savings') return c.id === 'cat-savings';
        return c.id !== 'cat-salary' && c.id !== 'cat-savings';
      }) || categories[0];
      setCategoryId(defaultCat.id);
    }
  }, [categories, type, transactionToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Secondary JS validation safety
    if (!title.trim() || !amount || Number(amount) <= 0 || !categoryId || !date) {
      return;
    }

    if (transactionToEdit && onUpdateTransaction) {
      onUpdateTransaction({
        id: transactionToEdit.id,
        title: title.trim(),
        type,
        amount: Number(amount),
        categoryId,
        date,
        details: details.trim()
      });
    } else {
      onAddTransaction({
        title: title.trim(),
        type,
        amount: Number(amount),
        categoryId,
        date,
        details: details.trim()
      });
    }

    // Reset Form
    setTitle('');
    setAmount('');
    setDetails('');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-labelledby="form-title" aria-modal="true">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex-between" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <h2 id="form-title" style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem' }}>
            {transactionToEdit ? 'Edit Purchase Details' : 'Log New Transaction'}
          </h2>
          <button className="btn btn-text" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate={false}>
          {/* Segmented Type Control */}
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label style={{ marginBottom: '0.5rem' }}>Transaction Flow</label>
            <div
              style={{
                display: 'flex',
                background: 'var(--bg-input)',
                padding: '0.25rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color)'
              }}
            >
              <button
                type="button"
                style={{
                  flex: 1,
                  padding: '0.6rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: type === 'expense' ? 'var(--color-danger)' : 'transparent',
                  color: type === 'expense' ? 'white' : 'var(--text-secondary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                  transition: 'all var(--transition-fast)'
                }}
                onClick={() => setType('expense')}
              >
                Money Out (Expense)
              </button>
              <button
                type="button"
                style={{
                  flex: 1,
                  padding: '0.6rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: type === 'income' ? 'var(--color-income)' : 'transparent',
                  color: type === 'income' ? 'white' : 'var(--text-secondary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                  transition: 'all var(--transition-fast)'
                }}
                onClick={() => setType('income')}
              >
                Money In (Income)
              </button>
              <button
                type="button"
                style={{
                  flex: 1,
                  padding: '0.6rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: type === 'savings' ? 'var(--color-primary)' : 'transparent',
                  color: type === 'savings' ? 'white' : 'var(--text-secondary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                  transition: 'all var(--transition-fast)'
                }}
                onClick={() => setType('savings')}
              >
                To Savings (Transfer)
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="form-group">
            <label htmlFor="tx-title">Transaction Title</label>
            <input
              type="text"
              id="tx-title"
              className="form-input"
              placeholder="e.g., Presto Card Reload, Grocery at Loblaws"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
              aria-describedby="title-error"
              list="title-suggestions"
              autoComplete="off"
            />
            <datalist id="title-suggestions">
              {titleSuggestions.map((sug) => (
                <option key={sug} value={sug} />
              ))}
            </datalist>
            <span id="title-error" className="error-message">Please enter a valid descriptive title.</span>
          </div>

          <div className="grid-2">
            {/* Amount */}
            <div className="form-group">
              <label htmlFor="tx-amount">Amount (CAD)</label>
              <input
                type="text"
                inputMode="decimal"
                id="tx-amount"
                className="form-input"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
                    setAmount(val);
                  }
                }}
                required
                aria-describedby="amount-error"
              />
              <span id="amount-error" className="error-message">Must be a positive value (&gt; 0).</span>
            </div>

            {/* Date */}
            <div className="form-group">
              <label htmlFor="tx-date">Date</label>
              <input
                type="date"
                id="tx-date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                aria-describedby="date-error"
              />
              <span id="date-error" className="error-message">Please select a calendar date.</span>
            </div>
          </div>

          {/* Category Dropdown */}
          <div className="form-group">
            <div className="flex-between" style={{ alignItems: 'baseline' }}>
              <label htmlFor="tx-category">Category</label>
              <button
                type="button"
                className="btn btn-text flex-row"
                onClick={onOpenCategoryForm}
                style={{ fontSize: '0.75rem', padding: 0, color: 'var(--color-primary)' }}
              >
                <Plus size={12} />
                New Category
              </button>
            </div>
            <select
              id="tx-category"
              className="form-input"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
              style={{ appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%236b7280\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1rem' }}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          {/* Details / Big Summary */}
          <div className="form-group">
            <label htmlFor="tx-details">Big Details (Detailed summary of purchase)</label>
            <textarea
              id="tx-details"
              className="form-input"
              placeholder="Explain exactly what was bought, why, and any specific details (e.g. 'JBL speaker bought on sale, Rogers mobile plan reload split with roommate, bi-weekly salary installment'..."
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              style={{ resize: 'vertical', minHeight: '80px' }}
            ></textarea>
          </div>

          {/* Submit */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {transactionToEdit ? 'Save Changes' : 'Log Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
