import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Car,
  Compass,
  FileCheck2,
  Gauge,
  GraduationCap,
  Heart,
  HelpCircle,
  Play,
  Send,
  Settings,
  ShieldAlert,
  Star,
  Trophy,
  User,
} from 'lucide-react';
import { BENIN_CITIES } from '../data/beninCities';
import { MISSIONS, QUIZ_QUESTIONS, ROAD_SIGNS } from '../data/curriculum';
import { TRANSLATIONS } from '../i18n/translations';
import { computeStars } from '../simulator/missionCheckpoints';
import { BeninCity, Language, PlayerProfile, VehicleKind } from '../types/app';
import { soundEngine } from '../utils/soundEngine';
import { loadQaThreads, saveQaThreads } from '../utils/storage';
import { RoadSignGraphic } from './RoadSignGraphic';

interface HomeHubViewProps {
  language: Language;
  profile: PlayerProfile;
  onLaunchDrive: (city: BeninCity, missionId?: string, vehicle?: VehicleKind) => void;
  onLaunchArcadeQuiz: () => void;
  onNavigateCode: (subTab: 'lessons' | 'signs' | 'exams' | 'ask') => void;
  onNavigateMissions: (subTab: 'missions' | 'profile' | 'results' | 'settings') => void;
  onNavigateUnity: () => void;
  onChangeLanguage: (lang: Language) => void;
}

const SUGGESTED_QUESTIONS: Record<Language, string[]> = {
  fr: [
    'Quelle distance laisser pour dépasser une moto zémidjan ?',
    'Le port du casque est-il obligatoire pour le passager à moto ?',
    'Que faire si un feu passe au jaune à 30 mètres du carrefour ?',
    'Comment réussir un créneau sans toucher le trottoir ?',
  ],
  en: [
    'How much clearance must I leave when passing a zémidjan motorcycle?',
    'Is a helmet mandatory for motorcycle passengers in Benin?',
    'What should I do when a traffic light turns amber 30m ahead?',
    'How do I parallel park cleanly without hitting the curb?',
  ],
  es: [
    '¿Qué distancia lateral dejar al adelantar una moto zémidjan?',
    '¿Es obligatorio el casco para el pasajero en moto?',
    '¿Qué hacer ante un semáforo en ámbar a 30 metros?',
    '¿Cómo estacionar en paralelo sin tocar el bordillo?',
  ],
  pt: [
    'Que distância deixar ao ultrapassar uma mota zémidjan?',
    'O capacete é obrigatório para o passageiro de mota?',
    'O que fazer quando o semáforo passa a amarelo a 30 metros?',
    'Como fazer estacionamento paralelo sem bater no passeio?',
  ],
};

