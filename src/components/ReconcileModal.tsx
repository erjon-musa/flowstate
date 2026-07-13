import React, { useState, useEffect } from 'react';
import type { Transaction, StartingBalances } from '../utils/types';
import { X, Coins, HelpCircle } from 'lucide-react';

interface ReconcileModalProps {
  transactions: Transaction[];
  onSaveStartingBalances: (balances: StartingBalances) => void;
  onClose: () => void;
}

export const ReconcileModal: React.FC<ReconcileModalProps> = ({
  transactions,
  onSaveStartingBalances,
  onClose
}) => {
  const [currentChecking, setCurrentChecking] = useState('');
  const [currentSavings, setCurrentSavings] = useState('');

  // Prefill inputs with current virtual balances from localStorage configuration
  useEffect(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let totalSavings = 0;

    const data = localStorage.getItem('flowstate_starting_balances');
    const starting = data ? JSON.parse(data) : { checking: 0, savings: 0 };

    transactions.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.type === 'income') {
        totalIncome += amount;
      } else if (t.type === 'expense') {
        totalExpense += amount;
      } else if (t.type === 'savings') {
        totalSavings += amount;
      }
    });

    const currentCheckingCalc = starting.checking + totalIncome - totalExpense - totalSavings;
    const currentSavingsCalc = starting.savings + totalSavings;

    setCurrentChecking(String(currentCheckingCalc));
    setCurrentSavings(String(currentSavingsCalc));
  }, [transactions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const checkingTarget = Number(currentChecking);
    const savingsTarget = Number(currentSavings);

    if (isNaN(checkingTarget) || isNaN(savingsTarget)) {
      alert('Please enter valid numeric values.');
      return;
    }

    // Back-calculate starting balance
    let totalIncome = 0;
    let totalExpense = 0;
    let totalSavings = 0;

    transactions.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.type === 'income') {
        totalIncome += amount;
      } else if (t.type === 'expense') {
        totalExpense += amount;
      } else if (t.type === 'savings') {
        totalSavings += amount;
      }
    });

    const calculatedStartingChecking = checkingTarget - totalIncome + totalExpense + totalSavings;
    const calculatedStartingSavings = savingsTarget - totalSavings;

    onSaveStartingBalances({
      checking: calculatedStartingChecking,
      savings: calculatedStartingSavings
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
        {/* Header */}
        <div className="flex-between" style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          <div className="flex-row" style={{ gap: '0.5rem' }}>
            <Coins size={20} style={{ color: 'var(--color-primary)' }} />
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700 }}>
              Reconcile Accounts
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.25rem', borderRadius: '50%' }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <X size={18} />
          </button>
        </div>

        {/* Explain Card */}
        <div
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            marginBottom: '1.25rem',
            display: 'flex',
            gap: '0.50rem',
            alignItems: 'flex-start'
          }}
        >
          <HelpCircle size={28} style={{ color: 'var(--color-primary)', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>Automatic Starting Balance Adjustment</p>
            <p style={{ lineHeight: 1.4 }}>
              Enter the exact balances in your actual bank accounts **right now**. FlowState will compute your July 1st starting balances automatically so your historical logs align perfectly.
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label htmlFor="current-checking" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Actual Checking Cash (Right Now)
            </label>
            <input
              type="text"
              inputMode="decimal"
              id="current-checking"
              className="form-input"
              value={currentChecking}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || /^-?\d*\.?\d{0,2}$/.test(val)) {
                  setCurrentChecking(val);
                }
              }}
              placeholder="e.g. 1500"
              required
              style={{ marginTop: '0.4rem' }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="current-savings" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Actual Savings Balance (Right Now)
            </label>
            <input
              type="text"
              inputMode="decimal"
              id="current-savings"
              className="form-input"
              value={currentSavings}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || /^-?\d*\.?\d{0,2}$/.test(val)) {
                  setCurrentSavings(val);
                }
              }}
              placeholder="e.g. 8000"
              required
              style={{ marginTop: '0.4rem' }}
            />
          </div>

          {/* Action buttons */}
          <div className="flex-row" style={{ justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              Align Balances
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
