import React from 'react';
import type { DashboardStats as StatsType } from '../utils/types';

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

  const totalPosition = stats.netBalance + stats.totalSavings;
  const netThisMonth = stats.totalIncome - stats.totalExpense;

  return (
    <div className="animate-fade-in" style={{ width: '100%' }}>
      {/* Hero: total position, direct on canvas */}
      <div style={{ padding: '0.5rem 0 1.5rem' }}>
        <p className="k-label">Total position</p>
        <p
          className="money"
          style={{
            fontSize: '2.4rem',
            fontWeight: 600,
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
            marginTop: '0.35rem'
          }}
        >
          {formatCurrency(totalPosition)}
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', marginTop: '0.3rem' }}>
          {formatCurrency(stats.netBalance)} checking · {formatCurrency(stats.totalSavings)} saved
        </p>
      </div>

      {/* Vitals band */}
      <div className="band" style={{ borderTop: '1px solid var(--border-color)' }}>
        <div>
          <p className="k-label">Money in · {monthLabel}</p>
          <p className="money" style={{ fontSize: '1.15rem', marginTop: '0.3rem' }}>
            {formatCurrency(stats.totalIncome)}
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            all inflows
          </p>
        </div>
        <div>
          <p className="k-label">Money out · {monthLabel}</p>
          <p className="money" style={{ fontSize: '1.15rem', marginTop: '0.3rem' }}>
            {formatCurrency(stats.totalExpense)}
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            all outflows
          </p>
        </div>
        <div>
          <p className="k-label">Savings rate</p>
          <p className="money" style={{ fontSize: '1.15rem', marginTop: '0.3rem' }}>
            {stats.savingsRate.toFixed(1)}%
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            of income set aside
          </p>
        </div>
        <div>
          <p className="k-label">Net this month</p>
          <p className="money" style={{ fontSize: '1.15rem', marginTop: '0.3rem' }}>
            {formatCurrency(netThisMonth)}
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            in less out
          </p>
        </div>
      </div>
    </div>
  );
};
