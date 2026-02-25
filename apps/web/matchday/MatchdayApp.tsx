import React, { useState, useEffect, useRef } from 'react';
import { Match, GlobalConfig, SavedTeam, SavedReferee } from './types';
import MatchModal from './components/MatchModal';
import MatchListItem from './components/MatchEditor'; // Note: MatchEditor file now exports MatchListItem
import FixturePreview from './components/FixturePreview';
import ResultsPreview from './components/ResultsPreview';
import { Button } from './components/Button';
import { Plus, Printer, Layout, Settings, Image as ImageIcon, Users, User, Trash2, Database, Upload, Globe, Calendar, FileDown, FileUp, MapPin } from 'lucide-react';

const generateId = () => Math.random().toString(36).substr(2, 9);

type Tab = 'matches' | 'teams' | 'referees' | 'settings';
type Language = 'en' | 'fr' | 'ar';

const translations = {
  en: {
    sidebar: { title: "Volleyball Pro", matches: "Matches", teams: "Teams", referees: "Referees", settings: "Settings", export: "Print / PDF", exporting: "Printing..." },
    data: { export: "Backup Data", import: "Restore Data", success: "Data restored successfully!", error: "Invalid data file." },
    matches: { title: "Match List", add: "Add Match", empty: "Click 'Add Match' to start", deleteConfirm: "Delete this match?" },
    teams: { title: "Team Management", add: "Add Team", empty: "No teams saved", placeholder: "Team Name", venuePlaceholder: "Home Venue" },
    referees: { title: "Referee Management", add: "Add Referee", empty: "No referees saved", placeholder: "Referee Name" },
    settings: {
      title: "Settings & Customization",
      colors: "Design Colors",
      primary: "Primary (Gold)",
      bg: "Background (Dark)",
      secondary: "Secondary",
      text: "Text",
      logos: "Logos",
      leagueLogo: "League Logo",
      fedLogo: "Federation Logo",
      upload: "Upload Image",
      titles: "Text Fields",
      mainTitle: "Main Title",
      subTitle: "Sub Title",
      date: "Date",
      hashtag: "Hashtag"
    },
    editor: {
      details: "Match Details",
      finished: "Finished",
      enterResult: "Enter Result",
      editResult: "Edit Result",
      home: "Home Team",
      away: "Away Team",
      group: "Category / Group",
      time: "Time",
      location: "Location (Hall)",
      referees: "Referees",
      selectSaved: "Select Saved...",
      select: "Select",
      logo: "Logo",
      finalScore: "Final Score & Sets",
      set: "Set",
      refRoles: ["1st Referee", "2nd Referee", "Scorer"],
      dateHeader: "Date Header (Optional)",
      dateHeaderPlaceholder: "e.g. Saturday 14 Oct",
      categories: {
        seniorsM: "SENIORS MEN",
        seniorsF: "SENIORS WOMEN",
        juniorsM: "JUNIORS MEN",
        juniorsF: "JUNIORS WOMEN",
        youthM: "YOUTH BOYS",
        youthF: "YOUTH GIRLS",
        cadetsM: "CADETS BOYS",
        cadetsF: "CADETS GIRLS",
        minimesM: "MINIMES BOYS",
        minimesF: "MINIMES GIRLS",
        schools: "SCHOOLS"
      }
    },
    preview: {
      refereesTba: "Referees will be appointed later"
    }
  },
  fr: {
    sidebar: { title: "Volleyball Pro", matches: "Matchs", teams: "Équipes", referees: "Arbitres", settings: "Paramètres", export: "Imprimer / PDF", exporting: "Impression..." },
    data: { export: "Sauvegarder", import: "Restaurer", success: "Données restaurées !", error: "Fichier invalide." },
    matches: { title: "Liste des matchs", add: "Ajouter Match", empty: "Cliquez sur 'Ajouter' pour commencer", deleteConfirm: "Supprimer ce match ?" },
    teams: { title: "Gestion des équipes", add: "Ajouter Équipe", empty: "Aucune équipe enregistrée", placeholder: "Nom de l'équipe", venuePlaceholder: "Salle Domicile" },
    referees: { title: "Gestion des arbitres", add: "Ajouter Arbitre", empty: "Aucun arbitre enregistré", placeholder: "Nom de l'arbitre" },
    settings: {
      title: "Paramètres & Personnalisation",
      colors: "Couleurs du design",
      primary: "Primaire (Or)",
      bg: "Arrière-plan (Sombre)",
      secondary: "Secondaire",
      text: "Texte",
      logos: "Logos",
      leagueLogo: "Logo Ligue",
      fedLogo: "Logo Fédération",
      upload: "Télécharger",
      titles: "Champs de texte",
      mainTitle: "Titre Principal",
      subTitle: "Sous-titre",
      date: "Date",
      hashtag: "Hashtag"
    },
    editor: {
      details: "Détails du match",
      finished: "Terminé",
      enterResult: "Saisir Résultat",
      editResult: "Modifier Résultat",
      home: "Équipe Domicile",
      away: "Équipe Extérieure",
      group: "Catégorie / Groupe",
      time: "Heure",
      location: "Lieu (Salle)",
      referees: "Arbitres",
      selectSaved: "Choisir enregistré...",
      select: "Choisir",
      logo: "Logo",
      finalScore: "Score Final & Sets",
      set: "Set",
      refRoles: ["1er Arbitre", "2ème Arbitre", "Marqueur"],
      dateHeader: "En-tête de date (Optionnel)",
      dateHeaderPlaceholder: "ex: Samedi 14 Oct",
      categories: {
        seniorsM: "SÉNIORS HOMMES",
        seniorsF: "SÉNIORS DAMES",
        juniorsM: "JUNIORS HOMMES",
        juniorsF: "JUNIORS DAMES",
        youthM: "CADETS",
        youthF: "CADETTES",
        cadetsM: "MINIMES GARÇONS",
        cadetsF: "MINIMES FILLES",
        minimesM: "BENJAMINS",
        minimesF: "BENJAMINES",
        schools: "SCOLAIRE"
      }
    },
    preview: {
      refereesTba: "Les arbitres seront désignés ultérieurement"
    }
  },
  ar: {
    sidebar: { title: "محترف الكرة الطائرة", matches: "المباريات", teams: "الفرق", referees: "الحكام", settings: "الإعدادات", export: "طباعة / PDF", exporting: "جاري الطباعة..." },
    data: { export: "حفظ نسخة", import: "استرجاع", success: "تم استرجاع البيانات بنجاح!", error: "ملف البيانات غير صالح." },
    matches: { title: "قائمة المباريات", add: "إضافة مباراة", empty: "اضغط 'إضافة مباراة' للبدء", deleteConfirm: "حذف هذه المباراة؟" },
    teams: { title: "إدارة الفرق", add: "إضافة فريق", empty: "لا توجد فرق محفوظة", placeholder: "اسم الفريق", venuePlaceholder: "قاعة الاستقبال" },
    referees: { title: "إدارة الحكام", add: "إضافة حكم", empty: "لا يوجد حكام محفوظين", placeholder: "اسم الحكم" },
    settings: {
      title: "الإعدادات والتخصيص",
      colors: "ألوان التصميم",
      primary: "اللون الأساسي (ذهبي)",
      bg: "الخلفية (داكن)",
      secondary: "اللون الثانوي",
      text: "لون النص",
      logos: "الشعارات",
      leagueLogo: "شعار الدوري",
      fedLogo: "شعار الاتحاد",
      upload: "رفع صورة",
      titles: "النصوص والعناوين",
      mainTitle: "العنوان الرئيسي",
      subTitle: "العنوان الفرعي",
      date: "التاريخ",
      hashtag: "الهاشتاج"
    },
    editor: {
      details: "تفاصيل المباراة",
      finished: "منتهية",
      enterResult: "إدخال النتيجة",
      editResult: "تعديل النتيجة",
      home: "الفريق المستضيف",
      away: "الفريق الضيف",
      group: "الفئة / المجموعة",
      time: "التوقيت",
      location: "المكان (القاعة)",
      referees: "طاقم التحكيم",
      selectSaved: "اختر من المحفوظ...",
      select: "اختر",
      logo: "شعار",
      finalScore: "النتيجة النهائية والأشواط",
      set: "شوط",
      refRoles: ["حكم أول", "حكم ثاني", "مسجل"],
      dateHeader: "عنوان التاريخ (اختياري)",
      dateHeaderPlaceholder: "مثال: السبت 14 أكتوبر",
      categories: {
        seniorsM: "كبار",
        seniorsF: "كبيرات",
        juniorsM: "شبان",
        juniorsF: "شابات",
        youthM: "فتيان",
        youthF: "فتيات",
        cadetsM: "ناشئين",
        cadetsF: "ناشئات",
        minimesM: "صغار",
        minimesF: "صغيرات",
        schools: "مدرسي"
      }
    },
    preview: {
      refereesTba: "سيتم تعيين الحكام لاحقاً"
    }
  }
};