export const HomeHubView: React.FC<HomeHubViewProps> = ({
  language,
  profile,
  onLaunchDrive,
  onLaunchArcadeQuiz,
  onNavigateCode,
  onNavigateMissions,
  onNavigateUnity,
  onChangeLanguage,
}) => {
  const t = TRANSLATIONS[language];
  const [hubMode, setHubMode] = useState<'ask' | 'mcq'>('ask');
  const [questionText, setQuestionText] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askAnswer, setAskAnswer] = useState<string | null>(null);

  // Quick interactive MCQ state directly on homepage
  const [quickIdx, setQuickIdx] = useState(2); // Starts with Moto Zémidjan question
  const [quickPicked, setQuickPicked] = useState<number | null>(null);
  const quickQuestion = QUIZ_QUESTIONS[quickIdx % QUIZ_QUESTIONS.length];

  // Career level progress (earned stars 0..3 per level)
  const levelStats = useMemo(() => {
    return MISSIONS.map((mission, idx) => {
      const runs = profile.drivingHistory.filter((r) => r.missionId === mission.id);
      let bestScore = 0;
      let bestStars: 0 | 1 | 2 | 3 = 0;
      for (const run of runs) {
        if (run.totalScore > bestScore) bestScore = run.totalScore;
        const st = computeStars(run.totalScore, mission.minScoreToPass, run.passed);
        if (st > bestStars) bestStars = st;
      }
      return {
        mission,
        levelNumber: idx + 1,
        bestScore,
        stars: bestStars,
      };
    });
  }, [profile.drivingHistory]);

  const totalStars = levelStats.reduce((sum, item) => sum + item.stars, 0);
  const nextLevel = levelStats.find((item) => item.stars === 0) ?? levelStats[0];

  const handleAskSubmit = async (customQ?: string) => {
    const q = (customQ ?? questionText).trim();
    if (!q || askLoading) return;
    if (customQ) setQuestionText(customQ);

    setAskLoading(true);
    setAskError(null);
    try {
      const res = await fetch('/api/ask-instructor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAskError(data.error || 'Service indisponible pour le moment.');
      } else {
        setAskAnswer(data.answer);
        const existing = loadQaThreads();
        saveQaThreads([
          {
            id: `qa-${Date.now()}`,
            dateIso: new Date().toISOString(),
            question: q,
            answer: data.answer,
          },
          ...existing,
        ]);
      }
    } catch {
      setAskError('Impossible de joindre le serveur pédagogique.');
    } finally {
      setAskLoading(false);
    }
  };

  const featuredScenes = [
    {
      title: 'Motos & Zémidjans en mouvement',
      subtitle: 'Pilotage Moto 3D, port du casque, angles morts et distances de sécurité.',
      img: '/src/assets/images/benin_moto_zemidjan_motion_1796918782050.jpg',
      actionLabel: 'Piloter en Moto 3D',
      onClick: () => onLaunchDrive('cotonou', 'mission-moto-cotonou', 'moto'),
    },
    {
      title: 'Rond-point de Porto-Novo',
      subtitle: 'Priorité à l’anneau giratoire, insertion et clignotant de sortie.',
      img: '/src/assets/images/benin_roundabout_3d_scene_1796918782277.jpg',
      actionLabel: 'Conduire à Porto-Novo',
      onClick: () => onLaunchDrive('porto_novo', 'mission-porto-roundabout', 'car'),
    },
    {
      title: 'Vue Cockpit & Créneau P',
      subtitle: 'Tableau de bord, rétroviseur central et manœuvre de stationnement.',
      img: '/src/assets/images/benin_cockpit_parking_3d_1796918783191.jpg',
      actionLabel: 'Atelier Créneau',
      onClick: () => onLaunchDrive('cotonou', 'mission-parking-bay', 'car'),
    },
    {
      title: 'Nationale Parakou & Poids Lourds',
      subtitle: 'Bas-côtés en latérite, boîte manuelle 5 vitesses et distances.',
      img: '/src/assets/images/parakou_highway_trucks_3d_1796918782578.jpg',
      actionLabel: 'Route de Parakou',
      onClick: () => onLaunchDrive('parakou', 'mission-parakou-national', 'car'),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      {/* Hero Section with 3D Cotonou Visual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-slate-900 border border-slate-800 rounded-2xl p-8">
          <div>
            <div className="text-xs font-medium text-amber-400">{t.home.kicker}</div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-white mt-3 leading-tight [text-wrap:balance]">
              {t.home.heroTitle}
            </h1>
            <p className="text-base text-slate-300 mt-4 leading-relaxed">
              {t.home.heroDesc}
            </p>
          </div>

          <div className="mt-7 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onLaunchDrive(
                    nextLevel.mission.city,
                    nextLevel.mission.id,
                    nextLevel.mission.recommendedVehicle ?? 'car'
                  )
                }
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Jouer Niveau {nextLevel.levelNumber}</span>
              </button>
              <button
                type="button"
                onClick={() => onLaunchDrive('cotonou', 'mission-moto-cotonou', 'moto')}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>Moto / Zémidjan 3D</span>
              </button>
              <button
                type="button"
                onClick={onLaunchArcadeQuiz}
                className="px-4 py-2.5 bg-slate-950 hover:bg-slate-800 border border-rose-500/60 text-rose-300 rounded-lg text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                <span>Défi Quiz Chrono</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateCode('ask')}
                className="px-4 py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-amber-300 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                Poser une question
              </button>
            </div>

            <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <span className="flex flex-wrap items-center gap-2">
                <span>{profile.driverName}</span>
                <span>·</span>
                <span>{profile.level}</span>
                <span>·</span>
                <strong className="font-mono text-amber-400 tabular-nums">{profile.xp} XP</strong>
                <span>·</span>
                <strong className="font-mono text-amber-300 tabular-nums inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  {totalStars}/{MISSIONS.length * 3}
                </strong>
              </span>
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1">
                {(['fr', 'en', 'es', 'pt'] as Language[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onChangeLanguage(l)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded uppercase transition-colors ${
                      language === l
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Hero 3D Rendered Image Showcase */}
        <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 min-h-[320px]">
          <img
            src="/src/assets/images/hero_cotonou_3d_driving_1796918781146.jpg"
            alt="Simulation 3D d'une voiture auto-école et de motos zémidjans à un carrefour de Cotonou"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent flex flex-col justify-end p-6">
            <div className="text-xs text-amber-400 font-medium">
              Jeu 3D temps réel · Checkpoints & Radar · Cotonou, Bénin
            </div>
            <p className="text-sm text-slate-100 mt-1 max-w-lg">
              Franchissez les balises lumineuses 3D au volant ou au guidon d’une moto zémidjan, respectez feux tricolores et piétons et décrochez 3 étoiles par niveau.
            </p>
          </div>
        </div>
      </section>

      {/* Career Mode: 6 Playable 3D Levels with Star Ratings */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>Mode Carrière — 6 Niveaux Jouables 3D</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Suivez le radar 2D et les balises lumineuses dans chaque ville du Bénin pour débloquer les 18 étoiles.
            </p>
          </div>
          <button
            type="button"
            onClick={onLaunchArcadeQuiz}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-400 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>Jouer au Défi Quiz Chrono</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {levelStats.map(({ mission, levelNumber, bestScore, stars }) => {
            const isMoto = mission.recommendedVehicle === 'moto';
            return (
              <div
                key={mission.id}
                className="bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-amber-400 font-semibold">
                      NIVEAU {levelNumber} · {isMoto ? 'MOTO 3D' : 'VOITURE 3D'}
                    </span>
                    <div className="flex items-center gap-1" aria-label={`${stars} étoiles sur 3`}>
                      {[1, 2, 3].map((idx) => (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${
                            idx <= stars
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-2">
                    {mission.title[language]}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {mission.objective[language]}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {bestScore > 0 ? `Record : ${bestScore}/100` : `Seuil : ${mission.minScoreToPass}/100`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDrive(
                        mission.city,
                        mission.id,
                        mission.recommendedVehicle ?? 'car'
                      )
                    }
                    className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>Jouer</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Column Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Véhicules pilotables 3D</div>
          <div className="text-lg font-semibold text-white mt-1">Voiture & Moto 3D</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Banque d’entraînement</div>
          <div className="font-mono text-lg font-semibold text-white mt-1 tabular-nums">
            {QUIZ_QUESTIONS.length} QCM · {ROAD_SIGNS.length} Panneaux
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Évaluation en partie</div>
          <div className="font-mono text-lg font-semibold text-white mt-1 tabular-nums">
            8 critères /100
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Export Unity 3D</div>
          <div className="text-lg font-semibold text-white mt-1">Android · iOS · Win · Mac</div>
        </div>
      </section>

      {/* 3D Scenes Visual Gallery (with Motion Motorcycles, Roundabout, Cockpit, Parakou) */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h2 className="text-xl font-semibold text-white">
            Scènes 3D & Mises en situation réelles (Voiture & Moto)
          </h2>
          <button
            type="button"
            onClick={() => onNavigateMissions('missions')}
            className="text-xs text-amber-400 hover:text-amber-300 font-medium"
          >
            Voir toutes les missions →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredScenes.map((sceneCard) => (
            <div
              key={sceneCard.title}
              className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-950 overflow-hidden">
                  <img
                    src={sceneCard.img}
                    alt={sceneCard.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-white">{sceneCard.title}</h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {sceneCard.subtitle}
                  </p>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={sceneCard.onClick}
                  className="w-full py-2 bg-slate-950 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 text-slate-100 rounded-lg text-xs font-semibold transition-colors"
                >
                  {sceneCard.actionLabel}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Road Signs Preview + Dual Live Q&A / Interactive MCQ Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Road Signs Preview */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                Icônes du Code de la route ({ROAD_SIGNS.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigateCode('signs')}
                className="text-xs text-amber-400 hover:text-amber-300 font-medium"
              >
                Tout voir →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {ROAD_SIGNS.slice(0, 6).map((sign) => (
                <button
                  key={sign.id}
                  type="button"
                  onClick={() => onNavigateCode('signs')}
                  className="bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl p-3 flex flex-col items-center text-center transition-colors"
                >
                  <RoadSignGraphic sign={sign} size={52} />
                  <span className="text-[11px] text-slate-300 mt-2 line-clamp-1">
                    {sign.symbol}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Priorités, interdictions, motos et dangers</span>
            <button
              type="button"
              onClick={() => onNavigateCode('exams')}
              className="px-3 py-1.5 bg-amber-500 text-slate-950 rounded-lg font-semibold hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              Passer un QCM
            </button>
          </div>
        </div>

        {/* Right: Visitor Q&A + Live Interactive MCQ Switch */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-amber-400" />
                <span>Questions & Réponses à choix multiples</span>
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setHubMode('ask')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    hubMode === 'ask'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Poser une question
                </button>
                <button
                  type="button"
                  onClick={() => setHubMode('mcq')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    hubMode === 'mcq'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  QCM rapide ({QUIZ_QUESTIONS.length})
                </button>
              </div>
            </div>

            {hubMode === 'ask' ? (
              <>
                <p className="text-xs text-slate-400">
                  Posez vos questions sur le Code béninois, la conduite moto/zémidjan, les feux, les priorités ou le stationnement.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {SUGGESTED_QUESTIONS[language].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleAskSubmit(q)}
                      className="text-left px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs text-slate-300 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskSubmit();
                  }}
                  className="mt-4 flex gap-2"
                >
                  <input
                    type="text"
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Ex : Comment bien prendre un rond-point à Porto-Novo en moto ?"
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={askLoading || !questionText.trim()}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{askLoading ? 'Réponse...' : 'Poser'}</span>
                  </button>
                </form>

                {askError && (
                  <div className="mt-4 bg-rose-950/70 border border-rose-800 rounded-xl p-3.5 text-xs text-rose-200">
                    {askError}
                  </div>
                )}

                {askAnswer && (
                  <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                    {askAnswer}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3 mt-2">
                <div className="text-xs text-slate-400 flex items-center justify-between">
                  <span>
                    Question {(quickIdx % QUIZ_QUESTIONS.length) + 1} / {QUIZ_QUESTIONS.length} ·{' '}
                    <span className="uppercase font-mono text-amber-400">{quickQuestion.topic}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickIdx((n) => n + 1);
                      setQuickPicked(null);
                    }}
                    className="text-amber-400 hover:text-amber-300 font-medium"
                  >
                    Autre question →
                  </button>
                </div>

                <div className="text-sm font-semibold text-white leading-snug">
                  {quickQuestion.question[language]}
                </div>

                <div className="space-y-2">
                  {quickQuestion.options[language].map((opt, idx) => {
                    const answered = quickPicked !== null;
                    const isCorrect = idx === quickQuestion.correctIndex;
                    const isPicked = idx === quickPicked;
                    let cls =
                      'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600';
                    if (answered) {
                      if (isCorrect) cls = 'bg-emerald-950 border-emerald-600 text-emerald-100';
                      else if (isPicked) cls = 'bg-rose-950 border-rose-600 text-rose-100';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (quickPicked === null) {
                            setQuickPicked(idx);
                            soundEngine.setEnabled(profile.soundEnabled);
                            soundEngine.playQuizFeedback(idx === quickQuestion.correctIndex);
                          }
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${cls}`}
                      >
                        <span className="font-mono text-slate-400 mr-2">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {quickPicked !== null && (
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 leading-relaxed">
                    <span className="font-semibold text-amber-400">Explication : </span>
                    {quickQuestion.explanation[language]}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>Basé sur les principes de sécurité routière & Loi n° 2026-18</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigateCode('exams')}
                className="text-emerald-400 hover:text-emerald-300 font-medium"
              >
                Tous les QCM & créateur →
              </button>
              <button
                type="button"
                onClick={() => onNavigateCode('ask')}
                className="text-amber-400 hover:text-amber-300 font-medium"
              >
                Espace Q&R complet →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Benin Cities Strip */}
      <section>
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-xl font-semibold text-white">{t.home.citiesTitle}</h2>
          <span className="text-xs text-slate-400">Cliquez sur une ville pour lancer le simulateur</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {Object.values(BENIN_CITIES).map((city) => {
            const matchingMission = MISSIONS.find((m) => m.city === city.id) ?? MISSIONS[0];
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => onLaunchDrive(city.id, matchingMission.id, 'car')}
                className="text-left bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/50 rounded-xl p-5 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-400">{city.region}</div>
                  <h3 className="text-lg font-semibold text-white mt-1">{city.name}</h3>
                  <p className="text-xs text-amber-400 mt-1">{city.roadType[language]}</p>
                  <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                    {city.description[language]}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-400 tabular-nums">
                    Max {city.defaultSpeedLimit} km/h
                  </span>
                  <span className="text-amber-400 font-semibold">Conduire →</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Complete Modules Grid */}
      <section>
        <h2 className="text-xl font-semibold text-white mb-5">{t.home.quickModulesTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: t.nav.simulator,
              desc: 'Voiture ou Moto 3D, boîte manuelle/embrayage, vues cockpit et créneau.',
              icon: Car,
              action: () => onLaunchDrive('cotonou', 'mission-cotonou-lights', 'car'),
            },
            {
              title: t.subNav.lessons,
              desc: 'Cours complets sur la signalisation, motos zémidjans et priorités.',
              icon: BookOpen,
              action: () => onNavigateCode('lessons'),
            },
            {
              title: `${t.subNav.signs} (${ROAD_SIGNS.length})`,
              desc: 'Panneaux STOP, Cédez, 30, 50, Sens interdit, Moto interdite, Dos-d’âne.',
              icon: Compass,
              action: () => onNavigateCode('signs'),
            },
            {
              title: `${t.subNav.exams} (${QUIZ_QUESTIONS.length} QCM)`,
              desc: 'Séries thématiques, examen complet 20 questions et générateur de QCM.',
              icon: FileCheck2,
              action: () => onNavigateCode('exams'),
            },
            {
              title: 'Missions pratiques',
              desc: 'Scénarios progressifs Voiture & Moto à Cotonou, Calavi, Porto-Novo et Parakou.',
              icon: Gauge,
              action: () => onNavigateMissions('missions'),
            },
            {
              title: t.subNav.profile,
              desc: 'Progression XP, points forts et exercices recommandés automatiquement.',
              icon: User,
              action: () => onNavigateMissions('profile'),
            },
            {
              title: 'Architecture Unity C#',
              desc: 'Dossiers, scènes, 7 scripts C# téléchargeables et guides Android/iOS/Win.',
              icon: GraduationCap,
              action: onNavigateUnity,
            },
            {
              title: t.subNav.settings,
              desc: 'Langue (FR/EN/ES/PT), boîte manuelle/auto, audio et sensibilité.',
              icon: Settings,
              action: () => onNavigateMissions('settings'),
            },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={mod.action}
                className="text-left bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-xl p-5 transition-colors"
              >
                <Icon className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-semibold text-white mt-3">{mod.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{mod.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Legal & Pedagogical Compliance Footer Block */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">Conformité réglementaire & usage éducatif : </strong>
          {t.home.legalBanner} {t.common.educationalDisclaimer}
        </div>
      </section>
    </div>
  );
};
