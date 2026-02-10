import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface/95 dark:bg-surface/95 backdrop-blur-xl border-t border-border pb-safe-bottom z-50 rounded-t-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] dark:shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.5)] transition-colors duration-300">
      <div className="flex justify-around items-center h-20 max-w-md mx-auto px-6">
        <button 
          onClick={() => navigate('/')}
          className={`flex flex-col items-center justify-center w-20 space-y-1.5 group transition-colors ${isActive('/') ? 'text-primary' : 'text-text-muted hover:text-text-main'}`}
        >
          <div className="relative">
             {isActive('/') && (
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-full shadow-[0_0_8px_rgba(107,78,255,0.5)]"></div>
             )}
            <span className={`material-symbols-outlined text-[32px] transition-transform group-active:scale-90 ${isActive('/') ? 'filled drop-shadow-[0_0_8px_rgba(107,78,255,0.5)]' : ''}`}>home</span>
          </div>
        </button>

        <button 
          onClick={() => navigate('/analysis')}
          className={`flex flex-col items-center justify-center w-20 space-y-1.5 group transition-colors ${isActive('/analysis') ? 'text-primary' : 'text-text-muted hover:text-text-main'}`}
        >
          <div className="relative">
            {isActive('/analysis') && (
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-full shadow-[0_0_8px_rgba(107,78,255,0.5)]"></div>
             )}
            <span className={`material-symbols-outlined text-[32px] transition-transform group-active:scale-90 ${isActive('/analysis') ? 'filled drop-shadow-[0_0_8px_rgba(107,78,255,0.5)]' : ''}`}>bar_chart</span>
          </div>
        </button>

        <button 
          onClick={() => navigate('/profile')}
          className={`flex flex-col items-center justify-center w-20 space-y-1.5 group transition-colors ${isActive('/profile') ? 'text-primary' : 'text-text-muted hover:text-text-main'}`}
        >
          <div className="relative">
             {isActive('/profile') && (
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-full shadow-[0_0_8px_rgba(107,78,255,0.5)]"></div>
             )}
            <span className={`material-symbols-outlined text-[32px] transition-transform group-active:scale-90 ${isActive('/profile') ? 'filled drop-shadow-[0_0_8px_rgba(107,78,255,0.5)]' : ''}`}>person</span>
          </div>
        </button>
      </div>
    </nav>
  );
};

export default BottomNav;
