import React from 'react';
import { CalendarDays, Trophy } from 'lucide-react';
import { GlobalConfig, Match } from '../types';

interface ResultsPreviewProps {
  id: string;
  config: GlobalConfig;
  matches: Match[];
  tbaLabel: string;
}

const MATCHES_PER_PAGE = 6;

function chunkMatches(matches: Match[]): Match[][] {
  if (matches.length === 0) return [[]];
  const out: Match[][] = [];
  for (let i = 0; i < matches.length; i += MATCHES_PER_PAGE) {
    out.push(matches.slice(i, i + MATCHES_PER_PAGE));
  }
  return out;
}

const ResultsPreview: React.FC<ResultsPreviewProps> = ({ id, config, matches, tbaLabel }) => {
  const { primary, secondary, background, text } = config.theme;
  const pages = chunkMatches(matches);

  return (
    <div id={id} className="flex flex-col gap-10">
      {pages.map((chunk, pageIndex) => {
        const pageDate = config.date || chunk.find((m) => m.dateLabel)?.dateLabel || '';

        return (
          <div
            key={pageIndex}
            className="fixture-page w-[794px] h-[1123px] relative overflow-hidden font-sans mx-auto shadow-2xl"
            style={{
              background: `linear-gradient(180deg, ${background} 0%, #020617 100%)`,
              color: text,
            }}
          >
            {/* Background accents */}
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 30% 10%, rgba(255,255,255,0.08), transparent 45%), radial-gradient(circle at 80% 30%, rgba(255,255,255,0.06), transparent 55%)',
              }}
            />
            <div
              className="absolute -top-24 -left-24 w-[520px] h-[520px] rotate-12 rounded-[120px] opacity-20"
              style={{ background: `linear-gradient(135deg, ${secondary}, transparent)` }}
            />
            <div
              className="absolute -bottom-40 -right-32 w-[720px] h-[720px] -rotate-12 rounded-[160px] opacity-20"
              style={{ background: `linear-gradient(135deg, ${secondary}, transparent)` }}
            />

            {/* HEADER */}
            <div className="relative z-10 pt-10 px-10">
              <div className="flex items-start justify-between">
                <div className="w-28 h-28 flex items-center justify-center">
                  {config.leagueLogo ? (
                    <img
                      src={config.leagueLogo}
                      alt="League"
                      className="w-full h-full object-contain drop-shadow-2xl"
                    />
                  ) : (
                    <div className="w-full h-full rounded-xl border border-white/10 flex items-center justify-center opacity-50">
                      <Trophy size={40} />
                    </div>
                  )}
                </div>

                <div className="flex-1 px-6 text-center">
                  <div className="inline-flex items-center justify-center px-5 py-1 rounded-full border border-white/10 bg-black/30 backdrop-blur-md shadow-lg">
                    <span
                      className="text-xs font-black tracking-[0.35em] uppercase"
                      style={{ color: primary }}
                    >
                      {config.subTitle}
                    </span>
                  </div>

                  <h1
                    className="mt-5 text-2xl font-extrabold tracking-wide uppercase leading-tight"
                    style={{ textShadow: '0 10px 30px rgba(0,0,0,0.55)' }}
                  >
                    {config.mainTitle}
                  </h1>

                  <div className="mt-4 w-24 h-1 rounded-full mx-auto" style={{ backgroundColor: primary }} />
                </div>

                <div className="w-28 h-28 flex items-center justify-center">
                  {config.federationLogo ? (
                    <img
                      src={config.federationLogo}
                      alt="Federation"
                      className="w-full h-full object-contain drop-shadow-2xl"
                    />
                  ) : (
                    <div className="w-full h-full" />
                  )}
                </div>
              </div>

              {pageDate && (
                <div className="mt-6 flex items-center justify-center">
                  <div
                    className="inline-flex items-center gap-2 px-6 py-1 rounded-full border shadow-lg bg-black/25 backdrop-blur-md"
                    style={{ borderColor: primary }}
                  >
                    <CalendarDays size={14} style={{ color: primary }} />
                    <span className="text-[11px] font-bold tracking-[0.25em] uppercase">{pageDate}</span>
                  </div>
                </div>
              )}
            </div>

            {/* RESULTS LIST */}
            <div className="relative z-10 px-10 mt-10 flex flex-col gap-6">
              {chunk.map((match, i) => {
                const matchNumber = ((pageIndex * MATCHES_PER_PAGE) + i + 1).toString().padStart(2, '0');
                const score = (match.isFinished || match.homeScore || match.awayScore)
                  ? `${match.homeScore}-${match.awayScore}`
                  : '—';

                const sets = (match.setScores || []).filter(Boolean).join('  •  ');

                return (
                  <div key={match.id} className="relative">
                    <div className="absolute left-10 right-10 -bottom-3 h-10 rounded-[28px] bg-white/10 blur-md" />

                    <div className="relative z-10 rounded-2xl overflow-hidden shadow-2xl">
                      <div
                        className="h-10 px-6 flex items-center justify-between"
                        style={{ background: `linear-gradient(90deg, rgba(0,0,0,0.35), rgba(255,255,255,0.06))` }}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">MATCH</span>
                          <span className="text-sm font-extrabold tracking-wide" style={{ color: primary }}>N0.{matchNumber}</span>
                          {match.poolName && (
                            <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-white/60">
                              • {match.poolName}
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-white/80 px-4 py-1 rounded-full bg-black/25 border border-white/10">
                          {match.groupName}
                        </div>
                      </div>

                      <div
                        className="h-[108px] flex items-stretch"
                        style={{
                          background: `linear-gradient(90deg, ${secondary} 0%, rgba(0,0,0,0.15) 50%, ${secondary} 100%)`,
                        }}
                      >
                        <div className="flex-1 flex items-center justify-end gap-3 pr-5">
                          <div className="text-right">
                            <div className="text-xl font-black uppercase tracking-wider leading-tight">{match.homeTeam}</div>
                          </div>
                          <div className="w-14 h-14 rounded-full bg-white/95 p-2 shadow-xl flex items-center justify-center">
                            {match.homeLogo ? (
                              <img src={match.homeLogo} alt="Home" className="w-full h-full object-contain" />
                            ) : (
                              <div className="w-full h-full rounded-full bg-gray-200" />
                            )}
                          </div>
                        </div>

                        <div className="w-56 flex flex-col items-center justify-center border-x border-white/10 bg-black/15">
                          <div className="text-5xl font-black tracking-tight leading-none">{score}</div>
                          {sets && (
                            <div className="mt-2 text-[11px] font-semibold text-white/70 tracking-wide text-center px-3">
                              {sets}
                            </div>
                          )}
                        </div>

                        <div className="flex-1 flex items-center justify-start gap-3 pl-5">
                          <div className="w-14 h-14 rounded-full bg-white/95 p-2 shadow-xl flex items-center justify-center">
                            {match.awayLogo ? (
                              <img src={match.awayLogo} alt="Away" className="w-full h-full object-contain" />
                            ) : (
                              <div className="w-full h-full rounded-full bg-gray-200" />
                            )}
                          </div>
                          <div className="text-left">
                            <div className="text-xl font-black uppercase tracking-wider leading-tight">{match.awayTeam}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 text-center">
                      {match.referees && match.referees.some((r) => r.trim() !== '') ? (
                        <div className="text-[10px] font-semibold text-white/70 italic">
                          {match.referees.filter((r) => r.trim() !== '').join(' • ')}
                        </div>
                      ) : (
                        <div className="text-[10px] font-semibold text-white/50 italic">{tbaLabel}</div>
                      )}
                    </div>
                  </div>
                );
              })}

              {matches.length === 0 && (
                <div className="h-40 flex items-center justify-center text-white/60 border border-white/10 rounded-2xl bg-black/20">
                  <span className="text-lg">No results</span>
                </div>
              )}
            </div>

            <div className="absolute bottom-7 left-0 right-0 z-10 text-center">
              <div className="text-white/30 text-sm font-bold tracking-widest">{config.hashtag}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ResultsPreview;
