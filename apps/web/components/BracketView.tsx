// components/BracketView.tsx
import React from 'react';
import { League, Match, Team } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { ShieldExclamationIcon } from './icons/ShieldExclamationIcon';
import { 
    BrazilFlag, SloveniaFlag, PolandFlag, ItalyFlag, JapanFlag, USAFlag,
    CanadaFlag, FranceFlag, ArgentinaFlag, SerbiaFlag, ChinaFlag, TurkeyFlag,
} from './flags';

const flagComponents: { [key: string]: React.FC<React.SVGProps<SVGSVGElement>> } = {
    BRA: BrazilFlag, SLO: SloveniaFlag, POL: PolandFlag, ITA: ItalyFlag, JPN: JapanFlag, USA: USAFlag,
    CAN: CanadaFlag, FRA: FranceFlag, ARG: ArgentinaFlag, SRB: SerbiaFlag, CHN: ChinaFlag, TUR: TurkeyFlag,
};

const TeamRow: React.FC<{ team: Team | null, score: number | null, isWinner: boolean }> = ({ team, score, isWinner }) => {
    if (!team) {
        return (
            <div className="flex items-center justify-between h-8 px-3">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-4 bg-gray-200 rounded-sm" />
                    <span className="text-sm text-gray-400">TBD</span>
                </div>
            </div>
        );
    }
    const FlagComponent = flagComponents[team.id];

    return (
        <div className="flex items-center justify-between h-8 px-3">
            <div className="flex items-center gap-2">
                {FlagComponent ? <FlagComponent className="w-6 h-4" /> : <div className="w-6 h-4 bg-gray-200 rounded-sm" />}
                <span className={`text-sm ${isWinner ? 'font-bold text-black' : 'text-gray-600'}`}>{team.name}</span>
            </div>
            {score !== null && <span className={`font-bold ${isWinner ? 'text-black' : 'text-gray-500'}`}>{score}</span>}
        </div>
    );
};

// FIX: Add `style` prop to allow dynamic positioning.
const MatchCard: React.FC<{ match: Match | null, className?: string, style?: React.CSSProperties }> = ({ match, className, style }) => {
    if (!match) {
        return (
             <div className={`w-64 h-[88px] bg-gray-100 border border-gray-200 rounded flex flex-col justify-center ${className}`} style={style}>
                <TeamRow team={null} score={null} isWinner={false} />
                <div className="h-px bg-gray-200 mx-3 my-1"></div>
                <TeamRow team={null} score={null} isWinner={false} />
            </div>
        );
    }
    
    const isWinner1 = match.isFinal && match.team1Sets > match.team2Sets;
    const isWinner2 = match.isFinal && match.team2Sets > match.team1Sets;

    return (
        <div className={`w-64 h-[88px] bg-white border border-gray-300 rounded shadow-sm flex flex-col justify-center ${className}`} style={style}>
            <TeamRow team={match.team1} score={match.isFinal ? match.team1Sets : null} isWinner={isWinner1} />
            <div className="h-px bg-gray-200 mx-3 my-1"></div>
            <TeamRow team={match.team2} score={match.isFinal ? match.team2Sets : null} isWinner={isWinner2} />
        </div>
    );
};

