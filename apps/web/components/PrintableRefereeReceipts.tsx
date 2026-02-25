import React, { useMemo } from 'react';
import { League, Match } from '../types';

interface PrintableRefereeReceiptsProps {
  league: League;
  match: Match;
  amount: number;
  amountWords?: string;
  seasonLabel?: string; // e.g. "2024/2025"
}

const titleCase = (s: string) =>
  s
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

// Basic French number-to-words (0..999999). Good enough for referee fees.
const numberToFrenchWords = (n: number): string => {
  const num = Math.round(Math.abs(n));

  const units = [
    'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
    'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize',
    'dix-sept', 'dix-huit', 'dix-neuf'
  ];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

  const twoDigits = (x: number): string => {
    if (x < 20) return units[x];
    const t = Math.floor(x / 10);
    const u = x % 10;

    if (t === 7 || t === 9) {
      // 70-79 => 60 + 10..19, 90-99 => 80 + 10..19
      const base = t === 7 ? 60 : 80;
      return `${twoDigits(base)}-${twoDigits(10 + u)}`;
    }

    if (t === 8 && u === 0) return 'quatre-vingts';
    if (u === 0) return tens[t];
    if (u === 1 && (t === 1 || t === 2 || t === 3 || t === 4 || t === 5 || t === 6)) {
      return `${tens[t]} et un`;
    }
    return `${tens[t]}-${units[u]}`;
  };

  const threeDigits = (x: number): string => {
    if (x < 100) return twoDigits(x);
    const h = Math.floor(x / 100);
    const r = x % 100;
    const hundred = h === 1 ? 'cent' : `${units[h]} cent`;
    if (r === 0) return h > 1 ? `${hundred}s` : hundred;
    return `${hundred} ${twoDigits(r)}`;
  };

  const words = (() => {
    if (num < 1000) return threeDigits(num);
    if (num < 1000000) {
      const th = Math.floor(num / 1000);
      const r = num % 1000;
      const thousand = th === 1 ? 'mille' : `${threeDigits(th)} mille`;
      if (r === 0) return thousand;
      return `${thousand} ${threeDigits(r)}`;
    }
    return `${num}`; // fallback
  })();

  return words;
};

const seasonFromDate = (d: Date) => {
  // Common sports season convention (Aug -> next year). Adjust if you want.
  const y = d.getFullYear();
  const start = d.getMonth() >= 7 ? y : y - 1;
  return `${start}/${start + 1}`;
};

