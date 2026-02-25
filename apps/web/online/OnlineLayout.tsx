import React from 'react';
import { NavLink } from 'react-router-dom';
import Header from '../components/Header';
import { clearTokens } from './api';

export default function OnlineLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex flex-wrap gap-2 items-center mb-4">
          <NavLink to="/online" className={({isActive}) => `px-3 py-2 rounded-lg border ${isActive?'bg-slate-700 border-slate-600':'bg-slate-800 border-slate-700'}`}>Login</NavLink>
          <NavLink to="/online/admin" className={({isActive}) => `px-3 py-2 rounded-lg border ${isActive?'bg-slate-700 border-slate-600':'bg-slate-800 border-slate-700'}`}>Super Admin</NavLink>
          <NavLink to="/online/region" className={({isActive}) => `px-3 py-2 rounded-lg border ${isActive?'bg-slate-700 border-slate-600':'bg-slate-800 border-slate-700'}`}>Region</NavLink>
          <NavLink to="/online/public" className={({isActive}) => `px-3 py-2 rounded-lg border ${isActive?'bg-slate-700 border-slate-600':'bg-slate-800 border-slate-700'}`}>Public</NavLink>
          <button
            className="ml-auto px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700"
            onClick={() => { clearTokens(); window.location.href = '/online'; }}
          >Logout</button>
        </div>
        {children}
      </div>
    </div>
  );
}
