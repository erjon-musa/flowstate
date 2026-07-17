import React, { useState, useMemo } from 'react';
import type { Transaction, Category } from '../utils/types';
import { Calendar, X } from 'lucide-react';

interface AnalyticsViewProps {
  transactions: Transaction[];
  categories: Category[];
}

const ESSENTIAL_CATEGORIES = ['cat-transit', 'cat-groceries', 'cat-bills', 'cat-health', 'cat-rent'];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ transactions, categories }) => {
  // 1. Generate available months in the data
  const monthsList = useMemo(() => {
    const months = new Map<string, string>();
    transactions.forEach((t) => {
      if (t.date) {
        const parts = t.date.split('-');
        if (parts.length >= 2) {
          const key = `${parts[0]}-${parts[1]}`;
          const label = new Date(Number(parts[0]), Number(parts[1]) - 1, 1).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long'
          });
          months.set(key, label);
        }
      }
    });

    // Default current month if data empty
    if (months.size === 0) {
      const now = new Date();
      const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const label = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
      months.set(key, label);
    }

    return Array.from(months.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [transactions]);

  // Initial selected month is the most recent month
  const [selectedMonth, setSelectedMonth] = useState(monthsList[0]?.[0] || '2026-07');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  // 2. Filter transactions for the selected month
  const monthlyTx = useMemo(() => {
    return transactions.filter((t) => t.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  // 3. Math summaries for selected month
  const stats = useMemo(() => {
    const expenseMap: { [id: string]: number } = {};
    const repaymentMap: { [id: string]: number } = {};

    monthlyTx.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.categoryId === 'cat-salary' || t.categoryId === 'cat-savings') return;

      if (t.type === 'expense') {
        expenseMap[t.categoryId] = (expenseMap[t.categoryId] || 0) + amount;
      } else if (t.type === 'income') {
        repaymentMap[t.categoryId] = (repaymentMap[t.categoryId] || 0) + amount;
      }
    });

    const uniqueCatIds = Array.from(new Set([...Object.keys(expenseMap), ...Object.keys(repaymentMap)]));

    let totalSpent = 0;
    let essentialSpend = 0;

    uniqueCatIds.forEach((id) => {
      const exp = expenseMap[id] || 0;
      const rep = repaymentMap[id] || 0;
      const netVal = Math.max(0, exp - rep);
      totalSpent += netVal;

      if (ESSENTIAL_CATEGORIES.includes(id)) {
        essentialSpend += netVal;
      }
    });

    const [year, month] = selectedMonth.split('-').map(Number);
    const now = new Date();
    let daysElapsed = new Date(year, month, 0).getDate(); // standard days in month

    if (now.getFullYear() === year && now.getMonth() + 1 === month) {
      daysElapsed = now.getDate(); // current month days elapsed
    }
    if (daysElapsed <= 0) daysElapsed = 1;

    const dailyAvg = totalSpent / daysElapsed;
    const wantsSpend = totalSpent - essentialSpend;
    const wantsPct = totalSpent > 0 ? (wantsSpend / totalSpent) * 100 : 0;
    const txCount = monthlyTx.filter((t) => t.type === 'expense').length;

    return {
      totalSpent,
      dailyAvg,
      wantsSpend,
      essentialSpend,
      wantsPct,
      txCount
    };
  }, [monthlyTx, selectedMonth]);

  // 4. Category breakdown for selected month using net spending
  const categoryBreakdown = useMemo(() => {
    const expenseMap: { [id: string]: number } = {};
    const repaymentMap: { [id: string]: number } = {};

    monthlyTx.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.categoryId === 'cat-salary' || t.categoryId === 'cat-savings') return;

      if (t.type === 'expense') {
        expenseMap[t.categoryId] = (expenseMap[t.categoryId] || 0) + amount;
      } else if (t.type === 'income') {
        repaymentMap[t.categoryId] = (repaymentMap[t.categoryId] || 0) + amount;
      }
    });

    const uniqueCatIds = Array.from(new Set([...Object.keys(expenseMap), ...Object.keys(repaymentMap)]));

    return uniqueCatIds
      .map((id) => {
        const cat = categories.find((c) => c.id === id);
        const exp = expenseMap[id] || 0;
        const rep = repaymentMap[id] || 0;
        const netVal = exp - rep;

        return {
          id,
          name: cat?.name || 'Uncategorized',
          color: cat?.color || 'var(--text-secondary)',
          amount: Math.max(0, netVal)
        };
      })
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [monthlyTx, categories]);

  // Donut chart path drawing logic
  const donutData = useMemo(() => {
    let accumulatedAngle = 0;
    const total = stats.totalSpent || 1;

    return categoryBreakdown.map((item) => {
      const percentage = (item.amount / total) * 100;
      const angle = (item.amount / total) * 360;
      const startAngle = accumulatedAngle;
      accumulatedAngle += angle;

      // SVG coordinate calculations for circular sector
      const radStart = ((startAngle - 90) * Math.PI) / 180;
      const radEnd = ((accumulatedAngle - 90) * Math.PI) / 180;

      const x1 = 100 + 75 * Math.cos(radStart);
      const y1 = 100 + 75 * Math.sin(radStart);
      const x2 = 100 + 75 * Math.cos(radEnd);
      const y2 = 100 + 75 * Math.sin(radEnd);

      const largeArc = angle > 180 ? 1 : 0;

      // Donut slice path
      const pathData = total > 0 && item.amount > 0
        ? `M ${x1} ${y1} A 75 75 0 ${largeArc} 1 ${x2} ${y2}`
        : '';

      return {
        ...item,
        percentage,
        pathData
      };
    });
  }, [categoryBreakdown, stats.totalSpent]);

  // 5. Top 5 Merchants for selected month
  const topMerchants = useMemo(() => {
    const counts: { [title: string]: number } = {};
    monthlyTx.forEach((t) => {
      if (t.type === 'expense') {
        const title = t.title.trim();
        counts[title] = (counts[title] || 0) + t.amount;
      }
    });

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, amount]) => ({ name, amount }));
  }, [monthlyTx]);

  // 6. Current Month Forecast & Previous Compare
  const currentMonthForecast = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const currentMonthKey = `${curYear}-${String(curMonth).padStart(2, '0')}`;

    // Get previous month key
    const prevDate = new Date(curYear, curMonth - 2, 1);
    const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const currentMonthTx = transactions.filter((t) => t.date.startsWith(currentMonthKey));
    const prevMonthTx = transactions.filter((t) => t.date.startsWith(prevMonthKey));

    const curExpenseMap: { [id: string]: number } = {};
    const curRepaymentMap: { [id: string]: number } = {};
    currentMonthTx.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.categoryId === 'cat-salary' || t.categoryId === 'cat-savings') return;
      if (t.type === 'expense') {
        curExpenseMap[t.categoryId] = (curExpenseMap[t.categoryId] || 0) + amount;
      } else if (t.type === 'income') {
        curRepaymentMap[t.categoryId] = (curRepaymentMap[t.categoryId] || 0) + amount;
      }
    });

    const prevExpenseMap: { [id: string]: number } = {};
    const prevRepaymentMap: { [id: string]: number } = {};
    prevMonthTx.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.categoryId === 'cat-salary' || t.categoryId === 'cat-savings') return;
      if (t.type === 'expense') {
        prevExpenseMap[t.categoryId] = (prevExpenseMap[t.categoryId] || 0) + amount;
      } else if (t.type === 'income') {
        prevRepaymentMap[t.categoryId] = (prevRepaymentMap[t.categoryId] || 0) + amount;
      }
    });

    const curCatIds = Array.from(new Set([...Object.keys(curExpenseMap), ...Object.keys(curRepaymentMap)]));
    const mtdSpend = curCatIds.reduce((sum, id) => sum + Math.max(0, (curExpenseMap[id] || 0) - (curRepaymentMap[id] || 0)), 0);

    const prevCatIds = Array.from(new Set([...Object.keys(prevExpenseMap), ...Object.keys(prevRepaymentMap)]));
    const prevFinalSpend = prevCatIds.reduce((sum, id) => sum + Math.max(0, (prevExpenseMap[id] || 0) - (prevRepaymentMap[id] || 0)), 0);

    const daysElapsed = now.getDate();
    const totalDays = new Date(curYear, curMonth, 0).getDate();
    const dailyRate = mtdSpend / (daysElapsed || 1);
    const projectedSpend = dailyRate * totalDays;

    return {
      mtdSpend,
      prevFinalSpend,
      projectedSpend,
      prevLabel: prevDate.toLocaleDateString('en-US', { month: 'long' }),
      currentLabel: now.toLocaleDateString('en-US', { month: 'long' }),
      isActive: selectedMonth === currentMonthKey
    };
  }, [transactions, selectedMonth]);

  const selectedMonthLabel = monthsList.find(([key]) => key === selectedMonth)?.[1] || selectedMonth;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Scoped responsive rules: two open columns with a vertical hairline on desktop, stacked below 768px */}
      <style>{`
        .av-cols { display: grid; grid-template-columns: 1fr; }
        @media (min-width: 768px) {
          .av-cols { grid-template-columns: 1fr 1fr; column-gap: 1.75rem; }
          .av-cols > * + * { border-left: 1px solid var(--border-color); padding-left: 1.75rem; }
        }
      `}</style>

      {/* Control line: label + month select, no boxed card */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', padding: '0.25rem 0 1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Calendar size={16} style={{ color: 'var(--text-tertiary)' }} />
          <span className="k-label">Monthly breakdowns</span>
        </div>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="form-input"
          style={{ width: 'auto', minWidth: '170px', padding: '0.4rem 0.75rem', fontSize: '0.85rem', borderRadius: '8px', margin: 0 }}
        >
          {monthsList.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Key monthly stats: one band of four inline stats, hairline dividers between */}
      <div className="band section" style={{ padding: '0.35rem 0 0.5rem' }}>
        <div>
          <span className="k-label">Total month spend</span>
          <div className="money" style={{ fontSize: '1.1rem', marginTop: '0.4rem', color: 'var(--text-primary)' }}>
            ${stats.totalSpent.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            For {selectedMonthLabel}
          </p>
        </div>

        <div>
          <span className="k-label">Daily average</span>
          <div className="money" style={{ fontSize: '1.1rem', marginTop: '0.4rem', color: 'var(--text-primary)' }}>
            ${stats.dailyAvg.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            Based on days elapsed
          </p>
        </div>

        <div>
          <span className="k-label">Wants vs needs</span>
          <div className="money" style={{ fontSize: '1.1rem', marginTop: '0.4rem', color: 'var(--text-primary)' }}>
            {stats.wantsPct.toFixed(1)}%
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            Discretionary share of spend
          </p>
        </div>

        <div>
          <span className="k-label">Transactions logged</span>
          <div className="money" style={{ fontSize: '1.1rem', marginTop: '0.4rem', color: 'var(--text-primary)' }}>
            {stats.txCount}
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
            Entries in ledger
          </p>
        </div>
      </div>

      {/* Two open columns: category donut | wants-vs-needs + top merchants */}
      <div className="av-cols">

        {/* Left: Monthly Category Donut Chart */}
        <div className="section">
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
            <span className="k-label">Category breakdown</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{selectedMonthLabel}</span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
              No expenses recorded for this month.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: '0.5rem' }}>
              {/* Donut SVG */}
              <div style={{ position: 'relative', width: '200px', height: '200px', flexShrink: 0 }}>
                <svg width="200" height="200" viewBox="0 0 200 200">
                  <circle cx="100" cy="100" r="75" fill="none" stroke="var(--border-color)" strokeWidth="15" />
                  {donutData.map((slice) => (
                    <path
                      key={slice.id}
                      d={slice.pathData}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth="16"
                      strokeLinecap="round"
                      onClick={() => setSelectedCategory(slice.id)}
                      style={{
                        transition: 'stroke-dasharray 0.5s ease',
                        cursor: 'pointer'
                      }}
                    />
                  ))}
                </svg>
                {/* Center text */}
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center'
                  }}
                >
                  <span className="k-label" style={{ fontSize: '0.65rem' }}>
                    Spent
                  </span>
                  <h4 className="money" style={{ fontSize: '1.1rem', margin: 0, color: 'var(--text-primary)' }}>
                    ${stats.totalSpent.toLocaleString('en-CA', { maximumFractionDigits: 0 })}
                  </h4>
                </div>
              </div>

              {/* Legends list */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: '200px', overflowY: 'auto', paddingRight: '0.5rem', minWidth: '180px' }}>
                {donutData.map((slice) => (
                  <div
                    key={slice.id}
                    className="flex-between"
                    onClick={() => setSelectedCategory(slice.id)}
                    style={{
                      fontSize: '0.825rem',
                      cursor: 'pointer',
                      padding: '0.35rem 0.5rem',
                      borderRadius: '8px',
                      transition: 'background var(--transition-fast)',
                      background: selectedCategory === slice.id ? 'var(--bg-card-hover)' : 'transparent'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                    onMouseLeave={(e) => {
                      if (selectedCategory !== slice.id) {
                        e.currentTarget.style.background = 'transparent';
                      }
                    }}
                  >
                    <div className="flex-row" style={{ gap: '0.4rem', minWidth: 0 }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: slice.color, flexShrink: 0 }} />
                      <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {slice.name}
                      </span>
                    </div>
                    <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'baseline', gap: '0.35rem' }}>
                      <span className="money" style={{ color: 'var(--text-primary)' }}>${slice.amount.toFixed(0)}</span>
                      <span style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>{slice.percentage.toFixed(0)}%</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Wants vs Needs distribution + Top Merchants */}
        <div>

          {/* Wants vs Needs */}
          <div className="section">
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
              <span className="k-label">Wants vs needs</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Discretionary vs. essential</span>
            </div>

            {stats.totalSpent === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', margin: 0 }}>No data available for this month.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', height: '10px', borderRadius: '5px', overflow: 'hidden', background: 'var(--border-color)' }}>
                  <div
                    style={{
                      width: `${100 - stats.wantsPct}%`,
                      background: 'hsl(142, 70%, 45%)',
                      transition: 'width 0.4s ease'
                    }}
                    title={`Needs: $${stats.essentialSpend.toFixed(2)}`}
                  />
                  <div
                    style={{
                      width: `${stats.wantsPct}%`,
                      background: 'hsl(329, 85%, 55%)',
                      transition: 'width 0.4s ease'
                    }}
                    title={`Wants: $${stats.wantsSpend.toFixed(2)}`}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.25rem', fontSize: '0.825rem' }}>
                  <div className="flex-row" style={{ gap: '0.4rem' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'hsl(142, 70%, 45%)', flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Needs (Essentials): <strong className="money">${stats.essentialSpend.toFixed(0)}</strong> ({(100 - stats.wantsPct).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="flex-row" style={{ gap: '0.4rem' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'hsl(329, 85%, 55%)', flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Wants (Discretionary): <strong className="money">${stats.wantsSpend.toFixed(0)}</strong> ({stats.wantsPct.toFixed(0)}%)
                    </span>
                  </div>
                </div>

                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', lineHeight: 1.5, margin: 0 }}>
                  <strong>Needs</strong> covers Housing & Rent, Transportation, Bills & Utilities, Groceries, and Health & Fitness. <strong>Wants</strong> covers everything else — Food & Dining, Coffee & Cafes, Leisure & Fun, Shopping & Clothes, and the rest.
                </p>
              </div>
            )}
          </div>

          {/* Top Merchants List */}
          <div className="section">
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.75rem' }}>
              <span className="k-label">Top merchants</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Ranked by total spent</span>
            </div>

            {topMerchants.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', margin: 0 }}>No records for this month.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {topMerchants.map((mer, idx) => (
                  <div key={mer.name} className="flex-between" style={{ padding: '0.55rem 0', borderBottom: idx < topMerchants.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {idx + 1}. {mer.name}
                    </span>
                    <span className="money" style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                      ${mer.amount.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Month-end forecast: current month vs. previous */}
      <div className="section">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
          <span className="k-label">Month-end forecast</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
            How {currentMonthForecast.currentLabel} is looking so far
          </span>
        </div>

        <div className="grid-2" style={{ gap: '2rem', alignItems: 'center' }}>

          <div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              In <strong>{currentMonthForecast.currentLabel}</strong>, you have spent <strong className="money">${currentMonthForecast.mtdSpend.toLocaleString('en-CA', { minimumFractionDigits: 2 })}</strong> so far.
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: '0.5rem' }}>
              Based on your daily spending velocity, you are projected to finish the month at <strong className="money">${currentMonthForecast.projectedSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })}</strong>.
            </p>

            {currentMonthForecast.prevFinalSpend > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <span className={currentMonthForecast.projectedSpend > currentMonthForecast.prevFinalSpend ? 'chip-bad' : 'chip-good'}>
                  {currentMonthForecast.projectedSpend > currentMonthForecast.prevFinalSpend
                    ? `▲ Projected ${(currentMonthForecast.projectedSpend / currentMonthForecast.prevFinalSpend * 100 - 100).toFixed(0)}% higher than ${currentMonthForecast.prevLabel}`
                    : `▼ Projected ${(100 - currentMonthForecast.projectedSpend / currentMonthForecast.prevFinalSpend * 100).toFixed(0)}% lower than ${currentMonthForecast.prevLabel}`}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {/* Previous Month Total Bar */}
            <div>
              <div className="flex-between" style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem', fontWeight: 600 }}>
                <span>{currentMonthForecast.prevLabel} (Final Spend)</span>
                <span className="money">${currentMonthForecast.prevFinalSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })}</span>
              </div>
              <div style={{ height: '8px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '100%', background: 'var(--text-secondary)' }} />
              </div>
            </div>

            {/* Current Month MTD and Projection Bar */}
            <div>
              <div className="flex-between" style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem', fontWeight: 600 }}>
                <span>{currentMonthForecast.currentLabel} MTD (Projected: ${currentMonthForecast.projectedSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })})</span>
                <span className="money">${currentMonthForecast.mtdSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })} spent</span>
              </div>
              <div style={{ height: '8px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
                {/* Projected layer */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    height: '100%',
                    width: `${Math.min(100, (currentMonthForecast.projectedSpend / (currentMonthForecast.prevFinalSpend || 1)) * 100)}%`,
                    background: 'var(--color-primary-hover)',
                    opacity: 0.35
                  }}
                />
                {/* MTD layer */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    height: '100%',
                    width: `${Math.min(100, (currentMonthForecast.mtdSpend / (currentMonthForecast.prevFinalSpend || 1)) * 100)}%`,
                    background: 'var(--color-primary)'
                  }}
                />
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Category Detail Drill-down Modal Popup */}
      {selectedCategory && (() => {
        const cat = categories.find(c => c.id === selectedCategory);
        const catName = cat ? cat.name : 'Unknown';
        const catColor = cat ? cat.color : 'var(--text-secondary)';

        const catTransactions = monthlyTx.filter((t) => t.categoryId === selectedCategory);
        const catExpenses = catTransactions.filter((t) => t.type === 'expense');
        const catIncomes = catTransactions.filter((t) => t.type === 'income');
        const catTotal = Math.max(0, catExpenses.reduce((sum, t) => sum + t.amount, 0) - catIncomes.reduce((sum, t) => sum + t.amount, 0));

        return (
          <div
            className="modal-overlay"
            onClick={() => {
              setSelectedCategory(null);
              setExpandedTxId(null);
            }}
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
                  alignItems: 'flex-start',
                  gap: '1rem',
                  borderBottom: '1px solid var(--border-color)'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: catColor, flexShrink: 0 }} />
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {catName} Log — {selectedMonthLabel}
                    </h3>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'inline-block', marginTop: '0.25rem' }}>
                    Total Spent: <strong className="money">${catTotal.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                  </span>
                </div>
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setExpandedTxId(null);
                  }}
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
                    flexShrink: 0,
                    transition: 'border-color 0.2s, color 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color-hover)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  <X size={16} />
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
                                color: t.type === 'income' ? 'var(--color-income)' : 'var(--text-primary)'
                              }}
                            >
                              {t.type === 'income' ? '+' : '−'}${t.amount.toLocaleString('en-CA', { minimumFractionDigits: 2 })}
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
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>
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
                                background: 'var(--bg-card-hover)',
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
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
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
                  onClick={() => {
                    setSelectedCategory(null);
                    setExpandedTxId(null);
                  }}
                  style={{
                    padding: '0.5rem 1.1rem',
                    fontSize: '0.85rem'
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
