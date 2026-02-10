import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { CategoryData, Transaction, TransactionType } from '../types';
import { fetchMonthlyStats } from '../services/api';

// Color map for categories (simple hash or static map)
const CATEGORY_COLORS: Record<string, string> = {
  '飲食': '#FB6514',
  '交通': '#2E90FA',
  '購物': '#9E77ED',
  '娛樂': '#12B76A',
  '居住': '#F79009',
  '醫療': '#F04438',
  '教育': '#06AED4',
  '投資': '#2E90FA',
  '薪水': '#12B76A',
  '獎金': '#F79009',
  '零用': '#EE46BC',
  '其它': '#667085'
};

const Analysis: React.FC = () => {
  const [view, setView] = useState<'chart' | 'calendar'>('chart');
  const [chartType, setChartType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<number | null>(new Date().getDate());

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyStats, setMonthlyStats] = useState({ income: 0, expense: 0, balance: 0 });
  const [loading, setLoading] = useState(false);

  // Load data on mount and when date changes
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const stats = await fetchMonthlyStats(year, month);
        setMonthlyStats({ income: stats.income, expense: stats.expense, balance: stats.balance });
        setTransactions(stats.transactions);

        // Also update selected date to today if we move to current month, else null or 1st
        if (year === new Date().getFullYear() && month === new Date().getMonth()) {
          setSelectedDate(new Date().getDate());
        } else {
          setSelectedDate(null);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentDate]);

  // Aggregate data for Chart
  const chartData: CategoryData[] = React.useMemo(() => {
    const filtered = transactions.filter(t => t.type === chartType);
    const agg: Record<string, CategoryData> = {};
    const total = filtered.reduce((sum, t) => sum + Number(t.amount), 0);

    filtered.forEach(t => {
      if (!agg[t.category]) {
        agg[t.category] = {
          name: t.category,
          icon: 'category', // Simplified
          color: CATEGORY_COLORS[t.category] || '#667085',
          amount: 0,
          count: 0,
          percentage: 0
        };
      }
      agg[t.category].amount += Number(t.amount);
      agg[t.category].count += 1;
    });

    return Object.values(agg).map(item => ({
      ...item,
      percentage: total > 0 ? Math.round((item.amount / total) * 100) : 0
    })).sort((a, b) => b.amount - a.amount);
  }, [transactions, chartType]);

  const currentTotal = chartType === TransactionType.EXPENSE ? monthlyStats.expense : monthlyStats.income;

  const generateCalendar = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  };

  const calendarDays = generateCalendar(currentDate);
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  // Get days with transactions
  const daysWithData = new Set(transactions.map(t => new Date(t.date).getDate()));

  // Selected date transactions
  const selectedDateTransactions = selectedDate
    ? transactions.filter(t => new Date(t.date).getDate() === selectedDate)
    : [];

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-main px-6 pt-10 pb-28 transition-colors duration-300">

      {/* Summary Card - Monthly Balance (Restored) */}
      <div className="bg-surface rounded-3xl p-6 mb-8 border border-border relative overflow-hidden shadow-sm transition-colors duration-300">
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-primary/20 dark:bg-primary/20 rounded-full blur-3xl"></div>

        <div className="relative z-10 flex flex-col items-center justify-center text-center">
          <span className="text-sm font-medium text-text-muted mb-2">本月結餘</span>
          <div className={`text-4xl font-bold mb-6 font-display tracking-tight ${monthlyStats.balance < 0 ? 'text-red-500' : 'text-text-main'} ${loading ? 'opacity-50' : ''}`}>
            ${monthlyStats.balance.toLocaleString()}
          </div>

          <div className="flex items-center bg-surface-highlight/50 backdrop-blur-md rounded-full p-1 border border-border/50">
            <button
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition text-text-muted active:scale-95"
              onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}
            >
              <span className="material-symbols-outlined text-xl">chevron_left</span>
            </button>
            <span className="text-sm font-semibold tracking-wide px-4 text-text-main font-mono">
              {currentDate.getFullYear()} / {String(currentDate.getMonth() + 1).padStart(2, '0')}
            </span>
            <button
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition text-text-muted active:scale-95"
              onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}
            >
              <span className="material-symbols-outlined text-xl">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* View Toggle */}
      <div className="bg-surface rounded-2xl p-1.5 flex mb-8 relative border border-border shadow-sm transition-colors duration-300">
        <div
          className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-primary rounded-xl transition-all duration-300 shadow-glow ${view === 'chart' ? 'left-1.5' : 'left-[calc(50%+3px)]'}`}
        ></div>

        <button
          onClick={() => setView('chart')}
          className={`flex-1 relative z-10 py-2.5 text-center text-sm font-semibold transition-colors duration-200 ${view === 'chart' ? 'text-white' : 'text-text-muted hover:text-text-main'}`}
        >
          圖表
        </button>
        <button
          onClick={() => setView('calendar')}
          className={`flex-1 relative z-10 py-2.5 text-center text-sm font-semibold transition-colors duration-200 ${view === 'calendar' ? 'text-white' : 'text-text-muted hover:text-text-main'}`}
        >
          日曆
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 relative">
        {loading && <div className="absolute inset-0 bg-background/50 z-20 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}
        {view === 'chart' ? (
          <div className="animate-fade-in">
            {/* Chart Type Toggle */}
            <div className="flex justify-center mb-6">
              <div className="bg-surface-highlight rounded-xl p-1 flex">
                <button
                  onClick={() => setChartType(TransactionType.EXPENSE)}
                  className={`px-6 py-1.5 rounded-lg text-sm font-medium transition-all ${chartType === TransactionType.EXPENSE ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:text-text-main'}`}
                >
                  支出
                </button>
                <button
                  onClick={() => setChartType(TransactionType.INCOME)}
                  className={`px-6 py-1.5 rounded-lg text-sm font-medium transition-all ${chartType === TransactionType.INCOME ? 'bg-accent-green text-white shadow-sm' : 'text-text-muted hover:text-text-main'}`}
                >
                  收入
                </button>
              </div>
            </div>

            {/* Chart Area */}
            {chartData.length > 0 ? (
              <>
                <div className="relative h-64 w-full flex items-center justify-center mb-8">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        innerRadius={70}
                        outerRadius={95}
                        paddingAngle={2}
                        dataKey="amount"
                        stroke="none"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xs text-text-muted mb-1">{chartType === TransactionType.EXPENSE ? '總支出' : '總收入'}</span>
                    <span className="text-2xl font-bold text-text-main">${currentTotal.toLocaleString()}</span>
                  </div>
                </div>

                {/* List */}
                <div className="space-y-4">
                  {chartData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between p-3 bg-surface border border-border rounded-2xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-surface-highlight" style={{ color: item.color }}>
                          <span className="material-symbols-outlined">
                            {item.name === '飲食' ? 'restaurant' :
                              item.name === '交通' ? 'directions_bus' :
                                item.name === '購物' ? 'shopping_bag' :
                                  item.name === '娛樂' ? 'movie' : 'category'}
                          </span>
                        </div>
                        <div>
                          <div className="font-medium text-text-main">{item.name}</div>
                          <div className="text-xs text-text-muted">{item.count} 筆交易</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-text-main">${item.amount.toLocaleString()}</div>
                        <div className="text-xs text-text-muted">{item.percentage}%</div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 opacity-50">
                <span className="material-symbols-outlined text-6xl mb-2 text-text-muted">pie_chart</span>
                <p className="text-text-muted">本月尚無{chartType === TransactionType.EXPENSE ? '支出' : '收入'}記錄</p>
              </div>
            )}
          </div>
        ) : (
          <div className="animate-fade-in">
            <div className="bg-surface rounded-3xl p-4 border border-border shadow-sm mb-6">
              <div className="grid grid-cols-7 mb-4">
                {weekDays.map(day => (
                  <div key={day} className="text-center text-xs font-semibold text-text-muted py-2">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-4">
                {calendarDays.map((day, index) => {
                  const isSelected = day === selectedDate;
                  const hasData = day && daysWithData.has(day);
                  return (
                    <div key={index} className="flex flex-col items-center min-h-[40px]">
                      {day && (
                        <button
                          onClick={() => setSelectedDate(day)}
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium transition-all relative
                            ${isSelected
                              ? 'bg-primary text-white shadow-lg shadow-primary/30'
                              : 'text-text-main hover:bg-surface-highlight'
                            }`}
                        >
                          {day}
                          {hasData && !isSelected && (
                            <div className="absolute bottom-1 w-1 h-1 rounded-full bg-accent-orange"></div>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Selected Date Records */}
            {selectedDate && (
              <div className="animate-fade-in-up">
                <h3 className="text-sm font-medium text-text-muted mb-3 px-2">
                  {currentDate.getMonth() + 1}月{selectedDate}日 的記錄
                </h3>
                {selectedDateTransactions.length > 0 ? (
                  <div className="space-y-3">
                    {selectedDateTransactions.map(t => (
                      <div key={t.id} className="flex items-center justify-between p-4 bg-surface border border-border rounded-2xl">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === TransactionType.EXPENSE ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>
                            <span className="material-symbols-outlined">
                              {t.type === TransactionType.EXPENSE ? 'restaurant' : 'payments'}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-text-main">{t.description || t.category}</div>
                            <div className="text-xs text-text-muted">{t.category}</div>
                          </div>
                        </div>
                        <span className={`font-bold ${t.type === TransactionType.EXPENSE ? 'text-text-main' : 'text-accent-green'}`}>
                          {t.type === TransactionType.EXPENSE ? '-' : '+'}${t.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-text-muted">
                    <span className="material-symbols-outlined text-4xl mb-2 opacity-30">event_note</span>
                    <p>這一天沒有記錄</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Analysis;