const App: React.FC = () => {
  // --- STATE ---
  const [activeTab, setActiveTab] = useState<Tab>('matches');
  const [lang, setLang] = useState<Language>('ar'); 
  const [previewMode, setPreviewMode] = useState<'fixtures' | 'results'>('fixtures');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);

  // Load saved data from localStorage
  const [savedTeams, setSavedTeams] = useState<SavedTeam[]>(() => {
    const saved = localStorage.getItem('matchday_teams');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [savedReferees, setSavedReferees] = useState<SavedReferee[]>(() => {
    const saved = localStorage.getItem('matchday_referees');
    return saved ? JSON.parse(saved) : [];
  });

  const [config, setConfig] = useState<GlobalConfig>(() => {
    const saved = localStorage.getItem('matchday_config');
    return saved ? JSON.parse(saved) : {
        leagueLogo: null,
        federationLogo: null,
        mainTitle: 'VOLLEYBALL',
        subTitle: 'WEEK 1',
        date: 'SUN 15 DEC 2024',
        hashtag: '#VolleyballLeague',
        theme: {
            // Default palette inspired by the user's reference PDF
            primary: '#39ff14', // neon green accent
            secondary: '#0b1e6b', // deep blue cards
            background: '#050c2a', // navy page background
            text: '#ffffff'
        }
    };
  });

  const [matches, setMatches] = useState<Match[]>([
    {
      id: generateId(),
      homeTeam: lang === 'ar' ? 'الفريق أ' : 'Team A',
      awayTeam: lang === 'ar' ? 'الفريق ب' : 'Team B',
      homeLogo: null,
      awayLogo: null,
      time: '13:00',
      groupName: translations[lang].editor.categories.seniorsM,
      location: lang === 'ar' ? 'القاعة الرئيسية' : 'Main Hall',
      referees: ['', '', ''],
      isFinished: false,
      homeScore: '0',
      awayScore: '0',
      setScores: ['', '', '', '', '']
    }
  ]);

  // --- IMPORT FROM volleyball-app (one-shot) ---
  useEffect(() => {
    const raw = localStorage.getItem("matchday_job");
    if (!raw) return;
    try {
      const job = JSON.parse(raw);
      // Optional language override
      if (job?.lang && (job.lang === "en" || job.lang === "fr" || job.lang === "ar")) {
        setLang(job.lang);
      }

      const normalizeMatch = (m: any): Match => ({
        id: String(m.id ?? generateId()),
        homeTeam: String(m.homeTeam ?? ""),
        awayTeam: String(m.awayTeam ?? ""),
        homeLogo: m.homeLogo ?? null,
        awayLogo: m.awayLogo ?? null,
        time: String(m.time ?? ""),
        groupName: String(m.groupName ?? ""),
        poolName: m.poolName ? String(m.poolName) : undefined,
        location: String(m.location ?? ""),
        referees: Array.isArray(m.referees) ? [String(m.referees[0] ?? ""), String(m.referees[1] ?? ""), String(m.referees[2] ?? "")] : ["", "", ""],
        isFinished: Boolean(m.isFinished),
        homeScore: String(m.homeScore ?? "0"),
        awayScore: String(m.awayScore ?? "0"),
        setScores: Array.isArray(m.setScores) ? Array(5).fill("").map((_, i) => String(m.setScores[i] ?? "")) : ["", "", "", "", ""],
        dateLabel: m.dateLabel ? String(m.dateLabel) : (m.dateHeader ? String(m.dateHeader) : undefined),
      });

      if (Array.isArray(job?.matches)) {
        setMatches(job.matches.map(normalizeMatch));
      }

      if (job?.config) {
        setConfig((prev) => ({
          ...prev,
          ...job.config,
          theme: { ...prev.theme, ...(job.config.theme || {}) },
        }));
      }

      setActiveTab("matches");
      // Consume the job so printing twice doesnt surprise the user
      localStorage.removeItem("matchday_job");
    } catch (e) {
      console.warn("Invalid matchday_job payload", e);
    }
  }, []);
  // --- PERSISTENCE EFFECT ---
  useEffect(() => {
    localStorage.setItem('matchday_teams', JSON.stringify(savedTeams));
  }, [savedTeams]);

  useEffect(() => {
    localStorage.setItem('matchday_referees', JSON.stringify(savedReferees));
  }, [savedReferees]);

  useEffect(() => {
    localStorage.setItem('matchday_config', JSON.stringify(config));
  }, [config]);

  // --- MATCH HANDLERS ---
  const openNewMatchModal = () => {
      const newMatch: Match = {
        id: generateId(),
        homeTeam: '',
        awayTeam: '',
        homeLogo: null,
        awayLogo: null,
        time: '12:00',
        groupName: translations[lang].editor.categories.seniorsM,
        location: '',
        referees: ['', '', ''],
        isFinished: false,
        homeScore: '0',
        awayScore: '0',
        setScores: ['', '', '', '', '']
      };
      
      // We don't add it to state yet, we pass it to modal via editingMatchId logic or separate state.
      // Actually, simplest is to add it, then edit it. If cancelled, we delete it? 
      // Better: Modal takes a Match object. If save, we update/add.
      
      setEditingMatchId('NEW'); 
      // Hack: Store the new match template temporarily in a Ref or just pass it as prop if ID is new?
      // Let's rely on the Modal's internal state init.
      setIsModalOpen(true);
  };

  const openEditModal = (id: string) => {
      setEditingMatchId(id);
      setIsModalOpen(true);
  };

  const handleSaveMatch = (matchData: Match) => {
      if (editingMatchId === 'NEW') {
          setMatches([...matches, matchData]);
      } else {
          setMatches(matches.map(m => m.id === matchData.id ? matchData : m));
      }
      setIsModalOpen(false);
  };

  const deleteMatch = (id: string) => {
    if (confirm(t.matches.deleteConfirm)) {
        setMatches(matches.filter(m => m.id !== id));
    }
  };

  // --- CONFIG HANDLERS ---
  const handleConfigChange = (key: keyof GlobalConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleConfigDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const dateVal = e.target.value;
      if (!dateVal) return;
      const dateObj = new Date(dateVal);
      const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
      const locale = lang === 'ar' ? 'ar-EG' : (lang === 'fr' ? 'fr-FR' : 'en-GB');
      const formatted = dateObj.toLocaleDateString(locale, options).toUpperCase();
      handleConfigChange('date', formatted);
  };

  const handleThemeChange = (key: keyof GlobalConfig['theme'], value: string) => {
      setConfig(prev => ({
          ...prev,
          theme: { ...prev.theme, [key]: value }
      }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'league' | 'federation') => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          handleConfigChange(type === 'league' ? 'leagueLogo' : 'federationLogo', ev.target.result);
        }
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  // --- DATABASE HANDLERS ---
  const addTeam = () => {
      setSavedTeams([...savedTeams, { id: generateId(), name: lang === 'ar' ? 'فريق جديد' : 'New Team', logo: null, venue: '' }]);
  };

  const updateTeam = (id: string, field: keyof SavedTeam, value: any) => {
      setSavedTeams(savedTeams.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const deleteTeam = (id: string) => {
      if (confirm(t.matches.deleteConfirm)) {
          setSavedTeams(savedTeams.filter(t => t.id !== id));
      }
  };

  const handleTeamLogoUpload = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const reader = new FileReader();
          reader.onload = (ev) => {
              if (ev.target?.result) {
                  updateTeam(id, 'logo', ev.target.result);
              }
          };
          reader.readAsDataURL(e.target.files[0]);
      }
  };

  const addReferee = () => {
      setSavedReferees([...savedReferees, { id: generateId(), name: lang === 'ar' ? 'حكم جديد' : 'New Referee' }]);
  };

  const updateReferee = (id: string, name: string) => {
      setSavedReferees(savedReferees.map(r => r.id === id ? { ...r, name } : r));
  };

  const deleteReferee = (id: string) => {
      setSavedReferees(savedReferees.filter(r => r.id !== id));
  };

  const handlePrint = () => {
      window.print();
  };

  // --- DATA IMPORT / EXPORT ---
  const handleExportData = async () => {
      const data = { config, savedTeams, savedReferees, matches, timestamp: Date.now() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const fileName = `volleyball-data-${Date.now()}.json`;

      const vbFile = (window as any)?.vbFile;
      if (vbFile?.saveBytes) {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          await vbFile.saveBytes(fileName, bytes);
      } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
      }
  };

  const handleImportDataTrigger = () => {
      if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleImportDataFile = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
          try {
              const result = ev.target?.result;
              if (typeof result === 'string') {
                  const data = JSON.parse(result);
                  if (data.config) setConfig(data.config);
                  if (data.savedTeams) setSavedTeams(data.savedTeams);
                  if (data.savedReferees) setSavedReferees(data.savedReferees);
                  if (data.matches) setMatches(data.matches);
                  alert(translations[lang].data.success);
              }
          } catch (err) {
              console.error(err);
              alert(translations[lang].data.error);
          }
      };
      reader.readAsText(file);
      e.target.value = '';
  };

  const toggleLanguage = () => {
      if (lang === 'en') setLang('fr');
      else if (lang === 'fr') setLang('ar');
      else setLang('en');
  };

  const t = translations[lang];

  // Helper to get match object for modal
  const getMatchForModal = () => {
      if (editingMatchId === 'NEW') {
        return {
            id: generateId(),
            homeTeam: '',
            awayTeam: '',
            homeLogo: null,
            awayLogo: null,
            time: '12:00',
            groupName: translations[lang].editor.categories.seniorsM,
            location: '',
            referees: ['', '', ''],
            isFinished: false,
            homeScore: '0',
            awayScore: '0',
            setScores: ['', '', '', '', '']
        } as Match;
      }
      return matches.find(m => m.id === editingMatchId) || null;
  };

  // --- RENDER CONTENT BASED ON TAB ---
  const renderSidebarContent = () => {
      switch (activeTab) {
          case 'matches':
              return (
                <div className="space-y-4 animate-in fade-in">
                    <div className="flex justify-between items-center mb-2">
                    <h3 className="text-indigo-400 font-bold flex items-center gap-2">
                        <Layout size={16} />
                        {t.matches.title}
                    </h3>
                    <Button variant="secondary" size="sm" onClick={openNewMatchModal} className="bg-indigo-600 hover:bg-indigo-700 text-white border-none shadow-lg shadow-indigo-900/50">
                        <Plus size={16} className={`mr-1 ${lang === 'ar' ? 'ml-1 mr-0' : ''}`} /> {t.matches.add}
                    </Button>
                    </div>
                    {/* NEW COMPACT MATCH LIST */}
                    <div className="space-y-2">
                        {matches.map(match => (
                            <MatchListItem 
                                key={match.id}
                                match={match}
                                onEdit={() => openEditModal(match.id)}
                                onDelete={() => deleteMatch(match.id)}
                                lang={lang}
                            />
                        ))}
                    </div>
                    {matches.length === 0 && <div className="text-gray-500 text-center py-10">{t.matches.empty}</div>}
                </div>
              );
          
          case 'teams':
              return (
                  <div className="space-y-4 animate-in fade-in">
                      <div className="flex justify-between items-center mb-4 border-b border-gray-800 pb-2">
                          <h3 className="text-indigo-400 font-bold flex items-center gap-2">
                              <Users size={16} /> {t.teams.title}
                          </h3>
                          <Button size="sm" onClick={addTeam}><Plus size={14} /> {t.teams.add}</Button>
                      </div>
                      <div className="space-y-3">
                          {savedTeams.map(team => (
                              <div key={team.id} className="bg-gray-800 p-3 rounded-lg flex flex-col gap-2 border border-gray-700 relative group">
                                  <div className="flex items-center gap-3">
                                      <label className="cursor-pointer relative group/img">
                                          <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center overflow-hidden border border-gray-600">
                                              {team.logo ? <img src={team.logo} className="w-full h-full object-contain" /> : <ImageIcon size={16} className="text-gray-500"/>}
                                          </div>
                                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleTeamLogoUpload(team.id, e)} />
                                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover/img:opacity-100 rounded-full">
                                              <Upload size={12} className="text-white"/>
                                          </div>
                                      </label>
                                      <input 
                                        className="flex-1 bg-transparent border-b border-gray-600 focus:border-indigo-500 outline-none text-white text-sm pb-1 font-bold"
                                        value={team.name}
                                        onChange={(e) => updateTeam(team.id, 'name', e.target.value)}
                                        placeholder={t.teams.placeholder}
                                      />
                                  </div>
                                  
                                  {/* Venue Input */}
                                  <div className="flex items-center gap-2 pl-1">
                                      <MapPin size={12} className="text-gray-500" />
                                      <input 
                                        className="flex-1 bg-transparent text-xs text-gray-400 border-none outline-none placeholder-gray-600"
                                        value={team.venue || ''}
                                        onChange={(e) => updateTeam(team.id, 'venue', e.target.value)}
                                        placeholder={t.teams.venuePlaceholder}
                                      />
                                  </div>

                                  <button onClick={() => deleteTeam(team.id)} className="absolute top-2 right-2 text-gray-600 hover:text-red-400 rtl:right-auto rtl:left-2"><Trash2 size={16}/></button>
                              </div>
                          ))}
                          {savedTeams.length === 0 && <div className="text-gray-500 text-center py-4">{t.teams.empty}</div>}
                      </div>
                  </div>
              );

            case 'referees':
                return (
                    <div className="space-y-4 animate-in fade-in">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-800 pb-2">
                            <h3 className="text-indigo-400 font-bold flex items-center gap-2">
                                <User size={16} /> {t.referees.title}
                            </h3>
                            <Button size="sm" onClick={addReferee}><Plus size={14} /> {t.referees.add}</Button>
                        </div>
                        <div className="space-y-2">
                            {savedReferees.map(ref => (
                                <div key={ref.id} className="bg-gray-800 p-3 rounded flex items-center gap-3 border border-gray-700">
                                    <User size={16} className="text-gray-500" />
                                    <input 
                                        className="flex-1 bg-transparent border-b border-gray-600 focus:border-indigo-500 outline-none text-white text-sm pb-1"
                                        value={ref.name}
                                        onChange={(e) => updateReferee(ref.id, e.target.value)}
                                        placeholder={t.referees.placeholder}
                                    />
                                    <button onClick={() => deleteReferee(ref.id)} className="text-gray-500 hover:text-red-400"><Trash2 size={16}/></button>
                                </div>
                            ))}
                            {savedReferees.length === 0 && <div className="text-gray-500 text-center py-4">{t.referees.empty}</div>}
                        </div>
                    </div>
                );

            case 'settings':
                return (
                    <div className="space-y-6 animate-in fade-in">
                        <h3 className="text-indigo-400 font-bold flex items-center gap-2 border-b border-gray-800 pb-2">
                            <Settings size={16} /> {t.settings.title}
                        </h3>

                        {/* Colors */}
                        <div className="bg-gray-800 p-4 rounded-lg space-y-4 border border-gray-700">
                            <h4 className="font-bold text-gray-300 text-sm">{t.settings.colors}</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-gray-400 block mb-1">{t.settings.primary}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={config.theme?.primary || '#c5a059'} onChange={(e) => handleThemeChange('primary', e.target.value)} className="h-8 w-8 rounded bg-transparent border-0 cursor-pointer" />
                                        <span className="text-xs font-mono">{config.theme?.primary}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 block mb-1">{t.settings.bg}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={config.theme?.background || '#1a1a1a'} onChange={(e) => handleThemeChange('background', e.target.value)} className="h-8 w-8 rounded bg-transparent border-0 cursor-pointer" />
                                        <span className="text-xs font-mono">{config.theme?.background}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 block mb-1">{t.settings.secondary}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={config.theme?.secondary || '#2d2d2d'} onChange={(e) => handleThemeChange('secondary', e.target.value)} className="h-8 w-8 rounded bg-transparent border-0 cursor-pointer" />
                                        <span className="text-xs font-mono">{config.theme?.secondary}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 block mb-1">{t.settings.text}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={config.theme?.text || '#ffffff'} onChange={(e) => handleThemeChange('text', e.target.value)} className="h-8 w-8 rounded bg-transparent border-0 cursor-pointer" />
                                        <span className="text-xs font-mono">{config.theme?.text}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Logos */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-gray-800 p-3 rounded-lg text-center border border-gray-700 hover:border-indigo-500 transition">
                                <label className="cursor-pointer block">
                                    <span className="text-xs text-gray-400 block mb-2">{t.settings.leagueLogo}</span>
                                    {config.leagueLogo ? (
                                        <img src={config.leagueLogo} className="h-12 w-auto mx-auto mb-2" alt="League" />
                                    ) : (
                                        <div className="h-12 w-12 bg-gray-700 rounded-full mx-auto mb-2 flex items-center justify-center">
                                            <ImageIcon size={20} className="text-gray-500" />
                                        </div>
                                    )}
                                    <span className="text-indigo-400 text-xs font-bold bg-indigo-900/30 px-2 py-1 rounded">{t.settings.upload}</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={(e) => handleLogoUpload(e, 'league')} />
                                </label>
                            </div>
                            <div className="bg-gray-800 p-3 rounded-lg text-center border border-gray-700 hover:border-indigo-500 transition">
                                <label className="cursor-pointer block">
                                    <span className="text-xs text-gray-400 block mb-2">{t.settings.fedLogo}</span>
                                    {config.federationLogo ? (
                                        <img src={config.federationLogo} className="h-12 w-auto mx-auto mb-2" alt="Federation" />
                                    ) : (
                                        <div className="h-12 w-12 bg-gray-700 rounded-full mx-auto mb-2 flex items-center justify-center">
                                            <ImageIcon size={20} className="text-gray-500" />
                                        </div>
                                    )}
                                    <span className="text-indigo-400 text-xs font-bold bg-indigo-900/30 px-2 py-1 rounded">{t.settings.upload}</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={(e) => handleLogoUpload(e, 'federation')} />
                                </label>
                            </div>
                        </div>

                        {/* Text Fields */}
                        <div className="space-y-3">
                            <div>
                                <label className="text-xs text-gray-400 block mb-1">{t.settings.mainTitle}</label>
                                <input className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" value={config.mainTitle} onChange={(e) => handleConfigChange('mainTitle', e.target.value)} />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="text-xs text-gray-400 block mb-1">{t.settings.subTitle}</label>
                                    <input className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" value={config.subTitle} onChange={(e) => handleConfigChange('subTitle', e.target.value)} />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="text-xs text-gray-400 block mb-1">{t.settings.date}</label>
                                    <div className="flex gap-2">
                                        <input 
                                            className="flex-1 bg-gray-800 border border-gray-700 rounded p-2 text-white" 
                                            value={config.date} 
                                            onChange={(e) => handleConfigChange('date', e.target.value)} 
                                        />
                                        <div className="relative">
                                            <input 
                                                type="date" 
                                                onChange={handleConfigDateSelect}
                                                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                                            />
                                            <div className="bg-gray-800 hover:bg-gray-700 text-white p-2 rounded border border-gray-700 h-full flex items-center justify-center w-10">
                                                <Calendar size={16} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 block mb-1">{t.settings.hashtag}</label>
                                    <input className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white" value={config.hashtag} onChange={(e) => handleConfigChange('hashtag', e.target.value)} />
                                </div>
                            </div>
                        </div>
                    </div>
                );
      }
  };

  return (
    <div className="flex h-screen bg-gray-950 overflow-hidden font-sans" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* Hidden File Input for Import */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImportDataFile} 
        accept=".json" 
        className="hidden" 
      />

      {/* --- SIDEBAR (Controls) --- */}
      <div className="w-[450px] bg-gray-900 border-r border-l-0 border-gray-800 flex flex-col h-full shadow-xl z-20 rtl:border-l rtl:border-r-0">
        <div className="p-5 border-b border-gray-800 bg-gray-900">
          <div className="flex items-center justify-between mb-4">
             <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <Layout className="text-indigo-500" />
                {t.sidebar.title}
            </h1>
            <div className="flex gap-2">
                <Button
                    variant={previewMode === 'fixtures' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setPreviewMode('fixtures')}
                    className="text-xs"
                >
                    Fixtures
                </Button>
                <Button
                    variant={previewMode === 'results' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setPreviewMode('results')}
                    className="text-xs"
                >
                    Results
                </Button>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={toggleLanguage}
                    className="flex items-center gap-1 text-gray-400 hover:text-white"
                >
                    <Globe size={14} />
                    <span className="uppercase text-xs font-bold">{lang}</span>
                </Button>
                <Button variant="primary" size="sm" onClick={handlePrint}>
                    <Printer size={16} className={`mr-2 ${lang === 'ar' ? 'ml-2 mr-0' : ''}`} />
                    {t.sidebar.export}
                </Button>
            </div>
          </div>

          {/* Data Management Toolbar */}
          <div className="flex gap-2 mb-4">
             <Button variant="secondary" size="sm" onClick={handleExportData} className="flex-1 text-xs bg-gray-800 border border-gray-700 hover:bg-gray-700">
                <FileDown size={14} className={`mr-2 ${lang === 'ar' ? 'ml-2 mr-0' : ''}`} /> {t.data.export}
             </Button>
             <Button variant="secondary" size="sm" onClick={handleImportDataTrigger} className="flex-1 text-xs bg-gray-800 border border-gray-700 hover:bg-gray-700">
                <FileUp size={14} className={`mr-2 ${lang === 'ar' ? 'ml-2 mr-0' : ''}`} /> {t.data.import}
             </Button>
          </div>
          
          {/* Navigation Tabs */}
          <div className="flex gap-1 bg-gray-800 p-1 rounded-lg">
             <button 
                onClick={() => setActiveTab('matches')} 
                className={`flex-1 flex items-center justify-center py-2 text-xs font-bold rounded-md transition-all ${activeTab === 'matches' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
             >
                <Database size={14} className={`mr-1 ${lang === 'ar' ? 'ml-1 mr-0' : ''}`} /> {t.sidebar.matches}
             </button>
             <button 
                onClick={() => setActiveTab('teams')} 
                className={`flex-1 flex items-center justify-center py-2 text-xs font-bold rounded-md transition-all ${activeTab === 'teams' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
             >
                <Users size={14} className={`mr-1 ${lang === 'ar' ? 'ml-1 mr-0' : ''}`} /> {t.sidebar.teams}
             </button>
             <button 
                onClick={() => setActiveTab('referees')} 
                className={`flex-1 flex items-center justify-center py-2 text-xs font-bold rounded-md transition-all ${activeTab === 'referees' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
             >
                <User size={14} className={`mr-1 ${lang === 'ar' ? 'ml-1 mr-0' : ''}`} /> {t.sidebar.referees}
             </button>
             <button 
                onClick={() => setActiveTab('settings')} 
                className={`flex-1 flex items-center justify-center py-2 text-xs font-bold rounded-md transition-all ${activeTab === 'settings' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white hover:bg-gray-700'}`}
             >
                <Settings size={14} className={`mr-1 ${lang === 'ar' ? 'ml-1 mr-0' : ''}`} /> {t.sidebar.settings}
             </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
           {renderSidebarContent()}
        </div>
      </div>

      {/* --- PREVIEW AREA (Right) --- */}
      <div className="flex-1 bg-gray-950 flex justify-center overflow-auto p-10 custom-scrollbar relative">
        <div className="transform scale-[0.6] origin-top md:scale-[0.7] lg:scale-[0.85] xl:scale-90 transition-transform duration-300">
            {/* The ID here is what html2canvas targets */}
            {previewMode === 'fixtures' ? (
                <FixturePreview id="fixture-canvas" config={config} matches={matches} tbaLabel={t.preview.refereesTba} />
            ) : (
                <ResultsPreview
                    id="fixture-canvas"
                    config={config}
                    matches={matches.filter(m => m.isFinished || m.homeScore !== '0' || m.awayScore !== '0' || (m.setScores || []).some(Boolean))}
                    tbaLabel={t.preview.refereesTba}
                />
            )}
        </div>
      </div>

      {/* --- MATCH EDIT MODAL --- */}
      <MatchModal 
          isOpen={isModalOpen}
          match={getMatchForModal()}
          savedTeams={savedTeams}
          savedReferees={savedReferees}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveMatch}
          labels={t.editor}
          lang={lang}
      />

    </div>
  );
};

export default App;