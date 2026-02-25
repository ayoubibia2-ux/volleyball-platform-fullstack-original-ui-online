import React from 'react';
import { Routes, Route } from 'react-router-dom';
import App from './App';
import MatchdayPage from './matchday/MatchdayPage';

import LoginPage from './online/LoginPage';
import AdminPage from './online/AdminPage';
import RegionPage from './online/RegionPage';
import PublicPage from './online/PublicPage';

const Router: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/matchday" element={<MatchdayPage />} />

      {/* Online mode (API + Accounts) */}
      <Route path="/online" element={<LoginPage />} />
      <Route path="/online/admin" element={<AdminPage />} />
      <Route path="/online/region" element={<RegionPage />} />
      <Route path="/online/public" element={<PublicPage />} />
    </Routes>
  );
};

export default Router;
