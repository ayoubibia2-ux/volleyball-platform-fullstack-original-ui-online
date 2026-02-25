import { League, Match } from '../types';

export type Lang = 'en' | 'fr' | 'ar';

const safe = (s: string) =>
  String(s || '')
    .trim()
    .replace(/[\s]+/g, '_')
    .replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]/g, '') // keep Arabic letters too
    .slice(0, 80);

export const categoryFromGender = (gender: any): string => {
  switch (gender) {
    case 'Boys': return 'CADETS';
    case 'Girls': return 'CADETTES';
    case 'Men':
    case 'Women': return 'SENIORS';
    default: return String(gender || '').toUpperCase();
  }
};

export const weekNumberFromRound = (round: string | undefined): string => {
  const r = String(round || '');
  const num = r.replace(/^Week\s+/i, '').replace(/[^0-9]/g, '');
  return num || r || '';
};

export const isoDate = (iso: string) => {
  try { return String(iso).slice(0, 10); } catch { return ''; }
};

export const fileNameWeeklyAppointments = (lang: Lang, league: League, matches: Match[]) => {
  const week = weekNumberFromRound(matches?.[0]?.round);
  const cat = categoryFromGender((league as any)?.gender);
  const date = isoDate(matches?.[0]?.date);
  if (lang === 'fr') return safe(`Convocations_Journee-${week}_${cat}_${date}.pdf`);
  if (lang === 'ar') return safe(`تعيينات_الجولة-${week}_${cat}_${date}.pdf`);
  return safe(`Appointments_Week-${week}_${cat}_${date}.pdf`);
};

export const fileNameReceipt = (lang: Lang, league: League, match: Match) => {
  const cat = categoryFromGender((league as any)?.gender);
  const date = isoDate(match.date);
  const mNo = (match as any).matchNumber ?? '';
  const t1 = safe((match as any)?.team1?.id || (match as any)?.team1?.name || '');
  const t2 = safe((match as any)?.team2?.id || (match as any)?.team2?.name || '');
  if (lang === 'fr') return safe(`Recu_Arbitrage_Match-${mNo}_${t1}_vs_${t2}_${date}_${cat}.pdf`);
  if (lang === 'ar') return safe(`وصل_التحكيم_مباراة-${mNo}_${t1}_ضد_${t2}_${date}_${cat}.pdf`);
  return safe(`Referee_Receipt_Match-${mNo}_${t1}_vs_${t2}_${date}_${cat}.pdf`);
};

export const fileNameWeekReceipts = (lang: Lang, league: League, matches: Match[]) => {
  const week = weekNumberFromRound(matches?.[0]?.round);
  const cat = categoryFromGender((league as any)?.gender);
  const date = isoDate(matches?.[0]?.date);
  if (lang === 'fr') return safe(`Recus_Arbitrage_Journee-${week}_${cat}_${date}.pdf`);
  if (lang === 'ar') return safe(`وصولات_التحكيم_الجولة-${week}_${cat}_${date}.pdf`);
  return safe(`Referee_Receipts_Week-${week}_${cat}_${date}.pdf`);
};

export const fileNameWeekReceiptsZip = (lang: Lang, league: League, matches: Match[]) => {
  const week = weekNumberFromRound(matches?.[0]?.round);
  const cat = categoryFromGender((league as any)?.gender);
  const date = isoDate(matches?.[0]?.date);
  if (lang === 'fr') return safe(`Recus_Arbitrage_Journee-${week}_${cat}_${date}.zip`);
  if (lang === 'ar') return safe(`وصولات_التحكيم_الجولة-${week}_${cat}_${date}.zip`);
  return safe(`Referee_Receipts_Week-${week}_${cat}_${date}.zip`);
};

export const fileNameFullSchedule = (lang: Lang, league: League) => {
  const cat = categoryFromGender((league as any)?.gender);
  const name = safe((league as any)?.name || 'League');
  if (lang === 'fr') return safe(`Programme_Complet_${name}_${cat}.pdf`);
  if (lang === 'ar') return safe(`برنامج_كامل_${name}_${cat}.pdf`);
  return safe(`Full_Schedule_${name}_${cat}.pdf`);
};
