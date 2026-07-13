import React from 'react';
import type { DashboardStats as StatsType } from '../utils/types';
import { ArrowUpRight, ArrowDownRight, Wallet, PiggyBank } from 'lucide-react';

interface DashboardStatsProps {
  stats: StatsType;
  monthLabel?: string;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({ stats, monthLabel = 'This Month' }) => {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(val);
  };

  const isNetPositive = stats.netBalance >= 0;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.25rem',
        width: '100%'
      }}
    >
      {/* Liquid Checking Balance Card */}
      <div className="glass-card flex-between animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Checking & Daily Cash
          </p>
          <h3 style={{ fontSize: '1.8rem', marginTop: '0.5rem', fontFamily: 'var(--font-display)', color: isNetPositive ? 'var(--text-primary)' : 'var(--color-danger)' }}>
            {formatCurrency(stats.netBalance)}
          </h3>
        </div>
        <div
          style={{
            background: isNetPositive ? 'hsla(250, 89%, 65%, 0.15)' : 'hsla(350, 89%, 60%, 0.15)',
            color: isNetPositive ? 'var(--color-primary)' : 'var(--color-danger)',
            padding: '0.75rem',
            borderRadius: '12px'
          }}
        >
          <Wallet size={24} />
        </div>
      </div>

      {/* Savings Account Balance Card */}
      <div className="glass-card flex-between animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Savings Accounts
          </p>
          <h3 style={{ fontSize: '1.8rem', marginTop: '0.5rem', fontFamily: 'var(--font-display)', color: 'var(--color-primary)' }}>
            {formatCurrency(stats.totalSavings)}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem', fontWeight: 500 }}>
            Savings Rate ({monthLabel}): {stats.savingsRate.toFixed(1)}%
          </p>
        </div>
        <div
          style={{
            background: 'rgba(245, 158, 11, 0.15)',
            color: 'var(--color-warning)',
            padding: '0.75rem',
            borderRadius: '12px'
          }}
        >
          <PiggyBank size={24} />
        </div>
      </div>

      {/* Money In Card */}
      <div className="glass-card flex-between animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Money In ({monthLabel})
          </p>
          <h3 style={{ fontSize: '1.8rem', marginTop: '0.5rem', fontFamily: 'var(--font-display)', color: 'var(--color-income)' }}>
            {formatCurrency(stats.totalIncome)}
          </h3>
        </div>
        <div
          style={{
            background: 'rgba(46, 175, 96, 0.15)',
            color: 'var(--color-income)',
            padding: '0.75rem',
            borderRadius: '12px'
          }}
        >
          <ArrowUpRight size={24} />
        </div>
      </div>

      {/* Money Out Card */}
      <div className="glass-card flex-between animate-fade-in" style={{ animationDelay: '0.4s' }}>
        <div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Money Out ({monthLabel})
          </p>
          <h3 style={{ fontSize: '1.8rem', marginTop: '0.5rem', fontFamily: 'var(--font-display)', color: 'var(--color-expense)' }}>
            {formatCurrency(stats.totalExpense)}
          </h3>
        </div>
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.15)',
            color: 'var(--color-expense)',
            padding: '0.75rem',
            borderRadius: '12px'
          }}
        >
          <ArrowDownRight size={24} />
        </div>
      </div>
    </div>
  );
};
