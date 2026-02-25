import React, { useEffect, useState } from 'react';
import OnlineLayout from './OnlineLayout';
import { api } from './api';

export default function PublicPage(){
  const [competitions,setCompetitions]=useState<any[]>([]);
  const [msg,setMsg]=useState('');
  useEffect(()=>{
    api.publicCompetitions().then(setCompetitions).catch((e:any)=>setMsg(e.message));
  },[]);

  return (
    <OnlineLayout>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">
        <h2 className="text-xl font-bold mb-2">Public (Read)</h2>
        <p className="text-xs opacity-70 mb-3">قائمة البطولات المعلنة (للأندية والجمهور). الترتيب الكامل نقدر نعرضوه حسب groupId.</p>
        {msg && <p className="text-sm">{msg}</p>}
        <ul className="space-y-2">
          {competitions.map((c:any)=>(
            <li key={c.id} className="bg-slate-900/40 border border-slate-700 rounded-xl p-3">
              <div className="text-sm opacity-80">{c.level}</div>
              <div className="font-bold">{c.name}</div>
              <div className="text-xs opacity-70">{c.id}</div>
            </li>
          ))}
        </ul>
      </div>
    </OnlineLayout>
  );
}
