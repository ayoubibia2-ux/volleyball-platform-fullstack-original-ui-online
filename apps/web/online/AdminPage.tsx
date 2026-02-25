import React, { useEffect, useState } from 'react';
import OnlineLayout from './OnlineLayout';
import { api } from './api';

const roles = [
  'SUPER_ADMIN','FEDERATION_ADMIN','REGION_ADMIN','COMMITTEE_ADMIN','REFEREE','CLUB_MANAGER','VIEWER'
];

export default function AdminPage() {
  const [users,setUsers]=useState<any[]>([]);
  const [orgs,setOrgs]=useState<any[]>([]);
  const [msg,setMsg]=useState('');

  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [name,setName]=useState('');
  const [orgId,setOrgId]=useState('seed-region-org');
  const [role,setRole]=useState('REGION_ADMIN');

  async function refresh(){
    try{
      const [u,o] = await Promise.all([api.adminUsers(), api.adminOrgs()]);
      setUsers(u); setOrgs(o);
    }catch(e:any){ setMsg(e.message); }
  }

  useEffect(()=>{ refresh(); },[]);

  return (
    <OnlineLayout>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">
          <h2 className="text-xl font-bold mb-2">Super Admin — إنشاء الحسابات</h2>
          <p className="text-xs opacity-70 mb-3">هنا كتقدري تنشئي حسابات للأندية ولجنة الحكام (مركزية/عصبة) وتعيّنيهم فـ Org مع Role.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-sm opacity-80">Email</label>
              <input className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700" value={email} onChange={e=>setEmail(e.target.value)} />
            </div>
            <div>
              <label className="text-sm opacity-80">Password</label>
              <input className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700" value={password} onChange={e=>setPassword(e.target.value)} />
            </div>
            <div>
              <label className="text-sm opacity-80">Name</label>
              <input className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700" value={name} onChange={e=>setName(e.target.value)} />
            </div>
            <div>
              <label className="text-sm opacity-80">Org</label>
              <select className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700" value={orgId} onChange={e=>setOrgId(e.target.value)}>
                {orgs.map((o:any)=>(<option key={o.id} value={o.id}>{o.name} ({o.type})</option>))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm opacity-80">Role</label>
              <select className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700" value={role} onChange={e=>setRole(e.target.value)}>
                {roles.map(r=>(<option key={r} value={r}>{r}</option>))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700"
              onClick={async()=>{
                try{
                  const u = await api.adminCreateUser({ email, password, name, orgId, role });
                  setMsg(`✅ created ${u.email}`);
                  setEmail(''); setPassword(''); setName('');
                  await refresh();
                }catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Create user</button>
            <button className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600" onClick={refresh}>Refresh</button>
          </div>

          {msg && <p className="mt-2 text-sm opacity-90">{msg}</p>}
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">
          <h3 className="text-lg font-bold mb-2">Users</h3>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left opacity-80">
                  <th className="py-2">Email</th>
                  <th className="py-2">Name</th>
                  <th className="py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u:any)=>(
                  <tr key={u.id} className="border-t border-slate-700">
                    <td className="py-2">{u.email}</td>
                    <td className="py-2">{u.name || '-'}</td>
                    <td className="py-2">{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs opacity-70">ملاحظة: إنشاء Organizations يتم عبر API /orgs (حالياً). نقدر نضيف زر Create Org فالواجهة فالإصدار الجاي.</p>
        </div>
      </div>
    </OnlineLayout>
  );
}
