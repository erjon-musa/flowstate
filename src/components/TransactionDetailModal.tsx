import React from 'react';
import type { Transaction, Category } from '../utils/types';
import { X, Calendar, Clipboard, Trash2, Pencil } from 'lucide-react';
import * as Icons from 'lucide-react';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  categories: Category[];
  onClose: () => void;
  onDelete: (id: string) => void;
  onEdit: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  categories,
  onClose,
  onDelete,
  onEdit
}) => {
  if (!transaction) return null;

  const category = categories.find((c) => c.id === transaction.categoryId);
  
  // Dynamically load category icon
  const IconComponent = category && (Icons as any)[category.icon]
    ? (Icons as any)[category.icon]
    : Icons.HelpCircle;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(val);
  };

  const formattedDate = new Date(transaction.date + 'T00:00:00').toLocaleDateString('en-CA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this transaction record?')) {
      onDelete(transaction.id);
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '550px' }}
      >
        {/* Header */}
        <div className="flex-between" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem' }}>
            Transaction Details
          </h2>
          <button className="btn btn-text" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {/* Transaction Title & Status */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '1.5rem' }}>
          <span
            style={{
              alignSelf: 'flex-start',
              padding: '0.25rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              background: transaction.type === 'income' ? 'rgba(46, 175, 96, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: transaction.type === 'income' ? 'var(--color-income)' : 'var(--color-expense)',
              marginBottom: '0.5rem'
            }}
          >
            {transaction.type}
          </span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', lineHeight: 1.2 }}>
            {transaction.title}
          </h1>
          <h3
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              marginTop: '0.5rem',
              fontFamily: 'var(--font-display)',
              color: transaction.type === 'income' ? 'var(--color-income)' : 'var(--color-expense)'
            }}
          >
            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
          </h3>
        </div>

        {/* Structured Metadata */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            background: 'var(--bg-input)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            border: '1px solid var(--border-color)'
          }}
        >
          {/* Category */}
          <div className="flex-row" style={{ gap: '1rem' }}>
            <div
              style={{
                color: category?.color || 'var(--text-secondary)',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '0.5rem',
                borderRadius: '8px',
                display: 'flex'
              }}
            >
              <IconComponent size={18} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 500, textTransform: 'uppercase' }}>
                Category
              </p>
              <p style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {category?.name || 'Uncategorized'}
              </p>
            </div>
          </div>

          {/* Date */}
          <div className="flex-row" style={{ gap: '1rem' }}>
            <div
              style={{
                color: 'var(--color-primary)',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '0.5rem',
                borderRadius: '8px',
                display: 'flex'
              }}
            >
              <Calendar size={18} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 500, textTransform: 'uppercase' }}>
                Transaction Date
              </p>
              <p style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                {formattedDate}
              </p>
            </div>
          </div>
        </div>

        {/* Big Details section */}
        <div style={{ marginBottom: '2rem' }}>
          <div className="flex-row" style={{ gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Clipboard size={16} style={{ color: 'var(--text-secondary)' }} />
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
              Summary & Detailed Logs
            </h4>
          </div>
          <div
            style={{
              background: 'transparent',
              borderLeft: '3px solid var(--color-primary)',
              paddingLeft: '1rem',
              paddingTop: '0.25rem',
              paddingBottom: '0.25rem',
              fontSize: '0.95rem',
              color: 'var(--text-primary)',
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
              fontStyle: 'italic'
            }}
          >
            {transaction.details || 'No detailed log or summary notes provided for this transaction.'}
          </div>
        </div>

        {/* Actions footer */}
        <div className="flex-between" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
          <div className="flex-row" style={{ gap: '0.5rem' }}>
            <button className="btn btn-secondary flex-row" onClick={onEdit} style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}>
              <Pencil size={14} />
              Edit Entry
            </button>
            <button className="btn btn-secondary flex-row" onClick={handleDelete} style={{ padding: '0.6rem 1rem', fontSize: '0.85rem', color: 'var(--color-danger)', borderColor: 'hsla(350, 89%, 60%, 0.2)' }}>
              <Trash2 size={14} style={{ color: 'var(--color-danger)' }} />
              Delete Record
            </button>
          </div>
          <button className="btn btn-secondary" onClick={onClose} style={{ padding: '0.6rem 1.25rem', fontSize: '0.85rem' }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
