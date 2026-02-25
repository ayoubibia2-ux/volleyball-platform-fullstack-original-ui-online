import React, { useState } from 'react';
import OnlineLayout from './OnlineLayout';
import { api, setTokens } from './api';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@local.test');
  const [password, setPassword] = useState('Admin123!');
  const [msg, setMsg] = useState('');

  return (
    <OnlineLayout>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">
        <h2 className="text-xl font-bold mb-3">تسجيل الدخول (Online)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-sm opacity-80">Email</label>
            <input className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700"
              value={email} onChange={e=>setEmail(e.target.value)} />
          </div>
          <div>
            <label className="text-sm opacity-80">Password</label>
            <input type="password" className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700"
              value={password} onChange={e=>setPassword(e.target.value)} />
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700"
            onClick={async()=>{
              try{
                const r = await api.login(email, password);
                setTokens(r.accessToken, r.refreshToken);
                const me = await api.me();
                setMsg(`✅ مرحباً ${me.email}`);
              }catch(e:any){ setMsg(`❌ ${e.message}`); }
            }}>Login</button>
          <a className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600" href="/online/region">لوحة العصبة</a>
        </div>
        {msg && <p className="mt-3 text-sm opacity-90">{msg}</p>}
        <p className="mt-3 text-xs opacity-70">ملاحظة: هاد الدخول مربوط مباشرة بالـ API وPostgreSQL (ماشي localStorage).</p>
      </div>
    </OnlineLayout>
  );
}
