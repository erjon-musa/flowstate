import React, { useState, useMemo } from 'react';
import type { Transaction, Category } from '../utils/types';
import { calculateMonthlyStats } from '../utils/storage';
import { Info, TrendingUp, TrendingDown, X } from 'lucide-react';

interface ChartsViewProps {
  transactions: Transaction[];
  categories: Category[];
}

export const ChartsView: React.FC<ChartsViewProps> = ({ transactions, categories }) => {
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [hoveredBar, setHoveredBar] = useState<{ month: string; type: 'income' | 'expense' | 'savings'; value: number } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  const [compareDay, setCompareDay] = useState<number>(() => {
    const now = new Date();
    return Math.min(31, Math.max(1, now.getDate()));
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Find the latest transaction month (current active month) for the donut chart breakdown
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

  // Donut SVG Parameters (Scaled up for a large, premium visualization)
  const radius = 90;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius; // ~565.48

  // Group and net spending by category for the current month for the Donut Chart breakdown
  const categoryData = useMemo(() => {
    const currentMonthTx = transactions.filter((t) => t.date && t.date.startsWith(currentMonthKey));

    const expenseMap: { [key: string]: number } = {};
    const repaymentMap: { [key: string]: number } = {};

    currentMonthTx.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.categoryId === 'cat-salary' || t.categoryId === 'cat-savings') return;

      if (t.type === 'expense') {
        expenseMap[t.categoryId] = (expenseMap[t.categoryId] || 0) + amount;
      } else if (t.type === 'income') {
        repaymentMap[t.categoryId] = (repaymentMap[t.categoryId] || 0) + amount;
      }
    });

    const rawDataList = categories
      .map((cat) => {
        const exp = expenseMap[cat.id] || 0;
        const rep = repaymentMap[cat.id] || 0;
        const netVal = exp - rep;

        if (netVal <= 0) return null;

        const catExpenses = currentMonthTx.filter((t) => t.categoryId === cat.id && t.type === 'expense');
        const topTx = catExpenses.reduce((max, t) => (t.amount > max.amount ? t : max), catExpenses[0]);

        return {
          id: cat.id,
          name: cat.name,
          color: cat.color,
          value: netVal,
          topTxTitle: topTx ? topTx.title : '',
          topTxAmount: topTx ? topTx.amount : 0
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const totalNetExpense = rawDataList.reduce((sum, item) => sum + item.value, 0);

    const rawDataSorted = rawDataList
      .map((item) => ({
        ...item,
        percentage: totalNetExpense > 0 ? (item.value / totalNetExpense) * 100 : 0
      }))
      .sort((a, b) => b.value - a.value);

    let accumulatedPercent = 0;
    return rawDataSorted.map((slice) => {
      const offset = -((accumulatedPercent * circumference) / 100);
      accumulatedPercent += slice.percentage;
      return {
        ...slice,
        dashOffset: offset,
        dashArray: `${(slice.percentage * circumference) / 100} ${circumference}`
      };
    });
  }, [categories, transactions, currentMonthKey, circumference]);

  const totalExpense = useMemo(() => {
    return categoryData.reduce((sum, item) => sum + item.value, 0);
  }, [categoryData]);

  // ----------------------------------------
  // MONTHLY TREND CHART CALCULATIONS
  // ----------------------------------------
  const monthlyStats = calculateMonthlyStats(transactions);
  // Get last 6 months for graph density
  const last6MonthsStats = monthlyStats.slice(-6);
  const lastMonth = last6MonthsStats[last6MonthsStats.length - 2];
  const currentMonth = last6MonthsStats[last6MonthsStats.length - 1];
  
  const maxVal = Math.max(
    ...last6MonthsStats.map((s) => Math.max(s.income, s.expense, s.savings || 0)),
    1000 // default minimum height
  );

  return (
    <div className="grid-2 animate-fade-in" style={{ animationDelay: '0.45s', gap: '1.25rem' }}>
      
      {/* 1. Monthly Trends Card */}
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: '340px' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>Monthly Cash Flow</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Comparing money in vs. money out</p>
        </div>

        {last6MonthsStats.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Not enough data to map trends.
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative' }}>
            {/* Chart Area */}
            <div style={{ height: '180px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '1rem 0.5rem 0.5rem 0.5rem', borderBottom: '1px solid var(--border-color)', gap: '1.5rem' }}>
              {last6MonthsStats.map((s) => {
                const incomeHeight = (s.income / maxVal) * 100;
                const expenseHeight = (s.expense / maxVal) * 100;
                const savingsHeight = ((s.savings || 0) / maxVal) * 100;

                return (
                  <div key={s.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'flex-end', alignItems: 'center', position: 'relative' }}>
                    {/* Columns grid */}
                    <div style={{ display: 'flex', width: '100%', gap: '4px', height: '100%', alignItems: 'flex-end', justifyContent: 'center' }}>
                      {/* Income Bar (Green) */}
                      <div
                        style={{
                          width: '16px',
                          height: `${Math.max(4, incomeHeight)}%`,
                          background: 'var(--color-income)',
                          borderRadius: '3px 3px 0 0',
                          cursor: 'pointer',
                          transition: 'height var(--transition-slow), opacity var(--transition-fast)',
                          opacity: hoveredBar?.month === s.month && hoveredBar?.type === 'income' ? 1 : 0.85
                        }}
                        onMouseEnter={() => setHoveredBar({ month: s.month, type: 'income', value: s.income })}
                        onMouseLeave={() => setHoveredBar(null)}
                      ></div>
                      {/* Expense Bar (Red) */}
                      <div
                        style={{
                          width: '16px',
                          height: `${Math.max(4, expenseHeight)}%`,
                          background: 'var(--color-expense)',
                          borderRadius: '3px 3px 0 0',
                          cursor: 'pointer',
                          transition: 'height var(--transition-slow), opacity var(--transition-fast)',
                          opacity: hoveredBar?.month === s.month && hoveredBar?.type === 'expense' ? 1 : 0.85
                        }}
                        onMouseEnter={() => setHoveredBar({ month: s.month, type: 'expense', value: s.expense })}
                        onMouseLeave={() => setHoveredBar(null)}
                      ></div>
                      {/* Savings Bar (Blue) */}
                      <div
                        style={{
                          width: '16px',
                          height: `${Math.max(4, savingsHeight)}%`,
                          background: 'var(--color-primary)',
                          borderRadius: '3px 3px 0 0',
                          cursor: 'pointer',
                          transition: 'height var(--transition-slow), opacity var(--transition-fast)',
                          opacity: hoveredBar?.month === s.month && hoveredBar?.type === 'savings' ? 1 : 0.85
                        }}
                        onMouseEnter={() => setHoveredBar({ month: s.month, type: 'savings', value: s.savings || 0 })}
                        onMouseLeave={() => setHoveredBar(null)}
                      ></div>
                    </div>

                    {/* Month Label */}
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem', fontWeight: 500 }}>
                      {s.month}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Custom Tooltip Info Box */}
            <div style={{ minHeight: '44px', marginTop: '0.75rem', padding: '0.5rem', borderRadius: '8px', background: 'var(--bg-input)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' }}>
              {hoveredBar ? (
                <p style={{ fontSize: '0.825rem', fontWeight: 500, color: 'var(--text-primary)' }} className="flex-row">
                  {hoveredBar.type === 'income' ? (
                    <TrendingUp size={14} style={{ color: 'var(--color-income)' }} />
                  ) : hoveredBar.type === 'savings' ? (
                    <TrendingUp size={14} style={{ color: 'var(--color-primary)' }} />
                  ) : (
                    <TrendingDown size={14} style={{ color: 'var(--color-expense)' }} />
                  )}
                  <span style={{ 
                    textTransform: 'capitalize', 
                     color: hoveredBar.type === 'income' 
                       ? 'var(--color-income)' 
                       : hoveredBar.type === 'savings'
                         ? 'var(--color-primary)'
                         : 'var(--color-expense)' 
                  }}>
                    {hoveredBar.type === 'savings' ? 'savings deposit' : hoveredBar.type}:
                  </span>
                  <strong>{formatCurrency(hoveredBar.value)}</strong> in {hoveredBar.month}
                </p>
              ) : (
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }} className="flex-row">
                  <Info size={12} /> Hover over bars to see monthly cash flows (Green = In, Red = Out, Blue = Saved).
                </p>
              )}
            </div>

            {/* MoM Performance Comparison Grid */}
            <div 
              style={{ 
                marginTop: '1.25rem', 
                borderTop: '1px solid var(--border-color)', 
                paddingTop: '1.25rem', 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '1rem',
                flexGrow: 1
              }}
            >
              <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                Month-Over-Month Performance
              </h4>

              {lastMonth && currentMonth ? (() => {
                // Filter and calculate totals up to compareDay with category netting
                const lastMonthTx = transactions
                  .filter((t) => t.date && t.date.startsWith(lastMonth.key))
                  .filter((t) => Number(t.date.split('-')[2]) <= compareDay);
                
                const lastExpenseMap: { [catId: string]: number } = {};
                const lastRepaymentMap: { [catId: string]: number } = {};
                lastMonthTx.forEach((t) => {
                  const amount = Number(t.amount) || 0;
                  if (t.categoryId === 'cat-salary' || t.categoryId === 'cat-savings') return;
                  if (t.type === 'expense') {
                    lastExpenseMap[t.categoryId] = (lastExpenseMap[t.categoryId] || 0) + amount;
                  } else if (t.type === 'income') {
                    lastRepaymentMap[t.categoryId] = (lastRepaymentMap[t.categoryId] || 0) + amount;
                  }
                });
                const lastCatIds = Array.from(new Set([...Object.keys(lastExpenseMap), ...Object.keys(lastRepaymentMap)]));
                const lastMonthMTDTotal = lastCatIds.reduce((sum, id) => sum + Math.max(0, (lastExpenseMap[id] || 0) - (lastRepaymentMap[id] || 0)), 0);

                const currentMonthTx = transactions
                  .filter((t) => t.date && t.date.startsWith(currentMonth.key))
                  .filter((t) => Number(t.date.split('-')[2]) <= compareDay);

                const curExpenseMap: { [catId: string]: number } = {};
                const curRepaymentMap: { [catId: string]: number } = {};
                currentMonthTx.forEach((t) => {
                  const amount = Number(t.amount) || 0;
                  if (t.categoryId === 'cat-salary' || t.categoryId === 'cat-savings') return;
                  if (t.type === 'expense') {
                    curExpenseMap[t.categoryId] = (curExpenseMap[t.categoryId] || 0) + amount;
                  } else if (t.type === 'income') {
                    curRepaymentMap[t.categoryId] = (curRepaymentMap[t.categoryId] || 0) + amount;
                  }
                });
                const curCatIds = Array.from(new Set([...Object.keys(curExpenseMap), ...Object.keys(curRepaymentMap)]));
                const currentMonthMTDTotal = curCatIds.reduce((sum, id) => sum + Math.max(0, (curExpenseMap[id] || 0) - (curRepaymentMap[id] || 0)), 0);

                const paceDiff = lastMonthMTDTotal - currentMonthMTDTotal;
                const pacePct = lastMonthMTDTotal > 0 ? (Math.abs(paceDiff) / lastMonthMTDTotal) * 100 : 0;

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flexGrow: 1, justifyContent: 'space-between' }}>
                    <div className="grid-2" style={{ gap: '0.75rem' }}>
                      {/* Burn Comparison Card */}
                      <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                        <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600 }}>
                          Burn Comparison (Full)
                        </span>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', margin: '4px 0' }}>
                          <span style={{ fontSize: '1rem', fontWeight: 700, color: currentMonth.expense > lastMonth.expense ? 'var(--color-danger)' : 'var(--color-income)' }}>
                            {currentMonth.expense > lastMonth.expense ? '▲' : '▼'} {((Math.abs(currentMonth.expense - lastMonth.expense) / (lastMonth.expense || 1)) * 100).toFixed(0)}%
                          </span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>vs last month</span>
                        </div>
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', margin: 0 }}>
                          Spent {formatCurrency(currentMonth.expense)} MTD vs {formatCurrency(lastMonth.expense)} in {lastMonth.month}
                        </p>
                      </div>

                      {/* Net Savings Delta Card */}
                      <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                        <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600 }}>
                          Cash Saved Delta
                        </span>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', margin: '4px 0' }}>
                          <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-income)' }}>
                            {formatCurrency(currentMonth.savings || 0)}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>deposited</span>
                        </div>
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', margin: 0 }}>
                          Savings Rate: <strong>{((currentMonth.savings || 0) / (currentMonth.income || 1) * 100).toFixed(0)}%</strong> this month
                        </p>
                      </div>
                    </div>

                    {/* Day-of-Month Normalized Compare Card */}
                    <div 
                      style={{ 
                        padding: '0.75rem', 
                        borderRadius: '12px', 
                        background: 'var(--bg-input)', 
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem'
                      }}
                    >
                      <div className="flex-between">
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                          Pace Match (Up to Day {compareDay})
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          Adjust Day: {compareDay}/31
                        </span>
                      </div>
                      
                      <input 
                        type="range" 
                        min="1" 
                        max="31" 
                        value={compareDay} 
                        onChange={(e) => setCompareDay(Number(e.target.value))} 
                        style={{ 
                          width: '100%', 
                          accentColor: 'var(--color-primary)', 
                          cursor: 'pointer',
                          height: '6px',
                          borderRadius: '3px',
                          background: 'var(--border-color)',
                          outline: 'none',
                          margin: '4px 0'
                        }}
                      />

                      <div className="flex-between">
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '0.625rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>
                            {lastMonth.month} (Day 1-{compareDay})
                          </span>
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                            {formatCurrency(lastMonthMTDTotal)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                          <span style={{ fontSize: '0.625rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>
                            {currentMonth.month} (Day 1-{compareDay})
                          </span>
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: currentMonthMTDTotal > lastMonthMTDTotal ? 'var(--color-danger)' : 'var(--color-income)' }}>
                            {formatCurrency(currentMonthMTDTotal)}
                          </span>
                        </div>
                      </div>

                      <div 
                        style={{ 
                          marginTop: '0.25rem', 
                          paddingTop: '0.25rem', 
                          borderTop: '1px dashed var(--border-color)', 
                          fontSize: '0.7rem', 
                          color: 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          justifyContent: 'center',
                          fontWeight: 500
                        }}
                      >
                        {currentMonthMTDTotal === lastMonthMTDTotal ? (
                          <span>Pace is identical up to Day {compareDay}.</span>
                        ) : currentMonthMTDTotal > lastMonthMTDTotal ? (
                          <span style={{ color: 'var(--color-danger)' }}>
                            ⚠️ Pace is <strong>{pacePct.toFixed(0)}% faster</strong> than last month at this point
                          </span>
                        ) : (
                          <span style={{ color: 'var(--color-income)' }}>
                            📉 Pace is <strong>{pacePct.toFixed(0)}% slower</strong> than last month at this point!
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Financial Coach Insight Box */}
                    <div 
                      style={{ 
                        padding: '0.75rem 1rem', 
                        borderRadius: '12px', 
                        background: 'rgba(255, 215, 0, 0.05)', 
                        border: '1px solid rgba(255, 215, 0, 0.2)',
                        display: 'flex',
                        gap: '0.75rem',
                        alignItems: 'flex-start'
                      }}
                    >
                      <span style={{ fontSize: '1.25rem', lineHeight: '1', display: 'block', flexShrink: 0 }}>💡</span>
                      <div>
                        <h5 style={{ margin: '0 0 2px 0', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          FlowState Financial Coach
                        </h5>
                        <p style={{ margin: 0, fontSize: '0.725rem', color: 'var(--text-secondary)', lineHeight: '1.35' }}>
                          {(() => {
                            if (currentMonthMTDTotal < lastMonthMTDTotal) {
                              return `🎉 Rebounding nicely! Comparing Day 1-${compareDay}, you have spent ${formatCurrency(paceDiff)} less in July than June. Rebuilding your savings after post-grad celebrations is on track!`;
                            } else if (currentMonthMTDTotal > lastMonthMTDTotal) {
                              return `💡 July spending up to Day ${compareDay} is ${formatCurrency(Math.abs(paceDiff))} higher than June. Watch those discretionary purchases!`;
                            } else {
                              return `⚖️ July spending is currently tracking neck-and-neck with June at Day ${compareDay}.`;
                            }
                          })()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })() : (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Awaiting additional month data to run comparisons.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Expense Category Breakdown Card */}
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', minHeight: '340px' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>Expense Breakdown</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Distribution of monthly spending by category</p>
        </div>

        {totalExpense === 0 ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            No expenses logged yet. Add purchases to build graph.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
            
            {/* Top part: Centered SVG Donut Circle */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', padding: '1rem 0' }}>
              <div 
                style={{ position: 'relative', width: '240px', height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onMouseLeave={() => setHoveredSlice(null)}
              >
                <svg width="240" height="240" viewBox="0 0 240 240">
                  <g transform="rotate(-90 120 120)">
                    <circle
                      cx="120"
                      cy="120"
                      r={radius}
                      fill="none"
                      stroke="var(--border-color)"
                      strokeWidth={strokeWidth}
                    />
                    {categoryData.map((slice) => {
                      const isHovered = hoveredSlice === slice.id;

                      return (
                        <circle
                          key={slice.id}
                          cx="120"
                          cy="120"
                          r={radius}
                          fill="none"
                          stroke={slice.color}
                          strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                          strokeDasharray={slice.dashArray}
                          strokeDashoffset={slice.dashOffset}
                          strokeLinecap="round"
                          onClick={() => setSelectedCategory(slice.id)}
                          style={{
                            cursor: 'pointer',
                            transition: 'stroke-width 0.2s ease, opacity var(--transition-fast)'
                          }}
                          onMouseEnter={() => setHoveredSlice(slice.id)}
                        />
                      );
                    })}
                  </g>
                  {/* Center text rendering inside the SVG itself to avoid absolute overlay hover bugs */}
                  {hoveredSlice ? (() => {
                    const hoveredData = categoryData.find(c => c.id === hoveredSlice);
                    if (!hoveredData) return null;
                    return (
                      <g pointerEvents="none">
                        <text
                          x="120"
                          y="105"
                          textAnchor="middle"
                          style={{
                            fontSize: '12px',
                            fontWeight: 700,
                            fill: hoveredData.color,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}
                        >
                          {hoveredData.name.length > 15 ? hoveredData.name.slice(0, 15) + '...' : hoveredData.name}
                        </text>
                        <text
                          x="120"
                          y="132"
                          textAnchor="middle"
                          style={{
                            fontSize: '22px',
                            fontWeight: 800,
                            fill: 'var(--text-primary)',
                            fontFamily: 'var(--font-display)'
                          }}
                        >
                          {formatCurrency(hoveredData.value)}
                        </text>
                        <text
                          x="120"
                          y="152"
                          textAnchor="middle"
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            fill: 'var(--text-secondary)'
                          }}
                        >
                          {hoveredData.percentage.toFixed(0)}% of total
                        </text>
                      </g>
                    );
                  })() : (
                    <g pointerEvents="none">
                      <text
                        x="120"
                        y="105"
                        textAnchor="middle"
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          fill: 'var(--text-tertiary)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}
                      >
                        Total Out
                      </text>
                      <text
                        x="120"
                        y="134"
                        textAnchor="middle"
                        style={{
                          fontSize: '24px',
                          fontWeight: 800,
                          fill: 'var(--text-primary)',
                          fontFamily: 'var(--font-display)'
                        }}
                      >
                        {formatCurrency(totalExpense)}
                      </text>
                      <text
                        x="120"
                        y="154"
                        textAnchor="middle"
                        style={{
                          fontSize: '10px',
                          fontWeight: 500,
                          fill: 'var(--text-secondary)'
                        }}
                      >
                        {categoryData.length} categories
                      </text>
                    </g>
                  )}
                </svg>
              </div>
            </div>

            {/* Bottom part: Expanded List of spending by category */}
            <div 
              style={{ 
                borderTop: '1px solid var(--border-color)', 
                paddingTop: '1rem',
                display: 'flex', 
                flexDirection: 'column', 
                gap: '0.75rem',
                maxHeight: '260px',
                overflowY: 'auto',
                paddingRight: '0.25rem'
              }}
            >
              <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.25rem 0' }}>
                Spending By Category
              </h4>
              {categoryData.map((slice) => {
                const isHovered = hoveredSlice === slice.id;
                return (
                  <div
                    key={slice.id}
                    onClick={() => setSelectedCategory(slice.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      padding: '0.4rem 0.5rem',
                      borderRadius: '8px',
                      background: isHovered ? 'var(--bg-input)' : 'transparent',
                      transition: 'background var(--transition-fast)',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={() => setHoveredSlice(slice.id)}
                    onMouseLeave={() => setHoveredSlice(null)}
                  >
                    <div className="flex-between">
                      <div className="flex-row" style={{ gap: '0.5rem', minWidth: 0 }}>
                        <span style={{ width: '8px', height: '8px', background: slice.color, borderRadius: '50%', flexShrink: 0 }}></span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {slice.name}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        {formatCurrency(slice.value)} ({slice.percentage.toFixed(0)}%)
                      </span>
                    </div>
                    
                    {/* Small visual bar indicator */}
                    <div style={{ height: '4px', background: 'var(--border-color)', borderRadius: '2px', overflow: 'hidden', width: '100%', margin: '2px 0' }}>
                      <div style={{ height: '100%', width: `${slice.percentage}%`, background: slice.color, borderRadius: '2px' }} />
                    </div>

                    {/* Top Transaction Subtitle */}
                    {slice.topTxTitle && (
                      <span style={{ fontSize: '0.725rem', color: 'var(--text-tertiary)', marginLeft: '14px', fontWeight: 500 }}>
                        🥇 Top Purchase: <strong>{slice.topTxTitle}</strong> ({formatCurrency(slice.topTxAmount)})
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

          </div>
        )}
      </div>

      {/* Category Detail Drill-down Modal Popup */}
      {selectedCategory && (() => {
        const cat = categories.find(c => c.id === selectedCategory);
        const catName = cat ? cat.name : 'Unknown';
        const catColor = cat ? cat.color : 'var(--text-secondary)';

        const catTransactions = transactions.filter(
          (t) => t.categoryId === selectedCategory && t.date && t.date.startsWith(currentMonthKey)
        );
        const catExpenses = catTransactions.filter((t) => t.type === 'expense');
        const catIncomes = catTransactions.filter((t) => t.type === 'income');
        const catTotal = Math.max(0, catExpenses.reduce((sum, t) => sum + t.amount, 0) - catIncomes.reduce((sum, t) => sum + t.amount, 0));

        return (
          <div 
            className="modal-overlay animate-fade-in"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '1rem'
            }}
            onClick={() => setSelectedCategory(null)}
          >
            <div 
              className="glass-card animate-scale-up"
              style={{
                width: '100%',
                maxWidth: '520px',
                borderRadius: '24px',
                padding: 0,
                overflow: 'hidden',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-glass)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header color band */}
              <div 
                style={{
                  background: `linear-gradient(135deg, ${catColor}, var(--bg-card))`,
                  padding: '1.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border-color)'
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'white', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                    {catName} Log
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.8)', fontWeight: 500 }}>
                    Total Spent: <strong>{formatCurrency(catTotal)}</strong> this month
                  </span>
                </div>
                <button
                  onClick={() => setSelectedCategory(null)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.15)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Transactions List */}
              <div style={{ padding: '1.5rem', maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {catTransactions.length === 0 ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.9rem', padding: '2rem 0', margin: 0 }}>
                    No transactions logged in this category for this month.
                  </p>
                ) : (
                  [...catTransactions]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((t) => {
                      const isExpanded = expandedTxId === t.id;
                      const hasNotes = !!t.details;

                      return (
                        <div 
                          key={t.id} 
                          onClick={() => hasNotes && setExpandedTxId(isExpanded ? null : t.id)}
                          style={{ 
                            display: 'flex', 
                            flexDirection: 'column', 
                            gap: '0.25rem', 
                            padding: '0.75rem', 
                            borderRadius: '12px', 
                            background: 'var(--bg-input)', 
                            border: isExpanded ? `1px solid ${catColor}` : '1px solid var(--border-color)',
                            cursor: hasNotes ? 'pointer' : 'default',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div className="flex-between">
                            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {t.title}
                            </span>
                            <span 
                              style={{ 
                                fontSize: '0.9rem', 
                                fontWeight: 800, 
                                color: t.type === 'income' ? 'var(--color-income)' : 'var(--color-danger)'
                              }}
                            >
                              {t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('en-CA', { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                          <div className="flex-between" style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                            <span>{new Date(t.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            {hasNotes && !isExpanded && (
                              <span style={{ fontStyle: 'italic', maxWidth: '60%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                📝 {t.details}
                              </span>
                            )}
                            {t.type === 'income' && !isExpanded && (
                              <span style={{ fontSize: '0.65rem', color: 'var(--color-income)', fontWeight: 600 }}>
                                [Repayment Offset]
                              </span>
                            )}
                            {hasNotes && isExpanded && (
                              <span style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem', fontWeight: 600 }}>
                                Click to collapse ▵
                              </span>
                            )}
                          </div>
                          {hasNotes && isExpanded && (
                            <div 
                              style={{ 
                                marginTop: '0.5rem', 
                                padding: '0.5rem 0.75rem', 
                                background: 'rgba(0, 0, 0, 0.15)', 
                                borderRadius: '8px', 
                                fontSize: '0.8rem', 
                                color: 'var(--text-primary)',
                                lineHeight: '1.4',
                                borderLeft: `3px solid ${catColor}`,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.5rem'
                              }}
                            >
                              <div style={{ wordBreak: 'break-word' }}>
                                <strong>Notes:</strong> {t.details}
                              </div>
                              {t.type === 'income' && (
                                <div style={{ fontSize: '0.7rem', color: 'var(--color-income)', fontWeight: 600 }}>
                                  💡 This transaction offsets the expenses in this category.
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                )}
              </div>

              {/* Footer Close Actions */}
              <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', background: 'rgba(0,0,0,0.1)' }}>
                <button
                  className="btn"
                  onClick={() => setSelectedCategory(null)}
                  style={{
                    padding: '0.5rem 1.25rem',
                    borderRadius: '10px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: 'var(--color-primary)',
                    color: 'white',
                    border: 'none'
                  }}
                >
                  Close Log
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
};
