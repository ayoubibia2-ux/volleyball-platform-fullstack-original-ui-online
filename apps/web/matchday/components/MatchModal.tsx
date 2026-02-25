import React, { useState, useEffect } from 'react';
import { Match, SavedTeam, SavedReferee } from '../types';
import { Button } from './Button';
import { X, ChevronDown, Calendar, MapPin, Check, Save } from 'lucide-react';

interface MatchModalProps {
  isOpen: boolean;
  match: Match | null;
  savedTeams: SavedTeam[];
  savedReferees: SavedReferee[];
  onClose: () => void;
  onSave: (match: Match) => void;
  labels: any;
  lang: string;
}

const MatchModal: React.FC<MatchModalProps> = ({
  isOpen,
  match,
  savedTeams,
  savedReferees,
  onClose,
  onSave,
  labels,
  lang
}) => {
  const [formData, setFormData] = useState<Match | null>(null);

  useEffect(() => {
    if (match) {
      setFormData({ ...match });
    }
  }, [match]);

  if (!isOpen || !formData) return null;

  const handleTeamChange = (e: React.ChangeEvent<HTMLInputElement>, side: 'home' | 'away') => {
    const value = e.target.value;
    const savedTeam = savedTeams.find(t => t.name === value);
    
    const updates: Partial<Match> = {
        [side === 'home' ? 'homeTeam' : 'awayTeam']: value
    };

    if (savedTeam) {
        if (savedTeam.logo) {
            updates[side === 'home' ? 'homeLogo' : 'awayLogo'] = savedTeam.logo;
        }
        // AUTO-FILL VENUE LOGIC
        if (side === 'home' && savedTeam.venue) {
            updates.location = savedTeam.venue;
        }
    }

    setFormData(prev => prev ? ({ ...prev, ...updates }) : null);
  };

  const updateReferee = (index: number, value: string) => {
    if (!formData) return;
    const newRefs = [...formData.referees];
    newRefs[index] = value;
    setFormData({ ...formData, referees: newRefs });
  };

  const updateSetScore = (index: number, value: string) => {
    if (!formData) return;
    const newSets = [...(formData.setScores || ['', '', '', '', ''])];
    newSets[index] = value;
    setFormData({ ...formData, setScores: newSets });
  };

  const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dateVal = e.target.value;
    if (!dateVal || !formData) return;
    const dateObj = new Date(dateVal);
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };
    const locale = lang === 'ar' ? 'ar-EG' : (lang === 'fr' ? 'fr-FR' : 'en-GB');
    const formattedDate = dateObj.toLocaleDateString(locale, options);
    setFormData({ ...formData, dateLabel: formattedDate });
  };

  const handleSave = () => {
    if (formData) {
        onSave(formData);
        onClose();
    }
  };

  const refereeTitles = labels.refRoles;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar flex flex-col"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            {labels.details}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800 transition">
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
            <datalist id="modal-teams-list">
                {savedTeams.map(t => <option key={t.id} value={t.name} />)}
            </datalist>

            {/* Date & Group */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="text-xs text-indigo-400 font-bold uppercase tracking-wider block mb-1.5">{labels.group}</label>
                    <div className="relative">
                        <select
                            value={formData.groupName}
                            onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
                            className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white appearance-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        >
                            {Object.values(labels.categories).map((cat: any) => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none rtl:left-3 rtl:right-auto" size={16} />
                    </div>
                </div>
                <div>
                    <label className="text-xs text-indigo-400 font-bold uppercase tracking-wider block mb-1.5">{labels.dateHeader}</label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={formData.dateLabel || ''}
                            onChange={(e) => setFormData({ ...formData, dateLabel: e.target.value })}
                            className="flex-1 bg-gray-800 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500"
                            placeholder={labels.dateHeaderPlaceholder}
                        />
                        <div className="relative">
                            <input 
                                type="date" 
                                onChange={handleDateSelect}
                                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            />
                            <div className="bg-gray-700 hover:bg-gray-600 text-white rounded-lg w-12 h-full flex items-center justify-center cursor-pointer transition">
                                <Calendar size={20} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Teams Section */}
            <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                    {/* VS Badge */}
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-gray-900 border border-gray-600 rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold text-gray-400 z-10 hidden md:flex">
                        VS
                    </div>

                    {/* Home */}
                    <div className="space-y-2">
                        <label className="text-xs text-gray-400 block">{labels.home}</label>
                        <div className="flex gap-2">
                             {formData.homeLogo && <img src={formData.homeLogo} className="w-10 h-10 object-contain bg-white rounded-md p-1" />}
                             <input
                                type="text"
                                list="modal-teams-list"
                                value={formData.homeTeam}
                                onChange={(e) => handleTeamChange(e, 'home')}
                                className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-indigo-500"
                                placeholder={labels.home}
                             />
                        </div>
                    </div>

                    {/* Away */}
                    <div className="space-y-2">
                        <label className="text-xs text-gray-400 block">{labels.away}</label>
                        <div className="flex gap-2">
                             {formData.awayLogo && <img src={formData.awayLogo} className="w-10 h-10 object-contain bg-white rounded-md p-1" />}
                             <input
                                type="text"
                                list="modal-teams-list"
                                value={formData.awayTeam}
                                onChange={(e) => handleTeamChange(e, 'away')}
                                className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-indigo-500"
                                placeholder={labels.away}
                             />
                        </div>
                    </div>
                </div>
            </div>

            {/* Time & Location */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs text-gray-400 block mb-1.5">{labels.time}</label>
                    <input
                        type="time"
                        value={formData.time}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500 font-bold text-center"
                    />
                </div>
                <div>
                    <label className="text-xs text-gray-400 block mb-1.5">{labels.location}</label>
                    <div className="relative">
                        <input
                            type="text"
                            value={formData.location}
                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 pl-10 rtl:pl-3 rtl:pr-10 text-white focus:ring-2 focus:ring-indigo-500"
                            placeholder="Hall / Stadium"
                        />
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 rtl:right-3 rtl:left-auto" size={18} />
                    </div>
                </div>
            </div>
            
            {/* Status Toggle */}
            <div className="flex items-center gap-3 bg-gray-800 p-3 rounded-lg border border-gray-700">
                <input 
                    type="checkbox" 
                    id="isFinished" 
                    checked={formData.isFinished} 
                    onChange={(e) => setFormData({...formData, isFinished: e.target.checked})}
                    className="w-5 h-5 rounded border-gray-600 text-indigo-600 focus:ring-indigo-500 bg-gray-700"
                />
                <label htmlFor="isFinished" className="text-sm font-medium text-white cursor-pointer select-none flex-1">
                    {labels.finished} ({labels.enterResult})
                </label>
            </div>

            {/* Results Section (Conditional) */}
            {formData.isFinished && (
                 <div className="bg-indigo-900/20 p-4 rounded-xl border border-indigo-500/30 animate-in fade-in slide-in-from-top-2">
                    <label className="text-xs text-indigo-300 block mb-3 font-bold text-center uppercase tracking-widest">{labels.finalScore}</label>
                    
                    <div className="flex items-center justify-center gap-6 mb-4">
                        <div className="text-center">
                            <span className="text-[10px] text-gray-400 block mb-1">HOME</span>
                            <input 
                                type="number" 
                                className="w-14 h-14 text-center text-2xl font-bold bg-gray-800 border border-gray-600 rounded-lg focus:border-indigo-500" 
                                value={formData.homeScore} 
                                onChange={(e) => setFormData({...formData, homeScore: e.target.value})}
                            />
                        </div>
                        <span className="text-gray-400 font-bold text-xl mt-4">-</span>
                        <div className="text-center">
                            <span className="text-[10px] text-gray-400 block mb-1">AWAY</span>
                            <input 
                                type="number" 
                                className="w-14 h-14 text-center text-2xl font-bold bg-gray-800 border border-gray-600 rounded-lg focus:border-indigo-500" 
                                value={formData.awayScore} 
                                onChange={(e) => setFormData({...formData, awayScore: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                        {[0,1,2,3,4].map(idx => (
                            <div key={idx} className="flex flex-col items-center">
                                <span className="text-[9px] text-gray-500 mb-1">S{idx+1}</span>
                                <input 
                                    type="text" 
                                    className="w-full text-center text-xs p-2 bg-gray-800 border border-gray-600 rounded-md focus:border-indigo-500"
                                    placeholder="00-00"
                                    value={formData.setScores?.[idx] || ''}
                                    onChange={(e) => updateSetScore(idx, e.target.value)}
                                />
                            </div>
                        ))}
                    </div>
                 </div>
            )}

            {/* Referees */}
            <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
                <div className="flex justify-between items-center mb-3">
                    <label className="text-xs text-gray-400 font-bold uppercase tracking-wider">{labels.referees}</label>
                    {savedReferees.length > 0 && <span className="text-[10px] text-indigo-400">{labels.selectSaved}</span>}
                </div>
                <div className="space-y-3">
                    {[0, 1, 2].map((idx) => (
                        <div key={idx} className="flex items-center gap-2">
                            <span className="text-[10px] text-gray-500 w-24 font-bold">{refereeTitles[idx]}</span>
                            <div className="relative flex-1">
                                <input 
                                    type="text" 
                                    value={formData.referees[idx]} 
                                    onChange={(e) => updateReferee(idx, e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-sm text-white focus:border-indigo-500"
                                    placeholder="Name"
                                />
                                {savedReferees.length > 0 && (
                                    <div className="absolute right-0 top-0 h-full flex items-center pr-2 rtl:left-0 rtl:right-auto rtl:pl-2 rtl:pr-0">
                                        <select 
                                            className="opacity-0 absolute inset-0 cursor-pointer w-full"
                                            onChange={(e) => updateReferee(idx, e.target.value)}
                                            value=""
                                        >
                                            <option value=""></option>
                                            {savedReferees.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
                                        </select>
                                        <ChevronDown size={14} className="text-gray-500 pointer-events-none" />
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-gray-900 sticky bottom-0 z-10 flex justify-end gap-3">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} className="px-8">
                <Save size={18} className="mr-2 rtl:ml-2 rtl:mr-0" /> Save Match
            </Button>
        </div>
      </div>
    </div>
  );
};

export default MatchModal;