import React from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Analysis from './pages/Analysis';
import Profile from './pages/Profile';
import BottomNav from './components/BottomNav';

const AppContent: React.FC = () => {
  return (
    <div className="max-w-md mx-auto relative min-h-screen shadow-2xl overflow-hidden bg-background transition-colors duration-300">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/analysis" element={<Analysis />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
      <BottomNav />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <AppContent />
    </HashRouter>
  );
};

export default App;
