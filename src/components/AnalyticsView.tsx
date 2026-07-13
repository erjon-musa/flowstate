import React, { useState, useMemo } from 'react';
import type { Transaction, Category } from '../utils/types';
import { Calendar, TrendingUp, Sliders, ShoppingBag, Percent, ArrowUpRight, X } from 'lucide-react';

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Selector Area */}
      <div className="glass-card flex-between animate-fade-in" style={{ padding: '1.25rem 1.5rem', borderRadius: '16px' }}>
        <div className="flex-row" style={{ gap: '0.5rem' }}>
          <Calendar size={18} style={{ color: 'var(--color-primary)' }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700 }}>
            Monthly Breakdowns & Stats
          </h2>
        </div>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="form-input"
          style={{ width: '180px', padding: '0.4rem 0.8rem', fontSize: '0.85rem', margin: 0 }}
        >
          {monthsList.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Grid of Key monthly stats */}
      <div className="grid-4 animate-fade-in" style={{ animationDelay: '0.05s' }}>
        {/* Metric 1 */}
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>
            Total Month Spend
          </span>
          <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', fontWeight: 800, marginTop: '0.5rem', color: 'var(--color-danger)' }}>
            -${stats.totalSpent.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            For {selectedMonthLabel}
          </p>
        </div>

        {/* Metric 2 */}
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>
            Daily Average
          </span>
          <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', fontWeight: 800, marginTop: '0.5rem', color: 'var(--text-primary)' }}>
            ${stats.dailyAvg.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Based on days elapsed
          </p>
        </div>

        {/* Metric 3 */}
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>
            Wants vs Needs
          </span>
          <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', fontWeight: 800, marginTop: '0.5rem', color: 'var(--color-primary)' }}>
            {stats.wantsPct.toFixed(1)}%
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Discretionary luxury ratio
          </p>
        </div>

        {/* Metric 4 */}
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>
            Transactions logged
          </span>
          <h3 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', fontWeight: 800, marginTop: '0.5rem', color: 'var(--text-primary)' }}>
            {stats.txCount}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Entries in ledger
          </p>
        </div>
      </div>

      {/* Main Charts & Table section */}
      <div className="grid-2" style={{ gap: '1.5rem' }}>
        
        {/* Left Side: Monthly Category Pie Chart */}
        <div className="glass-card flex-col animate-fade-in" style={{ padding: '1.5rem', borderRadius: '20px', gap: '1.25rem', animationDelay: '0.1s' }}>
          <div className="flex-row" style={{ gap: '0.5rem' }}>
            <Percent size={18} style={{ color: 'var(--color-primary)' }} />
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
              Category Breakdown Pie Chart
            </h3>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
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
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>
                    Spent
                  </span>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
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
                      background: selectedCategory === slice.id ? 'var(--bg-input)' : 'transparent'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-input)'}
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
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', flexShrink: 0 }}>
                      ${slice.amount.toFixed(0)} ({slice.percentage.toFixed(0)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Wants vs Needs Details & Top Merchants */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Wants vs Needs card */}
          <div className="glass-card animate-fade-in" style={{ padding: '1.5rem', borderRadius: '20px', animationDelay: '0.15s' }}>
            <div className="flex-row" style={{ gap: '0.5rem', marginBottom: '1.25rem' }}>
              <Sliders size={18} style={{ color: 'var(--color-primary)' }} />
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
                Discretionary Wants vs. Essential Needs
              </h3>
            </div>

            {stats.totalSpent === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>No data available for this month.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', height: '14px', borderRadius: '7px', overflow: 'hidden', background: 'var(--border-color)', border: '1px solid var(--border-color)' }}>
                  <div
                    style={{
                      width: `${100 - stats.wantsPct}%`,
                      background: 'linear-gradient(90deg, hsl(142, 70%, 45%), hsl(142, 60%, 50%))',
                      transition: 'width 0.4s ease'
                    }}
                    title={`Needs: $${stats.essentialSpend.toFixed(2)}`}
                  />
                  <div
                    style={{
                      width: `${stats.wantsPct}%`,
                      background: 'linear-gradient(90deg, hsl(329, 85%, 55%), hsl(350, 85%, 60%))',
                      transition: 'width 0.4s ease'
                    }}
                    title={`Wants: $${stats.wantsSpend.toFixed(2)}`}
                  />
                </div>

                <div className="flex-between" style={{ fontSize: '0.85rem' }}>
                  <div className="flex-row" style={{ gap: '0.4rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'hsl(142, 70%, 45%)' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Needs (Essentials): <strong>${stats.essentialSpend.toFixed(0)}</strong> ({(100 - stats.wantsPct).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="flex-row" style={{ gap: '0.4rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'hsl(329, 85%, 55%)' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Wants (Discretionary): <strong>${stats.wantsSpend.toFixed(0)}</strong> ({stats.wantsPct.toFixed(0)}%)
                    </span>
                  </div>
                </div>

                <div style={{ padding: '0.75rem', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', marginTop: '0.25rem' }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0 }}>
                    <strong>Needs</strong> includes Transit, Groceries, Rent, Health, and Bills. <strong>Wants</strong> includes Lyft, Dining Out, Cafes, Nicotine, Leisure, Shopping, Gifts, and Tech.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Top Merchants List */}
          <div className="glass-card animate-fade-in" style={{ padding: '1.5rem', borderRadius: '20px', animationDelay: '0.2s' }}>
            <div className="flex-row" style={{ gap: '0.5rem', marginBottom: '1rem' }}>
              <ShoppingBag size={18} style={{ color: 'var(--color-primary)' }} />
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
                Top Cash Outlets (Merchants)
              </h3>
            </div>

            {topMerchants.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', margin: 0 }}>No records for this month.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {topMerchants.map((mer, idx) => (
                  <div key={mer.name} className="flex-between" style={{ padding: '0.5rem 0', borderBottom: idx < topMerchants.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {idx + 1}. {mer.name}
                    </span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      ${mer.amount.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Bottom Row: Month Progress comparison (Current Month vs. Previous) */}
      <div className="glass-card animate-fade-in" style={{ padding: '1.5rem', borderRadius: '20px', animationDelay: '0.25s' }}>
        <div className="flex-row" style={{ gap: '0.5rem', marginBottom: '1.25rem' }}>
          <TrendingUp size={18} style={{ color: 'var(--color-primary)' }} />
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
            How {currentMonthForecast.currentLabel} is looking so far
          </h3>
        </div>

        <div className="grid-2" style={{ gap: '2rem', alignItems: 'center' }}>
          
          <div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              In <strong>{currentMonthForecast.currentLabel}</strong>, you have spent <strong>${currentMonthForecast.mtdSpend.toLocaleString('en-CA', { minimumFractionDigits: 2 })}</strong> so far.
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: '0.5rem' }}>
              Based on your daily spending velocity, you are projected to finish the month at <strong>${currentMonthForecast.projectedSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })}</strong>.
            </p>
            
            {currentMonthForecast.prevFinalSpend > 0 && (
              <div className="flex-row" style={{ gap: '0.5rem', marginTop: '1rem', background: 'rgba(255,255,255,0.03)', padding: '0.6rem 0.75rem', borderRadius: '10px', border: '1px solid var(--border-color)', alignSelf: 'flex-start', display: 'inline-flex' }}>
                <ArrowUpRight size={16} style={{ color: currentMonthForecast.projectedSpend > currentMonthForecast.prevFinalSpend ? 'var(--color-danger)' : 'var(--color-income)' }} />
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {currentMonthForecast.projectedSpend > currentMonthForecast.prevFinalSpend 
                    ? `Projected ${(currentMonthForecast.projectedSpend / currentMonthForecast.prevFinalSpend * 100 - 100).toFixed(0)}% HIGHER than ${currentMonthForecast.prevLabel}`
                    : `Projected ${(100 - currentMonthForecast.projectedSpend / currentMonthForecast.prevFinalSpend * 100).toFixed(0)}% LOWER than ${currentMonthForecast.prevLabel}`}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {/* Previous Month Total Bar */}
            <div>
              <div className="flex-between" style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem', fontWeight: 600 }}>
                <span>{currentMonthForecast.prevLabel} (Final Spend)</span>
                <span>${currentMonthForecast.prevFinalSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })}</span>
              </div>
              <div style={{ height: '8px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '100%', background: 'var(--text-secondary)' }} />
              </div>
            </div>

            {/* Current Month MTD and Projection Bar */}
            <div>
              <div className="flex-between" style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem', fontWeight: 600 }}>
                <span>{currentMonthForecast.currentLabel} MTD (Projected: ${currentMonthForecast.projectedSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })})</span>
                <span>${currentMonthForecast.mtdSpend.toLocaleString('en-CA', { maximumFractionDigits: 0 })} spent</span>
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
            onClick={() => {
              setSelectedCategory(null);
              setExpandedTxId(null);
            }}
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
                    {catName} Log — {selectedMonthLabel}
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.8)', fontWeight: 500 }}>
                    Total Spent: <strong>${catTotal.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                  </span>
                </div>
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setExpandedTxId(null);
                  }}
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
                  onClick={() => {
                    setSelectedCategory(null);
                    setExpandedTxId(null);
                  }}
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
