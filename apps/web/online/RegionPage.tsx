import React, { useState } from 'react';
import OnlineLayout from './OnlineLayout';
import { api } from './api';

export default function RegionPage(){
  const [orgId,setOrgId]=useState('seed-region-org');

  const [seasonName,setSeasonName]=useState('2025/2026');
  const [seasonId,setSeasonId]=useState('');
  const [competitionName,setCompetitionName]=useState('Regional League A');
  const [competitionLevel,setCompetitionLevel]=useState('regional');
  const [competitionId,setCompetitionId]=useState('');

  const [groupName,setGroupName]=useState('Group 1');
  const [groupId,setGroupId]=useState('');

  const [clubName,setClubName]=useState('Club Example');
  const [clubId,setClubId]=useState('');

  const [teamName,setTeamName]=useState('Team A');
  const [teamId,setTeamId]=useState('');

  const [homeTeamId,setHomeTeamId]=useState('');
  const [awayTeamId,setAwayTeamId]=useState('');
  const [startTime,setStartTime]=useState(new Date().toISOString());
  const [matches,setMatches]=useState<any[]>([]);

  const [resultMatchId,setResultMatchId]=useState('');
  const [setsText,setSetsText]=useState('1,25,20\n2,23,25\n3,15,13');
  const [standings,setStandings]=useState<any[]>([]);
  const [msg,setMsg]=useState('');

  const inputClass="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700";
  const btn="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700";
  const btn2="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600";

  return (
    <OnlineLayout>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">
        <h2 className="text-xl font-bold mb-2">لوحة العصبة — إنشاء البطولات/الفرق/المباريات + إدخال النتائج</h2>
        <p className="text-xs opacity-70 mb-4">استعملي orgId ديال العصبة. Seed الافتراضي: <span className="px-2 py-1 rounded-full bg-slate-700">seed-region-org</span></p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-4">
            <h3 className="font-bold mb-2">1) Season</h3>
            <label className="text-sm opacity-80">orgId</label>
            <input className={inputClass} value={orgId} onChange={e=>setOrgId(e.target.value)} />
            <label className="text-sm opacity-80 mt-2 block">Season name</label>
            <input className={inputClass} value={seasonName} onChange={e=>setSeasonName(e.target.value)} />
            <div className="mt-3 flex gap-2">
              <button className={btn} onClick={async()=>{
                try{ const s = await api.createSeason({ orgId, name: seasonName }); setSeasonId(s.id); setMsg(`✅ Season: ${s.id}`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Create Season</button>
              {seasonId && <span className="text-xs px-2 py-1 rounded-full bg-slate-700 self-center">{seasonId}</span>}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-4">
            <h3 className="font-bold mb-2">2) Competition</h3>
            <label className="text-sm opacity-80">seasonId</label>
            <input className={inputClass} value={seasonId} onChange={e=>setSeasonId(e.target.value)} placeholder="paste seasonId" />
            <label className="text-sm opacity-80 mt-2 block">Name</label>
            <input className={inputClass} value={competitionName} onChange={e=>setCompetitionName(e.target.value)} />
            <label className="text-sm opacity-80 mt-2 block">Level</label>
            <input className={inputClass} value={competitionLevel} onChange={e=>setCompetitionLevel(e.target.value)} />
            <div className="mt-3 flex gap-2">
              <button className={btn} onClick={async()=>{
                try{ const c = await api.createCompetition({ seasonId, name: competitionName, level: competitionLevel, isPublic: true }); setCompetitionId(c.id); setMsg(`✅ Competition: ${c.id}`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Create Competition</button>
              {competitionId && <span className="text-xs px-2 py-1 rounded-full bg-slate-700 self-center">{competitionId}</span>}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-4">
            <h3 className="font-bold mb-2">3) Group</h3>
            <label className="text-sm opacity-80">competitionId</label>
            <input className={inputClass} value={competitionId} onChange={e=>setCompetitionId(e.target.value)} />
            <label className="text-sm opacity-80 mt-2 block">Group name</label>
            <input className={inputClass} value={groupName} onChange={e=>setGroupName(e.target.value)} />
            <div className="mt-3 flex gap-2">
              <button className={btn} onClick={async()=>{
                try{ const g = await api.createGroup({ competitionId, name: groupName }); setGroupId(g.id); setMsg(`✅ Group: ${g.id}`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Create Group</button>
              {groupId && <span className="text-xs px-2 py-1 rounded-full bg-slate-700 self-center">{groupId}</span>}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-4">
            <h3 className="font-bold mb-2">4) Club & Team</h3>
            <label className="text-sm opacity-80">Club name</label>
            <input className={inputClass} value={clubName} onChange={e=>setClubName(e.target.value)} />
            <div className="mt-3 flex gap-2">
              <button className={btn} onClick={async()=>{
                try{ const c = await api.createClub({ orgId, name: clubName }); setClubId(c.id); setMsg(`✅ Club: ${c.id}`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Create Club</button>
              {clubId && <span className="text-xs px-2 py-1 rounded-full bg-slate-700 self-center">{clubId}</span>}
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm opacity-80">clubId</label>
                <input className={inputClass} value={clubId} onChange={e=>setClubId(e.target.value)} />
              </div>
              <div>
                <label className="text-sm opacity-80">groupId</label>
                <input className={inputClass} value={groupId} onChange={e=>setGroupId(e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm opacity-80">team name</label>
                <input className={inputClass} value={teamName} onChange={e=>setTeamName(e.target.value)} />
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <button className={btn} onClick={async()=>{
                try{ const t = await api.createTeam({ clubId, groupId, name: teamName }); setTeamId(t.id); setMsg(`✅ Team: ${t.id}`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Create Team</button>
              {teamId && <span className="text-xs px-2 py-1 rounded-full bg-slate-700 self-center">{teamId}</span>}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-4 lg:col-span-2">
            <h3 className="font-bold mb-2">5) Matches</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm opacity-80">homeTeamId</label>
                <input className={inputClass} value={homeTeamId} onChange={e=>setHomeTeamId(e.target.value)} placeholder="paste teamId" />
              </div>
              <div>
                <label className="text-sm opacity-80">awayTeamId</label>
                <input className={inputClass} value={awayTeamId} onChange={e=>setAwayTeamId(e.target.value)} placeholder="paste teamId" />
              </div>
              <div>
                <label className="text-sm opacity-80">competitionId</label>
                <input className={inputClass} value={competitionId} onChange={e=>setCompetitionId(e.target.value)} />
              </div>
              <div>
                <label className="text-sm opacity-80">groupId</label>
                <input className={inputClass} value={groupId} onChange={e=>setGroupId(e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm opacity-80">startTime (ISO)</label>
                <input className={inputClass} value={startTime} onChange={e=>setStartTime(e.target.value)} />
              </div>
            </div>

            <div className="mt-3 flex gap-2 flex-wrap">
              <button className={btn} onClick={async()=>{
                try{ const m = await api.createMatch({ competitionId, groupId, homeTeamId, awayTeamId, startTime }); setMsg(`✅ Match: ${m.id}`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Create Match</button>
              <button className={btn2} onClick={async()=>{
                try{ const list = await api.listMatches(competitionId); setMatches(list); setMsg(`✅ Loaded ${list.length} matches`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Load Matches</button>
            </div>

            <div className="mt-3 overflow-auto border border-slate-700 rounded-xl">
              <table className="w-full text-sm">
                <thead><tr className="text-left opacity-80">
                  <th className="py-2 px-2">Time</th><th className="py-2 px-2">Home</th><th className="py-2 px-2">Away</th><th className="py-2 px-2">Id</th>
                </tr></thead>
                <tbody>
                  {matches.map((m:any)=>(
                    <tr key={m.id} className="border-t border-slate-700">
                      <td className="py-2 px-2">{new Date(m.startTime).toLocaleString()}</td>
                      <td className="py-2 px-2">{m.homeTeam?.name}</td>
                      <td className="py-2 px-2">{m.awayTeam?.name}</td>
                      <td className="py-2 px-2 text-xs opacity-80">{m.id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-4">
            <h3 className="font-bold mb-2">6) Submit Result</h3>
            <label className="text-sm opacity-80">matchId</label>
            <input className={inputClass} value={resultMatchId} onChange={e=>setResultMatchId(e.target.value)} placeholder="paste match id" />
            <label className="text-sm opacity-80 mt-2 block">Sets (setNo,home,away per line)</label>
            <textarea className={`${inputClass} h-36`} value={setsText} onChange={e=>setSetsText(e.target.value)} />
            <div className="mt-3 flex gap-2">
              <button className={btn} onClick={async()=>{
                try{
                  const sets = setsText.split(/\r?\n/).filter(Boolean).map(line=>{
                    const [setNo, homePoints, awayPoints] = line.split(',').map(x=>x.trim());
                    return { setNo: Number(setNo), homePoints: Number(homePoints), awayPoints: Number(awayPoints) };
                  });
                  const r = await api.submitResult({ matchId: resultMatchId, sets });
                  setMsg(`✅ Result submitted: ${r.matchId}`);
                }catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Submit</button>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-4">
            <h3 className="font-bold mb-2">Standings</h3>
            <label className="text-sm opacity-80">groupId</label>
            <input className={inputClass} value={groupId} onChange={e=>setGroupId(e.target.value)} />
            <div className="mt-3 flex gap-2">
              <button className={btn2} onClick={async()=>{
                try{ const s = await api.standings(groupId); setStandings(s); setMsg(`✅ Standings loaded: ${s.length}`); }
                catch(e:any){ setMsg(`❌ ${e.message}`); }
              }}>Load Standings</button>
            </div>

            <div className="mt-3 overflow-auto border border-slate-700 rounded-xl">
              <table className="w-full text-sm">
                <thead><tr className="text-left opacity-80"><th className="py-2 px-2">Team</th><th className="py-2 px-2">P</th><th className="py-2 px-2">W</th><th className="py-2 px-2">L</th><th className="py-2 px-2">Pts</th></tr></thead>
                <tbody>
                  {standings.map((r:any)=>(
                    <tr key={r.teamId} className="border-t border-slate-700">
                      <td className="py-2 px-2">{r.team?.name}</td>
                      <td className="py-2 px-2">{r.played}</td>
                      <td className="py-2 px-2">{r.won}</td>
                      <td className="py-2 px-2">{r.lost}</td>
                      <td className="py-2 px-2 font-bold">{r.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {msg && <p className="mt-4 text-sm opacity-90">{msg}</p>}
      </div>
    </OnlineLayout>
  );
}
