import React, { useState, useEffect } from 'react';
import { TransactionType } from '../types';
import { addTransaction, fetchCategories } from '../services/api';
import { supabase } from '../services/supabaseClient';

// Helper to generate flag emoji from currency code
const getFlagEmoji = (currencyCode: string) => {
  const code = currencyCode.slice(0, 2).toUpperCase();
  const offset = 127397;
  // Manual overrides for specific cases if needed
  if (currencyCode === 'EUR') return '🇪🇺';
  if (currencyCode === 'BTC') return '₿';

  return code.replace(/./g, (char) => String.fromCodePoint(char.charCodeAt(0) + offset));
};

const Home: React.FC = () => {
  const [transactionType, setTransactionType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [amount, setAmount] = useState<string>('0');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [currency, setCurrency] = useState<string>('TWD');
  const [loading, setLoading] = useState(false);

  // Data State
  const [expenseCategories, setExpenseCategories] = useState<string[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<string[]>([]);
  const [rates, setRates] = useState<Record<string, number>>({});

  // Currency Modal State
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch Currencies from API
  useEffect(() => {
    const fetchCurrencies = async () => {
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/TWD');
        const data = await response.json();
        if (data && data.rates) {
          setRates(data.rates);
        }
      } catch (error) {
        console.error("Failed to fetch currencies", error);
      }
    };
    fetchCurrencies();
  }, []);

  // Fetch Categories from Supabase
  const loadCategories = async () => {
    try {
      // Ensure we have a user (anon or auth)
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        // Try to sign in anonymously. If it fails (project config), functionality might be limited.
        // In a real app we'd show a login screen.
        await supabase.auth.signInAnonymously().catch(e => console.warn("Anon sign-in failed", e));
      }

      const expenses = await fetchCategories('expense');
      const incomes = await fetchCategories('income');

      setExpenseCategories(expenses);
      setIncomeCategories(incomes);
    } catch (e) {
      console.error("Error loading categories", e);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const categories = transactionType === TransactionType.EXPENSE ? expenseCategories : incomeCategories;

  // Initialize category when list changes
  useEffect(() => {
    if (categories.length > 0 && (!category || !categories.includes(category))) {
      setCategory(categories[0]);
    }
  }, [transactionType, categories]);

  const handleKeypadPress = (key: string) => {
    if (key === 'backspace') {
      setAmount(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
    } else if (key === 'C') {
      setAmount('0');
    } else if (key === '.') {
      if (!amount.includes('.')) {
        setAmount(prev => prev + '.');
      }
    } else {
      setAmount(prev => prev === '0' ? key : prev + key);
    }
  };

  const handleSubmit = async () => {
    const numericAmount = parseFloat(amount);
    if (numericAmount === 0) {
      alert('請輸入金額');
      return;
    }

    setLoading(true);

    try {
      let finalAmount = numericAmount;
      let finalCurrency = currency;
      let finalDescription = description;

      // Convert to TWD if needed
      if (currency !== 'TWD' && rates[currency]) {
        const rate = rates[currency];
        finalAmount = numericAmount / rate;
        finalCurrency = 'TWD';

        const originalInfo = `(${amount} ${currency})`;
        finalDescription = finalDescription ? `${finalDescription} ${originalInfo}` : originalInfo;
      }

      const newTransaction = {
        type: transactionType,
        amount: Math.round(finalAmount), // Round to integer for TWD
        currency: finalCurrency,
        category,
        date,
        description: finalDescription
      };

      await addTransaction(newTransaction);

      // Reset form
      setAmount('0');
      setDescription('');

      alert(transactionType === TransactionType.EXPENSE ? '支出記帳成功!' : '收入記帳成功!');
    } catch (e: any) {
      alert(`記帳失敗: ${e.message || '未知錯誤'}`);
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const isExpense = transactionType === TransactionType.EXPENSE;
  const activeAmountColor = isExpense ? 'text-primary' : 'text-accent-green';

  // Sort currencies
  const sortedCurrencies = Object.keys(rates).filter(c =>
    c.toLowerCase().includes(searchQuery.toLowerCase())
  ).sort((a, b) => {
    if (a === currency) return -1;
    if (b === currency) return 1;
    const majors = ['TWD', 'USD', 'JPY', 'EUR', 'CNY', 'KRW'];
    const aIsMajor = majors.includes(a);
    const bIsMajor = majors.includes(b);
    if (aIsMajor && !bIsMajor) return -1;
    if (!aIsMajor && bIsMajor) return 1;
    return a.localeCompare(b);
  });

  return (
    <div className="flex flex-col h-full bg-background text-text-main px-5 pt-6 pb-28 relative overflow-y-auto no-scrollbar transition-colors duration-300">

      {/* Header */}
      <div className="flex justify-between items-center mb-6 pt-safe-top">
        <h1 className="text-2xl font-bold tracking-tight font-body">快速記帳</h1>
        {loading && <div className="text-xs text-text-muted animate-pulse">同步中...</div>}
      </div>

      {/* Type Toggle */}
      <div className="bg-surface p-1.5 rounded-2xl flex mb-6 relative border border-border shadow-sm">
        <button
          onClick={() => setTransactionType(TransactionType.EXPENSE)}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${isExpense ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-muted hover:bg-black/5 dark:hover:bg-white/5'}`}
        >
          支出
        </button>
        <button
          onClick={() => setTransactionType(TransactionType.INCOME)}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${!isExpense ? 'bg-accent-green text-white shadow-lg shadow-green-500/20' : 'text-text-muted hover:bg-black/5 dark:hover:bg-white/5'}`}
        >
          收入
        </button>
      </div>

      {/* Amount Display */}
      <div className="flex-1 flex flex-col justify-end items-end mb-6 min-h-[120px]">
        <span className="text-text-muted text-sm font-medium mb-1 tracking-wide">金額 ({currency})</span>
        <div className="text-7xl font-bold font-mono tracking-tighter text-text-main flex items-baseline">
          <span className={`text-4xl mr-2 font-sans ${activeAmountColor}`}>$</span>
          {amount}
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Date */}
        <div className="relative bg-surface hover:bg-surface-highlight border border-border rounded-2xl group transition-all active:scale-[0.98]">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
          />
          <div className="flex items-center justify-between px-4 py-3.5 h-full">
            <span className="text-base font-medium text-text-main">{date}</span>
            <span className="material-symbols-outlined text-text-muted text-xl">calendar_today</span>
          </div>
        </div>

        {/* Category Dropdown */}
        <div className="relative bg-surface hover:bg-surface-highlight border border-border rounded-2xl group transition-all active:scale-[0.98]">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10 appearance-none bg-transparent"
          >
            {categories.map((c) => (
              <option key={c} value={c} className="text-gray-900 bg-white dark:bg-gray-800 dark:text-gray-100">{c}</option>
            ))}
          </select>
          <div className="flex items-center justify-between px-4 py-3.5 h-full pointer-events-none">
            <div className="flex items-center">
              <span className={`w-2 h-2 rounded-full mr-2 ${isExpense ? 'bg-accent-orange' : 'bg-accent-green'}`}></span>
              <span className="text-base font-medium text-text-main truncate max-w-[80px]">{category}</span>
            </div>
            <span className="material-symbols-outlined text-text-muted text-xl">expand_more</span>
          </div>
        </div>

        {/* Description */}
        <div className="bg-surface hover:bg-surface-highlight border border-border text-left px-4 py-3.5 rounded-2xl flex items-center justify-between group transition-all active:scale-[0.98] col-span-1">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-transparent border-none p-0 text-base font-medium text-text-main placeholder-text-muted w-full focus:ring-0"
            placeholder="描述內容..."
          />
        </div>

        {/* Currency Button */}
        <button
          onClick={() => setShowCurrencyModal(true)}
          className="relative bg-surface hover:bg-surface-highlight border border-border rounded-2xl group transition-all active:scale-[0.98] flex items-center justify-between px-4 py-3.5"
        >
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-text-muted uppercase bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded">{currency.slice(0, 2)}</span>
            <span className="text-base font-bold text-text-main">{currency}</span>
          </div>
          <span className="material-symbols-outlined text-text-muted text-xl">expand_more</span>
        </button>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-3 bg-keypad p-4 -mx-5 -mb-6 pb-safe-bottom pt-2 rounded-t-3xl border-t border-border shadow-2xl z-10 transition-colors duration-300">
        {[1, 2, 3].map(num => (
          <button key={num} onClick={() => handleKeypadPress(num.toString())} className="aspect-square bg-keypad-key hover:brightness-95 rounded-2xl text-2xl font-medium text-text-main shadow-sm active:scale-95 transition-all">{num}</button>
        ))}
        <button onClick={() => handleKeypadPress('backspace')} className="aspect-square bg-keypad-key hover:brightness-95 rounded-2xl text-2xl font-medium text-text-main shadow-sm active:scale-95 transition-all flex items-center justify-center">
          <span className="material-symbols-outlined text-2xl">backspace</span>
        </button>

        {[4, 5, 6].map(num => (
          <button key={num} onClick={() => handleKeypadPress(num.toString())} className="aspect-square bg-keypad-key hover:brightness-95 rounded-2xl text-2xl font-medium text-text-main shadow-sm active:scale-95 transition-all">{num}</button>
        ))}
        <button onClick={() => handleKeypadPress('C')} className="aspect-square bg-keypad-key hover:brightness-95 rounded-2xl text-2xl font-medium shadow-sm active:scale-95 transition-all text-accent-orange">C</button>

        {[7, 8, 9].map(num => (
          <button key={num} onClick={() => handleKeypadPress(num.toString())} className="aspect-square bg-keypad-key hover:brightness-95 rounded-2xl text-2xl font-medium text-text-main shadow-sm active:scale-95 transition-all">{num}</button>
        ))}
        <button onClick={() => handleKeypadPress('.')} className="aspect-square bg-keypad-key hover:brightness-95 rounded-2xl text-2xl font-medium text-text-main shadow-sm active:scale-95 transition-all pb-2">.</button>

        <button onClick={() => handleKeypadPress('0')} className="col-span-2 bg-keypad-key hover:brightness-95 rounded-2xl text-2xl font-medium text-text-main shadow-sm active:scale-95 transition-all h-[72px]">0</button>
        <button
          className={`col-span-2 ${isExpense ? 'bg-primary hover:bg-primary-light shadow-primary/40' : 'bg-accent-green hover:bg-emerald-500 shadow-green-500/40'} text-white rounded-2xl text-xl font-bold shadow-xl active:scale-[0.98] transition-all h-[72px] flex items-center justify-center`}
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? '處理中...' : '送出'}
        </button>
      </div>

      {/* Currency Modal */}
      {showCurrencyModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setShowCurrencyModal(false)}></div>
          <div className="relative bg-surface w-full max-w-md h-[80vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col transition-transform transform translate-y-0">
            <div className="p-5 border-b border-border flex flex-col gap-3">
              <div className="w-12 h-1.5 bg-border rounded-full mx-auto mb-1 opacity-50"></div>
              <h3 className="text-xl font-bold text-center text-text-main">選擇幣別</h3>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-text-muted">search</span>
                <input
                  type="text"
                  placeholder="搜尋貨幣 (例如: USD, JPY)..."
                  className="w-full bg-input border-none rounded-xl py-2.5 pl-10 pr-4 text-text-main placeholder-text-muted focus:ring-2 focus:ring-primary"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 no-scrollbar">
              {sortedCurrencies.length > 0 ? (
                sortedCurrencies.map((c) => {
                  const rate = rates[c];
                  const rateInTwd = rate ? (1 / rate).toFixed(2) : '-';
                  return (
                    <button
                      key={c}
                      onClick={() => {
                        setCurrency(c);
                        setShowCurrencyModal(false);
                      }}
                      className={`w-full flex items-center justify-between p-4 rounded-xl transition-colors ${currency === c ? 'bg-primary/10 border border-primary/20' : 'hover:bg-surface-highlight border border-transparent'}`}
                    >
                      <div className="flex items-center gap-4">
                        <span className="text-3xl">{getFlagEmoji(c)}</span>
                        <div className="text-left">
                          <div className={`font-bold text-lg ${currency === c ? 'text-primary' : 'text-text-main'}`}>{c}</div>
                          <div className="text-xs text-text-muted">1 {c} ≈ {rateInTwd} TWD</div>
                        </div>
                      </div>
                      {currency === c && <span className="material-symbols-outlined text-primary">check_circle</span>}
                    </button>
                  );
                })
              ) : (
                <div className="p-8 text-center text-text-muted">找不到相符的貨幣</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;