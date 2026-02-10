import React, { useState, useEffect } from 'react';
import { fetchBudget, updateBudget, fetchMonthlyStats, addCategory } from '../services/api';

const Profile: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) {
        return saved === 'dark';
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return true;
  });

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [modalType, setModalType] = useState<'expense' | 'income'>('expense');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Budget State
  const [budget, setBudget] = useState(20000);
  const [tempBudget, setTempBudget] = useState('');
  const [usedAmount, setUsedAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Load Budget and Expenses
  const loadData = async () => {
    try {
      const date = new Date();
      const year = date.getFullYear();
      const month = date.getMonth();
      const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;

      const [fetchedBudget, stats] = await Promise.all([
        fetchBudget(monthStr),
        fetchMonthlyStats(year, month)
      ]);

      setBudget(fetchedBudget);
      setUsedAmount(stats.expense);
    } catch (e) {
      console.error("Error loading profile data", e);
    }
  };

  useEffect(() => {
    loadData();
    // Removed storage event listener as we don't have real-time subscription set up yet
    // Could add Supabase subscription later
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const openCategoryModal = (type: 'expense' | 'income') => {
    setModalType(type);
    setShowCategoryModal(true);
  };

  const handleAddCategory = async () => {
    if (newCategoryName.trim()) {
      setLoading(true);
      try {
        await addCategory(newCategoryName.trim(), modalType);
        alert(`已新增${modalType === 'expense' ? '支出' : '收入'}類別: ${newCategoryName}`);
        setNewCategoryName('');
        setShowCategoryModal(false);
        // Trigger a reload or just let it be (Home page will re-fetch)
      } catch (e) {
        alert('新增失敗，請稍後再試');
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleUpdateBudget = async () => {
    const val = parseFloat(tempBudget);
    if (!isNaN(val) && val > 0) {
      setLoading(true);
      try {
        const date = new Date();
        const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        await updateBudget(val, monthStr);
        setBudget(val);
        setShowBudgetModal(false);
      } catch (e) {
        alert('更新預算失敗');
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
  };

  const percentage = budget > 0 ? Math.min(Math.round((usedAmount / budget) * 100), 100) : 0;

  // Helper for export (simplified to just alert for now, or keep mock)
  const handleExportCSV = () => {
    alert("Exporting CSV function requires backend implementation or client-side generation.");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-main items-center px-5 py-8 pb-28 transition-colors duration-300 relative">
      {/* Header */}
      <header className="flex justify-center items-center py-2 mb-2 w-full">
        <h1 className="text-lg font-semibold tracking-wide font-display">個人帳務中心</h1>
      </header>

      <main className="w-full max-w-md flex flex-col gap-6">
        {/* Profile Card */}
        <section className="bg-surface rounded-[2rem] p-8 shadow-lg flex flex-col items-center justify-center text-center transition-colors duration-300 border border-border relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-primary/20 blur-3xl rounded-full pointer-events-none"></div>

          <div className="relative mb-4 z-10">
            <div className="w-24 h-24 rounded-full bg-surface-highlight p-1 flex items-center justify-center overflow-hidden ring-2 ring-primary/30 shadow-xl">
              <img
                alt="User Avatar"
                className="w-full h-full object-cover rounded-full"
                src="https://picsum.photos/200/200"
              />
            </div>
            <div className="absolute bottom-1 right-1 w-6 h-6 bg-accent-green rounded-full border-4 border-surface"></div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight mb-1 text-text-main z-10 font-body">Google 使用者</h2>
          <p className="text-sm font-medium text-text-muted z-10 opacity-80">個人帳務中心</p>
        </section>

        {/* Budget Card */}
        <section className="bg-surface rounded-[2rem] p-6 shadow-lg transition-colors duration-300 border border-border relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none"></div>
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-sm font-medium text-text-muted mb-2 uppercase tracking-wider font-display">
                  {new Date().getFullYear()}-{String(new Date().getMonth() + 1).padStart(2, '0')} 預算執行
                </h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-text-main tracking-tight">${usedAmount.toLocaleString()}</span>
                  <span className="text-base text-text-muted font-medium">/ ${budget.toLocaleString()}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setTempBudget(budget.toString());
                  setShowBudgetModal(true);
                }}
                className="w-10 h-10 rounded-full bg-surface-highlight hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-text-main transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-[20px]">edit</span>
              </button>
            </div>

            <div className="w-full bg-surface-highlight rounded-full h-3 mb-4 overflow-hidden shadow-inner">
              <div
                className="bg-gradient-to-r from-violet-600 to-primary h-full rounded-full shadow-[0_0_10px_rgba(124,58,237,0.5)] transition-all duration-500"
                style={{ width: `${percentage}%` }}
              ></div>
            </div>

            <div className="flex justify-between text-xs font-semibold text-text-muted font-display">
              <span>已使用 {percentage}%</span>
              <span>剩餘 ${(budget - usedAmount).toLocaleString()}</span>
            </div>
          </div>
        </section>

        {/* Actions Grid */}
        <section className="grid grid-cols-2 gap-4">
          <button
            onClick={() => openCategoryModal('expense')}
            className="group flex flex-col items-start p-4 bg-surface rounded-3xl border border-border active:scale-95 transition-all duration-200 hover:bg-surface-highlight relative overflow-hidden shadow-sm"
          >
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className="material-symbols-outlined text-6xl text-primary">payments</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 flex items-center justify-center mb-3 group-hover:bg-indigo-500/20 dark:group-hover:bg-indigo-500/30 transition-colors">
              <span className="material-symbols-outlined text-indigo-500 dark:text-indigo-400 text-2xl">add</span>
            </div>
            <span className="text-sm font-semibold text-text-main">支出類別</span>
            <span className="text-xs text-text-muted mt-1">管理分類</span>
          </button>

          <button
            onClick={() => openCategoryModal('income')}
            className="group flex flex-col items-start p-4 bg-surface rounded-3xl border border-border active:scale-95 transition-all duration-200 hover:bg-surface-highlight relative overflow-hidden shadow-sm"
          >
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className="material-symbols-outlined text-6xl text-accent-green">savings</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center mb-3 group-hover:bg-emerald-500/20 dark:group-hover:bg-emerald-500/30 transition-colors">
              <span className="material-symbols-outlined text-emerald-500 dark:text-emerald-400 text-2xl">add</span>
            </div>
            <span className="text-sm font-semibold text-text-main">收入類別</span>
            <span className="text-xs text-text-muted mt-1">來源設定</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="group flex flex-col items-start p-4 bg-surface rounded-3xl border border-border active:scale-95 transition-all duration-200 hover:bg-surface-highlight relative overflow-hidden shadow-sm"
          >
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className="material-symbols-outlined text-6xl text-amber-500">file_download</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 flex items-center justify-center mb-3 group-hover:bg-amber-500/20 dark:group-hover:bg-amber-500/30 transition-colors">
              <span className="material-symbols-outlined text-amber-500 dark:text-amber-400 text-2xl">folder_open</span>
            </div>
            <span className="text-sm font-semibold text-text-main">匯出 CSV</span>
            <span className="text-xs text-text-muted mt-1">備份資料</span>
          </button>

          <div
            className="group flex flex-col items-start p-4 bg-surface rounded-3xl border border-border cursor-pointer hover:bg-surface-highlight transition-all duration-200 relative overflow-hidden shadow-sm"
            onClick={toggleDarkMode}
          >
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className={`material-symbols-outlined text-6xl ${isDarkMode ? 'text-primary' : 'text-yellow-400'}`}>
                {isDarkMode ? 'dark_mode' : 'light_mode'}
              </span>
            </div>
            <div className="w-full flex justify-between items-start mb-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center group-hover:bg-primary/20 dark:group-hover:bg-primary/30 transition-colors">
                <span className="material-symbols-outlined text-primary text-2xl">nightlight_round</span>
              </div>
              <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors border border-border ${isDarkMode ? 'bg-surface-highlight' : 'bg-gray-200 dark:bg-gray-600'}`}>
                <span className="sr-only">Toggle Dark Mode</span>
                <span className={`inline-block h-4 w-4 transform rounded-full bg-primary shadow-sm transition-transform ${isDarkMode ? 'translate-x-6' : 'translate-x-1'}`}></span>
              </div>
            </div>
            <span className="text-sm font-semibold text-text-main">深色模式</span>
            <span className="text-xs text-text-muted mt-1">{isDarkMode ? '已開啟' : '已關閉'}</span>
          </div>
        </section>
      </main>

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCategoryModal(false)}></div>
          <div className="bg-surface rounded-3xl p-6 w-full max-w-sm relative z-10 shadow-2xl border border-border animate-fade-in-up">
            <h3 className="text-xl font-bold mb-4 text-text-main">新增{modalType === 'expense' ? '支出' : '收入'}類別</h3>
            <div className="mb-6">
              <label className="block text-xs font-medium text-text-muted mb-2 uppercase tracking-wide">類別名稱</label>
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="例如：健身、寵物..."
                className="w-full bg-input border-none rounded-xl px-4 py-3 text-text-main placeholder-text-muted focus:ring-2 focus:ring-primary"
                autoFocus
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowCategoryModal(false)} className="flex-1 py-3 rounded-xl font-medium text-text-muted hover:bg-surface-highlight transition-colors">取消</button>
              <button
                onClick={handleAddCategory}
                disabled={loading}
                className="flex-1 py-3 rounded-xl font-bold bg-primary text-white shadow-lg shadow-primary/30 hover:bg-primary-light transition-all active:scale-95 disabled:opacity-50"
              >
                {loading ? '處理中' : '新增'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Budget Modal */}
      {showBudgetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowBudgetModal(false)}></div>
          <div className="bg-surface rounded-3xl p-6 w-full max-w-sm relative z-10 shadow-2xl border border-border animate-fade-in-up">
            <h3 className="text-xl font-bold mb-4 text-text-main">設定本月預算</h3>
            <div className="mb-6">
              <label className="block text-xs font-medium text-text-muted mb-2 uppercase tracking-wide">預算金額</label>
              <input
                type="number"
                value={tempBudget}
                onChange={(e) => setTempBudget(e.target.value)}
                className="w-full bg-input border-none rounded-xl px-4 py-3 text-text-main placeholder-text-muted focus:ring-2 focus:ring-primary font-mono text-lg"
                autoFocus
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowBudgetModal(false)} className="flex-1 py-3 rounded-xl font-medium text-text-muted hover:bg-surface-highlight transition-colors">取消</button>
              <button
                onClick={handleUpdateBudget}
                disabled={loading}
                className="flex-1 py-3 rounded-xl font-bold bg-primary text-white shadow-lg shadow-primary/30 hover:bg-primary-light transition-all active:scale-95 disabled:opacity-50"
              >
                {loading ? '處理中' : '儲存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;