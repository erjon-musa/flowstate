import React, { useState, useMemo } from 'react';
import type { Transaction, Category } from '../utils/types';
import { calculateMonthlyStats } from '../utils/storage';
import { X } from 'lucide-react';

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
  // Prose-friendly month name ("June") — chart labels keep the compact "Jun 26" form
  const monthName = (key: string) => new Date(key + '-02T00:00:00').toLocaleString('en-US', { month: 'long' });

  const monthlyStats = calculateMonthlyStats(transactions);
  // Get last 6 months for graph density
  const last6MonthsStats = monthlyStats.slice(-6);
  const lastMonth = last6MonthsStats[last6MonthsStats.length - 2];
  const currentMonth = last6MonthsStats[last6MonthsStats.length - 1];

  const maxVal = Math.max(
    ...last6MonthsStats.map((s) => Math.max(s.income, s.expense, s.savings || 0)),
    1000 // default minimum height
  );

  const moneyOutBar = 'color-mix(in srgb, var(--text-primary) 22%, transparent)';

  return (
    <>
      <style>{`
        .charts-open-grid { display: grid; grid-template-columns: 1fr; }
        @media (min-width: 768px) {
          .charts-open-grid { grid-template-columns: 1fr 1fr; column-gap: 1.75rem; }
          .charts-open-grid > * + * { border-left: 1px solid var(--border-color); padding-left: 1.75rem; }
        }
      `}</style>

      <div className="charts-open-grid animate-fade-in" style={{ animationDelay: '0.45s' }}>

        {/* Column 1: Cash flow + month-over-month */}
        <div>
          <div className="section">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
              <span className="k-label">The month in motion</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Money in vs. money out, last 6 months</span>
            </div>

            {last6MonthsStats.length === 0 ? (
              <div style={{ minHeight: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Not enough data to map trends.
              </div>
            ) : (
              <div>
                {/* Chart area with gridlines + baseline */}
                <div style={{ position: 'relative', height: '170px' }}>
                  {[25, 50, 75].map((p) => (
                    <div
                      key={p}
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: `${p}%`,
                        height: '1px',
                        background: 'var(--border-color)',
                        opacity: 0.55,
                        pointerEvents: 'none'
                      }}
                    />
                  ))}
                  <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%', gap: '1.25rem', padding: '0 0.25rem', borderBottom: '1px solid var(--border-color)' }}>
                    {last6MonthsStats.map((s) => {
                      const incomeHeight = (s.income / maxVal) * 100;
                      const expenseHeight = (s.expense / maxVal) * 100;

                      return (
                        <div key={s.month} style={{ flex: 1, display: 'flex', gap: '5px', height: '100%', alignItems: 'flex-end', justifyContent: 'center' }}>
                          {/* Money in */}
                          <div
                            style={{
                              width: '12px',
                              height: `${Math.max(4, incomeHeight)}%`,
                              background: 'var(--color-primary)',
                              borderRadius: '3px 3px 0 0',
                              cursor: 'pointer',
                              transition: 'height var(--transition-slow), opacity var(--transition-fast)',
                              opacity: hoveredBar?.month === s.month && hoveredBar?.type === 'income' ? 1 : 0.85
                            }}
                            onMouseEnter={() => setHoveredBar({ month: s.month, type: 'income', value: s.income })}
                            onMouseLeave={() => setHoveredBar(null)}
                          ></div>
                          {/* Money out */}
                          <div
                            style={{
                              width: '12px',
                              height: `${Math.max(4, expenseHeight)}%`,
                              background: moneyOutBar,
                              borderRadius: '3px 3px 0 0',
                              cursor: 'pointer',
                              transition: 'height var(--transition-slow), opacity var(--transition-fast)',
                              opacity: hoveredBar?.month === s.month && hoveredBar?.type === 'expense' ? 1 : 0.85
                            }}
                            onMouseEnter={() => setHoveredBar({ month: s.month, type: 'expense', value: s.expense })}
                            onMouseLeave={() => setHoveredBar(null)}
                          ></div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Month labels */}
                <div style={{ display: 'flex', gap: '1.25rem', padding: '0 0.25rem', marginTop: '0.45rem' }}>
                  {last6MonthsStats.map((s) => (
                    <span key={s.month} style={{ flex: 1, textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 500 }}>
                      {s.month}
                    </span>
                  ))}
                </div>

                {/* Legend + hover readout */}
                <div className="flex-between" style={{ marginTop: '0.75rem', minHeight: '22px', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div className="flex-row" style={{ gap: '1.1rem' }}>
                    <span className="flex-row" style={{ gap: '0.4rem', fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: 'var(--color-primary)', flexShrink: 0 }}></span>
                      Money in
                    </span>
                    <span className="flex-row" style={{ gap: '0.4rem', fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: moneyOutBar, flexShrink: 0 }}></span>
                      Money out
                    </span>
                  </div>
                  {hoveredBar && (
                    <p className="flex-row" style={{ fontSize: '0.78rem', margin: 0, gap: '0.45rem', color: 'var(--text-secondary)' }}>
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '2px',
                          flexShrink: 0,
                          background: hoveredBar.type === 'expense' ? moneyOutBar : 'var(--color-primary)'
                        }}
                      ></span>
                      <span>
                        {hoveredBar.type === 'income' ? 'Money in' : hoveredBar.type === 'savings' ? 'Savings deposit' : 'Money out'} · {hoveredBar.month}
                      </span>
                      <span className="money" style={{ color: 'var(--text-primary)' }}>{formatCurrency(hoveredBar.value)}</span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Month-over-month performance */}
          <div className="section">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
              <span className="k-label">Month-over-month</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>How this month compares</span>
            </div>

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
                <div>
                  {/* Inline stat band */}
                  <div className="band">
                    <div>
                      <span className="k-label">Burn vs {monthName(lastMonth.key)}</span>
                      <div style={{ margin: '4px 0 2px' }}>
                        <span
                          className="money"
                          style={{
                            fontSize: '1rem',
                            color: currentMonth.expense > lastMonth.expense ? 'var(--color-expense)' : 'var(--color-income)'
                          }}
                        >
                          {currentMonth.expense > lastMonth.expense ? '▲' : '▼'} {((Math.abs(currentMonth.expense - lastMonth.expense) / (lastMonth.expense || 1)) * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', margin: 0 }}>
                        {formatCurrency(currentMonth.expense)} MTD vs {formatCurrency(lastMonth.expense)} in {monthName(lastMonth.key)}
                      </p>
                    </div>

                    <div>
                      <span className="k-label">Cash saved</span>
                      <div style={{ margin: '4px 0 2px' }}>
                        <span className="money" style={{ fontSize: '1rem' }}>
                          {formatCurrency(currentMonth.savings || 0)}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', margin: 0 }}>
                        Savings rate {((currentMonth.savings || 0) / (currentMonth.income || 1) * 100).toFixed(0)}% this month
                      </p>
                    </div>

                    <div>
                      <span className="k-label">Pace · day 1–{compareDay}</span>
                      <div style={{ margin: '4px 0 2px' }}>
                        <span className="money" style={{ fontSize: '1rem' }}>
                          {formatCurrency(currentMonthMTDTotal)}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', margin: 0 }}>
                        vs {formatCurrency(lastMonthMTDTotal)} in {monthName(lastMonth.key)}
                      </p>
                    </div>
                  </div>

                  {/* Pace slider row */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.5rem' }}>
                    <div className="flex-between">
                      <span className="k-label">Compare through day</span>
                      <span className="money" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{compareDay}/31</span>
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

                    <p style={{ fontSize: '0.75rem', margin: 0, fontWeight: 500 }}>
                      {currentMonthMTDTotal === lastMonthMTDTotal ? (
                        <span style={{ color: 'var(--text-secondary)' }}>Pace is identical through day {compareDay}.</span>
                      ) : currentMonthMTDTotal > lastMonthMTDTotal ? (
                        <span style={{ color: 'var(--color-expense)' }}>
                          ▲ Spending pace is <strong>{pacePct.toFixed(0)}% faster</strong> than {monthName(lastMonth.key)} at this point
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-income)' }}>
                          ▼ Spending pace is <strong>{pacePct.toFixed(0)}% slower</strong> than {monthName(lastMonth.key)} at this point
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Coach band */}
                  <div
                    style={{
                      marginTop: '1rem',
                      padding: '0.85rem 1rem 0.95rem',
                      borderRadius: '10px',
                      background: 'color-mix(in srgb, var(--color-primary) 6%, transparent)',
                      borderTop: '1px solid color-mix(in srgb, var(--color-primary) 20%, transparent)'
                    }}
                  >
                    <span className="k-label" style={{ color: 'var(--color-primary)' }}>Coach</span>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {(() => {
                        if (currentMonthMTDTotal < lastMonthMTDTotal) {
                          return `Trending well — ${formatCurrency(paceDiff)} less spent than ${monthName(lastMonth.key)} through day ${compareDay}.`;
                        } else if (currentMonthMTDTotal > lastMonthMTDTotal) {
                          return `${monthName(currentMonth.key)} is running ${formatCurrency(Math.abs(paceDiff))} over ${monthName(lastMonth.key)} through day ${compareDay} — worth a look at discretionary spend.`;
                        } else {
                          return `Dead even with ${monthName(lastMonth.key)} through day ${compareDay}.`;
                        }
                      })()}
                    </p>
                  </div>
                </div>
              );
            })() : (
              <div style={{ minHeight: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Awaiting additional month data to run comparisons.
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Expense category breakdown */}
        <div className="section">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
            <span className="k-label">Where the month went</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Net spend by category this month</span>
          </div>

          {totalExpense === 0 ? (
            <div style={{ minHeight: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              No expenses logged yet. Add purchases to build graph.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>

              {/* Top part: Centered SVG Donut Circle */}
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', padding: '0.5rem 0' }}>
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
                        // Render-side gap between segments: shorten each dash slightly so the
                        // hairline track shows through as a separator. Computation untouched.
                        const segLen = (slice.percentage * circumference) / 100;
                        const segGap = Math.min(2.5, segLen * 0.5);

                        return (
                          <circle
                            key={slice.id}
                            cx="120"
                            cy="120"
                            r={radius}
                            fill="none"
                            stroke={slice.color}
                            strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                            strokeDasharray={`${Math.max(0.75, segLen - segGap)} ${circumference}`}
                            strokeDashoffset={slice.dashOffset}
                            strokeLinecap="butt"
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
                            y="102"
                            textAnchor="middle"
                            style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              fill: hoveredData.color,
                              textTransform: 'uppercase',
                              letterSpacing: '0.08em'
                            }}
                          >
                            {hoveredData.name.length > 15 ? hoveredData.name.slice(0, 15) + '...' : hoveredData.name}
                          </text>
                          <text
                            x="120"
                            y="126"
                            textAnchor="middle"
                            className="money"
                            style={{
                              fontSize: '16px',
                              fontWeight: 600,
                              fill: 'var(--text-primary)'
                            }}
                          >
                            {formatCurrency(hoveredData.value)}
                          </text>
                          <text
                            x="120"
                            y="146"
                            textAnchor="middle"
                            style={{
                              fontSize: '11px',
                              fontWeight: 500,
                              fill: 'var(--text-tertiary)'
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
                          y="118"
                          textAnchor="middle"
                          className="money"
                          style={{
                            fontSize: '16px',
                            fontWeight: 600,
                            fill: 'var(--text-primary)'
                          }}
                        >
                          {formatCurrency(totalExpense)}
                        </text>
                        <text
                          x="120"
                          y="136"
                          textAnchor="middle"
                          style={{
                            fontSize: '10px',
                            fontWeight: 600,
                            fill: 'var(--text-tertiary)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.1em'
                          }}
                        >
                          Total out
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
                  gap: '0.6rem',
                  maxHeight: '260px',
                  overflowY: 'auto',
                  paddingRight: '0.25rem'
                }}
              >
                <span className="k-label" style={{ marginBottom: '0.25rem' }}>
                  Spending by category
                </span>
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
                        background: isHovered ? 'var(--bg-card-hover)' : 'transparent',
                        transition: 'background var(--transition-fast)',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={() => setHoveredSlice(slice.id)}
                      onMouseLeave={() => setHoveredSlice(null)}
                    >
                      <div className="flex-between">
                        <div className="flex-row" style={{ gap: '0.5rem', minWidth: 0 }}>
                          <span style={{ width: '8px', height: '8px', background: slice.color, borderRadius: '2px', flexShrink: 0 }}></span>
                          <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {slice.name}
                          </span>
                        </div>
                        <span style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                          <span className="money" style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                            {formatCurrency(slice.value)}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginLeft: '0.4rem' }}>
                            {slice.percentage.toFixed(0)}%
                          </span>
                        </span>
                      </div>

                      {/* Small visual bar indicator */}
                      <div style={{ height: '4px', background: 'var(--border-color)', borderRadius: '2px', overflow: 'hidden', width: '100%', margin: '2px 0' }}>
                        <div style={{ height: '100%', width: `${slice.percentage}%`, background: slice.color, borderRadius: '2px' }} />
                      </div>

                      {/* Top Transaction Subtitle */}
                      {slice.topTxTitle && (
                        <span style={{ fontSize: '0.725rem', color: 'var(--text-tertiary)', marginLeft: '16px', fontWeight: 500 }}>
                          Top purchase: <strong>{slice.topTxTitle}</strong> ({formatCurrency(slice.topTxAmount)})
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>
          )}
        </div>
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
            className="modal-overlay"
            onClick={() => setSelectedCategory(null)}
          >
            <div
              className="modal-content"
              style={{
                maxWidth: '520px',
                padding: 0,
                overflow: 'hidden'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                style={{
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border-color)'
                }}
              >
                <div>
                  <div className="flex-row" style={{ gap: '0.5rem' }}>
                    <span style={{ width: '8px', height: '8px', background: catColor, borderRadius: '2px', flexShrink: 0 }}></span>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                      {catName} Log
                    </h3>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                    Total spent: <strong className="money">{formatCurrency(catTotal)}</strong> this month
                  </span>
                </div>
                <button
                  onClick={() => setSelectedCategory(null)}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    width: '30px',
                    height: '30px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    transition: 'color 0.2s, border-color 0.2s',
                    flexShrink: 0
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Transactions List */}
              <div style={{ padding: '1.25rem 1.5rem', maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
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
                            borderRadius: '10px',
                            background: 'var(--bg-input)',
                            border: isExpanded ? `1px solid ${catColor}` : '1px solid var(--border-color)',
                            cursor: hasNotes ? 'pointer' : 'default',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div className="flex-between">
                            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {t.title}
                            </span>
                            <span
                              className="money"
                              style={{
                                fontSize: '0.9rem',
                                color: t.type === 'income' ? 'var(--color-income)' : 'var(--color-expense)'
                              }}
                            >
                              {t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('en-CA', { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                          <div className="flex-between" style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                            <span>{new Date(t.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            {hasNotes && !isExpanded && (
                              <span style={{ fontStyle: 'italic', maxWidth: '60%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {t.details}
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
                                background: 'color-mix(in srgb, var(--text-primary) 5%, transparent)',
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
                                  This transaction offsets the expenses in this category.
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
              <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => setSelectedCategory(null)}
                  style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
                >
                  Close Log
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </>
  );
};