const formatFrenchDate = (iso: string) => {
  const d = new Date(iso);
  try {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
};

const Receipt: React.FC<{
  league: League;
  match: Match;
  clubCode: string;
  categoryLabel: string;
  dayLabel: string;
  dateLabel: string;
  amountDigits: string;
  amountLetters: string;
  seasonLabel: string;
}> = ({ league, clubCode, categoryLabel, dayLabel, dateLabel, amountDigits, amountLetters, seasonLabel, match }) => {
  const leagueTitle = league?.name || 'Ligue';
  return (
    <div className="receipt-card border-2 border-theme rounded-md break-inside-avoid h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="w-16 h-16 flex items-center justify-center">
          {league.logoUrl ? (
            <img src={league.logoUrl} alt="logo" className="w-16 h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 border border-gray-300 rounded" />
          )}
        </div>
        <div className="text-center flex-1 px-2 min-w-0">
          <div className="receipt-league-title text-sm font-semibold text-theme break-words leading-tight">{leagueTitle}</div>
          <div className="text-2xl font-extrabold mt-1">Reçu d'Arbitrage</div>
        </div>
        <div className="w-16 h-16 flex items-center justify-center">
          <div className="receipt-season-box border border-theme px-3 py-2 text-sm font-bold text-theme rounded">
            Saison sportive<br />{seasonLabel}
          </div>
        </div>
      </div>

      <table className="w-full border-2 border-gray-700 text-base border-collapse">
        <tbody>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base w-1/2">Club</td>
            <td className="border-2 border-gray-700 p-3 font-bold text-theme text-center text-lg">{clubCode}</td>
          </tr>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base">Catégorie</td>
            <td className="border-2 border-gray-700 p-3 text-center font-bold text-lg">{categoryLabel}</td>
          </tr>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base">Rencontre</td>
            <td className="border-2 border-gray-700 p-3 text-center font-bold text-lg">{match.team1.id} / {match.team2.id}</td>
          </tr>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base">N° Match</td>
            <td className="border-2 border-gray-700 p-3 text-center font-bold text-lg">{match.matchNumber}</td>
          </tr>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base">Journée</td>
            <td className="border-2 border-gray-700 p-3 text-center font-bold text-lg">{dayLabel}</td>
          </tr>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base">Date</td>
            <td className="border-2 border-gray-700 p-3 text-center font-bold text-lg">{dateLabel}</td>
          </tr>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base">Montant en chiffres (Dh)</td>
            <td className="border-2 border-gray-700 p-3 text-center font-extrabold text-red-600 text-xl">{amountDigits}</td>
          </tr>
          <tr>
            <td className="border-2 border-gray-700 p-3 font-bold text-base">Montant en lettres (Dh)</td>
            <td className="border-2 border-gray-700 p-3 text-center font-bold text-base">{amountLetters}</td>
          </tr>
        </tbody>
      </table>

      {/* Signature and Stamp Section */}
      <div className="receipt-signature mt-12 pt-4 flex justify-between items-center px-4">
        {/* Referee Signature */}
        <div className="flex-1 text-center">
          <div className="border-2 border-theme rounded px-8 py-4 text-center font-bold text-base inline-block">
            اسم و توقيع الحكم
          </div>
        </div>

        {/* Referee Committee Stamp */}
        <div className="flex-1 flex justify-center">
          {league.refereesCommitteeStampUrl ? (
            <img src={league.refereesCommitteeStampUrl} alt="Stamp" className="w-24 h-24 object-contain" />
          ) : (
            <div className="w-24 h-24 border-2 border-dashed border-gray-400 rounded-full flex items-center justify-center text-xs text-gray-400">
              Stamp
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PrintableRefereeReceipts: React.FC<PrintableRefereeReceiptsProps> = ({ league, match, amount, amountWords, seasonLabel }) => {
  const computedSeason = useMemo(() => {
    if (seasonLabel) return seasonLabel;
    const d = new Date(match.date);
    return seasonFromDate(d);
  }, [seasonLabel, match.date]);

  const categoryLabel = useMemo(() => {
    // "Catégorie" in the receipt should follow the league "Who plays" selector (Men/Women/Boys/Girls)
    // Mapping requested by the user to match volleyball categories:
    // Boys  -> CADETS
    // Girls -> CADETTES
    // Men/Women -> SENIORS
    switch (league.gender) {
      case 'Boys':
        return 'CADETS';
      case 'Girls':
        return 'CADETTES';
      case 'Men':
      case 'Women':
        return 'SENIORS';
      default:
        return String((league.gender as any) || '').toUpperCase();
    }
  }, [league.gender]);

  const dayLabel = useMemo(() => {
    // match.round can be like "Week 1" or "1"
    const r = match.round || '';
    const num = r.replace(/^Week\s+/i, '');
    return num || r || '';
  }, [match.round]);

  const dateLabel = useMemo(() => formatFrenchDate(match.date), [match.date]);

  const amountDigits = useMemo(() => {
    const asInt = Number.isFinite(amount) ? Math.round(amount) : 0;
    return `${asInt}`;
  }, [amount]);

  const amountLetters = useMemo(() => {
    // If the user typed the amount in letters, keep it EXACTLY as typed (to match the PDF).
    const typed = (amountWords || '').trim();
    if (typed.length > 0) return typed;

    // Otherwise, generate "<Words> Dirhams".
    const base = titleCase(numberToFrenchWords(amount));
    return `${base} Dirhams`;
  }, [amount, amountWords]);

  return (
    <div className="receipt-print bg-white text-black">
      {/* Use CSS grid (prints more reliably than flex gap in some browsers) */}
      <div className="receipt-grid grid grid-cols-2">
        <div className="receipt-col">
          <Receipt
            league={league}
            match={match}
            clubCode={match.team1.id}
            categoryLabel={categoryLabel}
            dayLabel={dayLabel}
            dateLabel={dateLabel}
            amountDigits={amountDigits}
            amountLetters={amountLetters}
            seasonLabel={computedSeason}
          />
        </div>
        <div className="receipt-col">
          <Receipt
            league={league}
            match={match}
            clubCode={match.team2.id}
            categoryLabel={categoryLabel}
            dayLabel={dayLabel}
            dateLabel={dateLabel}
            amountDigits={amountDigits}
            amountLetters={amountLetters}
            seasonLabel={computedSeason}
          />
        </div>
      </div>
    </div>
  );
};

export default PrintableRefereeReceipts;
