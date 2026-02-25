// services/excelExportService.ts
import { Match, League, Referee } from '../types';

// We keep this as a lazy import so it doesn't slow initial load.
async function loadXlsx() {
  // @ts-ignore
  const mod = await import('xlsx');
  return mod;
}

function sanitizeFileName(name: string) {
  return name.replace(/[\\/:*?"<>|]+/g, '-').trim();
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
}

function nameById(referees: Referee[], id?: string) {
  if (!id) return '';
  return referees.find(r => r.id === id)?.name || id;
}

async function saveBytes(fileName: string, bytes: Uint8Array) {
  const vbFile = (window as any)?.vbFile;
  if (vbFile?.saveBytes) {
    await vbFile.saveBytes(fileName, bytes);
    return;
  }

  // Web fallback
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportRefereeAssignmentsToExcel(
  league: League,
  matches: Match[],
  referees: Referee[],
  fileName: string
) {
  const XLSX = await loadXlsx();

  const rows = matches
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(m => {
      const assigned = (m as any).assignedReferees || {};
      return {
        League: league.name,
        Phase: m.phase || '',
        Round: m.round || '',
        Date: formatDate(m.date),
        Time: formatTime(m.date),
        Location: m.location || '',
        Home: m.team1?.name || '',
        Away: m.team2?.name || '',
        MatchNo: m.matchNumber || '',
        '1er Arbitre': nameById(referees, assigned.main),
        '2ème Arbitre': nameById(referees, assigned.assistant1),
        Marqueur: nameById(referees, assigned.table),
      };
    });

  const ws = XLSX.utils.json_to_sheet(rows);
  // column widths
  ws['!cols'] = [
    { wch: 24 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 8 }, { wch: 20 },
    { wch: 22 }, { wch: 22 }, { wch: 8 }, { wch: 18 }, { wch: 18 }, { wch: 18 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Assignments');

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const bytes = new Uint8Array(out as ArrayBuffer);

  const safe = sanitizeFileName(fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
  await saveBytes(safe, bytes);
}

export async function exportScheduleToExcel(
  league: League,
  matches: Match[],
  fileName: string
) {
  const XLSX = await loadXlsx();

  const rows = matches
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(m => ({
      League: league.name,
      Phase: m.phase || '',
      Round: m.round || '',
      Date: formatDate(m.date),
      Time: formatTime(m.date),
      Location: m.location || '',
      Home: m.team1?.name || '',
      Away: m.team2?.name || '',
      MatchNo: m.matchNumber || '',
      Postponed: Boolean((m as any).postponed) && !(m as any).isFinal ? 'YES' : '',
    }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 24 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 8 }, { wch: 22 },
    { wch: 22 }, { wch: 22 }, { wch: 8 }, { wch: 10 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Schedule');

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const bytes = new Uint8Array(out as ArrayBuffer);

  const safe = sanitizeFileName(fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
  await saveBytes(safe, bytes);
}