const BracketView: React.FC<{ league: League | null }> = ({ league }) => {
    const { t } = useTranslation();

    const bracketData = React.useMemo(() => {
        if (!league) return null;

        const allKnockoutRounds = [
            { key: 'round-of-16', names: ['round of 16', '1/8 final', 'دور الستة عشر', 'دور ال 16', 'دور الـ 16', t('round-of-16').toLowerCase()], title: t('round-of-16') },
            { key: 'quarter-finals', names: ['quarter-final', 'quarterfinal', '1/4 final', 'ربع نهائي', 'ربع النهائي', 'دور الثمانية', 'دور ال 8', t('quarter-finals').toLowerCase()], title: t('quarter-finals') },
            { key: 'semi-finals', names: ['semi-final', 'semifinal', '1/2 final', 'نصف نهائي', 'نصف النهائي', 'دور الأربعة', 'دور ال 4', t('semi-finals').toLowerCase()], title: t('semi-finals') },
        ];
        
        const normalize = (str: string) => str.toLowerCase().replace(/[-_\s]/g, '');

        const stages = allKnockoutRounds.map(roundDef => {
            const normalizedNames = roundDef.names.map(normalize);
            const matchesForRound = league.matches.filter(m => 
                normalizedNames.some(name => normalize(m.round).includes(name))
            );
            return {
                title: roundDef.title,
                matches: matchesForRound.length > 0 ? matchesForRound.sort((a, b) => (a.matchNumber || 0) - (b.matchNumber || 0)) : [],
            };
        }).filter(stage => stage.matches.length > 0);

        const finalMatch = league.matches.find(m => {
            const normalizedRound = normalize(m.round);
            const isFinal = normalizedRound.includes(normalize(t('final'))) || normalizedRound.includes('final') || normalizedRound.includes(normalize(t('final-match')));
            const isNotSemi = !normalize(m.round).includes(normalize(t('semi-finals')));
            const isNotOtherFinal = !normalizedRound.includes('3rd') && !normalizedRound.includes('place');
            return isFinal && isNotSemi && isNotOtherFinal;
        });

        const thirdPlaceMatch = league.matches.find(m => {
            const normalizedRound = normalize(m.round);
            return normalizedRound.includes('3rd') || normalizedRound.includes(normalize(t('3rd-place')));
        });
        
        if (stages.length === 0 && !finalMatch) return null;

        const allRounds = [...stages];
        if (finalMatch) {
            allRounds.push({ title: t('final'), matches: [finalMatch] });
        }
        
        return { rounds: allRounds, thirdPlaceMatch };
    }, [league, t]);

    if (!league) {
        return <div className="text-center py-20 text-gray-400">{t('pleaseSelectLeague')}</div>;
    }
    
    if (!bracketData) {
        return (
            <div className="bg-white rounded-lg p-6 mt-6">
                <div className="text-center py-12 text-gray-500">
                    <ShieldExclamationIcon className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                    <h2 className="text-2xl font-bold mb-2">{t('noDataForChart')}</h2>
                    <p>This league does not have bracket-style matches (e.g., 'Round of 16', 'Quarter-finals').</p>
                </div>
            </div>
        );
    }
    
    const { rounds, thirdPlaceMatch } = bracketData;
    const MATCH_HEIGHT = 88;
    const CONNECTOR_WIDTH = 48;

    return (
        <div className="bg-white rounded-lg p-6 mt-6">
            <div className="overflow-x-auto p-4">
                <div className="flex justify-center items-start min-w-max">
                    {rounds.map((round, roundIndex) => (
                        <React.Fragment key={round.title}>
                            <div className="flex flex-col items-center">
                                <h2 className="text-lg font-bold text-gray-500 uppercase tracking-widest mb-6 h-8 flex items-center">{round.title}</h2>
                                <div className="flex flex-col">
                                    {round.matches.map((match, matchIndex) => {
                                        const totalPreviousMatches = rounds.slice(0, roundIndex).reduce((sum, r) => sum + r.matches.length, 0);
                                        const isFirstMatchInPair = matchIndex % 2 === 0;
                                        
                                        const v_gap = Math.pow(2, roundIndex) * (MATCH_HEIGHT / 2) + Math.pow(2, roundIndex - 1) * 32 - 16;
                                        const p_top = Math.pow(2, roundIndex) * (MATCH_HEIGHT / 2) + Math.pow(2, roundIndex - 1) * 16 - (MATCH_HEIGHT / 2);

                                        return (
                                            <MatchCard 
                                                key={match.id} 
                                                match={match} 
                                                className={matchIndex > 0 ? (isFirstMatchInPair ? `mt-[${v_gap}px]` : `mt-[32px]`) : (roundIndex > 0 ? `mt-[${p_top}px]` : '')}
                                                style={{ marginTop: matchIndex > 0 ? (isFirstMatchInPair ? v_gap : 32) : (roundIndex > 0 ? p_top : 0) }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                            
                            {/* Connectors */}
                            {roundIndex < rounds.length - 1 && (
                                <div className="flex flex-col" style={{ width: CONNECTOR_WIDTH }}>
                                     <div className="h-8 mb-6" /> {/* Spacer for title */}
                                     {Array.from({ length: round.matches.length / 2 }).map((_, pairIndex) => {
                                         const p_top = Math.pow(2, roundIndex) * (MATCH_HEIGHT / 2) + Math.pow(2, roundIndex - 1) * 16 - (MATCH_HEIGHT / 2);
                                         const connector_h = MATCH_HEIGHT + 32;
                                         const connector_mt = Math.pow(2, roundIndex) * (MATCH_HEIGHT + 32);

                                         return (
                                            <div key={pairIndex} className="relative" style={{ 
                                                height: connector_h, 
                                                marginTop: pairIndex === 0 ? p_top + (MATCH_HEIGHT / 2) : connector_mt 
                                            }}>
                                                <div className="absolute top-0 left-0 w-1/2 h-px bg-gray-400"></div>
                                                <div className="absolute bottom-0 left-0 w-1/2 h-px bg-gray-400"></div>
                                                <div className="absolute top-0 left-1/2 w-px h-full bg-gray-400"></div>
                                                <div className="absolute top-1/2 left-1/2 w-1/2 h-px bg-gray-400"></div>
                                            </div>
                                         );
                                     })}
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                    {thirdPlaceMatch && (
                        <div className="flex flex-col items-center ml-12 self-center">
                             <h2 className="text-lg font-bold text-gray-500 uppercase tracking-widest mb-6 h-8 flex items-center">{t('3rd-place')}</h2>
                             <MatchCard match={thirdPlaceMatch} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BracketView;
