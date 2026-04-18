/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Wind, 
  BookOpen, 
  Settings as SettingsIcon, 
  Pause, 
  Play, 
  ArrowLeft,
  Info,
  Volume2,
  Vibrate,
  CirclePause,
  Timer as RestIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BreathingPhase, 
  BreathingSettings, 
  DEFAULT_SETTINGS, 
  ViewTab,
  TECHNIQUES
} from './types';

// --- Utilities ---

const playPing = (frequency: number = 440) => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.15);
  } catch (e) {
    console.warn('Audio context failed', e);
  }
};

// --- Components ---

const Header = ({ title, showBack, onBack, onSettings }: { title: string, showBack?: boolean, onBack?: () => void, onSettings?: () => void }) => (
  <header className="flex justify-between items-center px-6 py-4 w-full bg-surface sticky top-0 z-50">
    <div className="flex items-center gap-2">
      {showBack ? (
        <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-surface-container-low transition-colors">
          <ArrowLeft size={24} className="text-primary" />
        </button>
      ) : (
        <Wind size={24} className="text-primary" />
      )}
      <span className="font-semibold tracking-tight text-lg text-primary">{title}</span>
    </div>
    {onSettings && (
      <button onClick={onSettings} className="p-2 rounded-full hover:bg-surface-container-low transition-colors">
        <SettingsIcon size={20} className="text-on-surface-variant" />
      </button>
    )}
  </header>
);

const BottomNav = ({ activeTab, onTabChange }: { activeTab: ViewTab, onTabChange: (tab: ViewTab) => void }) => (
  <nav className="fixed bottom-0 w-full z-50 flex justify-around items-center px-8 pb-6 pt-4 glass-nav shadow-[0_-8px_32px_rgba(57,105,70,0.05)] rounded-t-3xl md:hidden">
    <button 
      onClick={() => onTabChange('BREATH')}
      className={`flex flex-col items-center justify-center rounded-full px-6 py-1.5 transition-all Active:scale-95 duration-200 ${activeTab === 'BREATH' ? 'bg-secondary-container text-primary' : 'text-on-surface-variant'}`}
    >
      <Wind size={20} />
      <span className="text-[12px] font-medium mt-0.5">Breath</span>
    </button>
    <button 
      onClick={() => onTabChange('LIBRARY')}
      className={`flex flex-col items-center justify-center transition-all Active:scale-95 duration-200 ${activeTab === 'LIBRARY' ? 'text-primary' : 'text-on-surface-variant'}`}
    >
      <BookOpen size={20} />
      <span className="text-[12px] font-medium mt-0.5">Library</span>
    </button>
    <button 
      onClick={() => onTabChange('SETTINGS')}
      className={`flex flex-col items-center justify-center transition-all Active:scale-95 duration-200 md:hidden ${activeTab === 'SETTINGS' ? 'text-primary' : 'text-on-surface-variant'}`}
    >
      <SettingsIcon size={20} />
      <span className="text-[12px] font-medium mt-0.5">Settings</span>
    </button>
  </nav>
);

// --- main views ---

const BreathingTimer = ({ settings }: { settings: BreathingSettings }) => {
  const [phase, setPhase] = useState<BreathingPhase>('INHALE');
  const [timeLeft, setTimeLeft] = useState(settings.inhale);
  const [isActive, setIsActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const getNextPhase = useCallback((current: BreathingPhase): { next: BreathingPhase, duration: number } => {
    const cycle: BreathingPhase[] = ['INHALE', 'HOLD_FULL', 'EXHALE', 'HOLD_EMPTY'];
    let idx = cycle.indexOf(current);
    
    for (let i = 1; i <= 4; i++) {
        const nextIdx = (idx + i) % 4;
        const nextPhase = cycle[nextIdx];
        const duration = nextPhase === 'INHALE' ? settings.inhale :
                         nextPhase === 'HOLD_FULL' ? settings.holdFull :
                         nextPhase === 'EXHALE' ? settings.exhale : settings.holdEmpty;
        
        if (duration > 0) return { next: nextPhase, duration };
    }
    return { next: 'INHALE', duration: settings.inhale };
  }, [settings]);

  useEffect(() => {
    if (!isActive) {
        setTimeLeft(settings.inhale);
        setPhase('INHALE');
    }
  }, [settings.inhale, isActive]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      const { next, duration } = getNextPhase(phase);
      setPhase(next);
      setTimeLeft(duration);
      
      // Haptic feedback placeholder
      if (settings.hapticFeedback && 'vibrate' in navigator) {
        navigator.vibrate(100);
      }

      // Sound feedback
      if (settings.soundCues) {
        playPing(phase === 'INHALE' ? 523.25 : 440); // C5 for inhale, A4 for others
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [isActive, timeLeft, phase, getNextPhase, settings.hapticFeedback]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setPhase('INHALE');
    setTimeLeft(settings.inhale);
  };

  const getPhaseLabel = (p: BreathingPhase) => {
    switch (p) {
      case 'INHALE': return 'INHALE';
      case 'HOLD_FULL': return 'HOLD';
      case 'EXHALE': return 'EXHALE';
      case 'HOLD_EMPTY': return 'REST';
    }
  };

  const currentScale = phase === 'INHALE' ? 1.2 : phase === 'EXHALE' ? 0.8 : phase === 'HOLD_FULL' ? 1.2 : 0.8;

  return (
    <div className="flex-1 flex flex-col items-center justify-center relative px-6 w-full">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <motion.div 
          animate={{ scale: isActive ? currentScale : 1, opacity: isActive ? 0.25 : 0.15 }}
          transition={{ duration: timeLeft, ease: "easeInOut" }}
          className="breathing-blob w-[500px] h-[500px] rounded-full" 
        />
      </div>

      <div className="relative z-10 w-full max-w-md flex flex-col items-center">
        {/* Breath Visualizer */}
        <div className="relative w-72 h-72 md:w-80 md:h-80 flex items-center justify-center mb-16">
          <div className="absolute inset-0 border-2 border-primary/5 rounded-full" />
          <motion.div 
            animate={{ 
              scale: isActive ? currentScale : 1,
            }}
            transition={{ duration: timeLeft, ease: "linear" }}
            className="w-full h-full rounded-full bg-gradient-to-br from-primary-container to-primary/20 opacity-20 flex items-center justify-center"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.span 
                key={phase}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-on-surface-variant font-medium tracking-[0.2em] mb-2 text-sm uppercase"
              >
                {getPhaseLabel(phase)}
              </motion.span>
            </AnimatePresence>
            <h1 className="text-7xl md:text-8xl font-extrabold text-primary tracking-tighter tabular-nums">
              {String(timeLeft).padStart(2, '0')}
            </h1>
          </div>
        </div>

        {/* Phase Indicators */}
        <div className="w-full flex justify-between items-center px-4 mb-24 max-w-sm">
          {(['INHALE', 'HOLD_FULL', 'EXHALE', 'HOLD_EMPTY'] as const).map((p, i) => {
            const isVisible = (p === 'INHALE' && settings.inhale > 0) || 
                              (p === 'HOLD_FULL' && settings.holdFull > 0) || 
                              (p === 'EXHALE' && settings.exhale > 0) || 
                              (p === 'HOLD_EMPTY' && settings.holdEmpty > 0);
            
            if (!isVisible) return null;

            return (
              <div key={p} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${phase === p ? 'bg-primary' : 'bg-on-surface-variant/30'}`} />
                  <span className={`text-[10px] font-bold tracking-widest ${phase === p ? 'text-primary' : 'text-on-surface-variant/30'}`}>
                    {p === 'HOLD_EMPTY' ? 'REST' : p.split('_')[0]}
                  </span>
                </div>
                {i < 3 && <div className="h-[1px] flex-1 bg-outline-variant/20 mx-2" />}
              </div>
            );
          })}
        </div>

        {/* Primary Action */}
        <button 
          onClick={toggleTimer}
          className="bg-primary hover:bg-primary-dim text-on-primary px-12 py-5 rounded-full flex items-center gap-3 shadow-[0_8px_32px_rgba(57,105,70,0.15)] transition-all active:scale-95 group"
        >
          {isActive ? (
            <>
              <Pause size={24} className="transition-transform group-hover:scale-110" fill="currentColor" />
              <span className="font-bold tracking-tight text-lg uppercase">Pause Session</span>
            </>
          ) : (
            <>
              <Play size={24} className="transition-transform group-hover:scale-110" fill="currentColor" />
              <span className="font-bold tracking-tight text-lg uppercase">Start Session</span>
            </>
          )}
        </button>
        <button 
          onClick={resetTimer}
          className="mt-8 text-on-surface-variant hover:text-primary font-medium text-sm transition-colors uppercase tracking-widest"
        >
          End Early
        </button>
      </div>
    </div>
  );
};

const SettingsView = ({ settings, onUpdate }: { settings: BreathingSettings, onUpdate: (s: BreathingSettings) => void }) => {
  const updateField = (field: keyof BreathingSettings, value: number | boolean | string) => {
    onUpdate({ ...settings, [field]: value, currentTechnique: field === 'currentTechnique' ? (value as string) : 'Custom' });
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-12">
      <section className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary">Session Settings</h1>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 bg-primary-container text-on-primary-container text-[10px] font-bold rounded-md uppercase tracking-wider">{settings.currentTechnique}</span>
          <p className="text-on-surface-variant text-sm">Fine-tune your rhythmic cycle.</p>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: 'Inhale', field: 'inhale', icon: <Wind size={20} />, active: true },
          { label: 'Hold', field: 'holdFull', icon: <CirclePause size={20} />, active: false },
          { label: 'Exhale', field: 'exhale', icon: <Wind size={20} className="rotate-180" />, active: false },
          { label: 'Rest', field: 'holdEmpty', icon: <RestIcon size={20} />, active: false },
        ].map((item) => (
          <div key={item.field} className={`no-line-card p-6 rounded-xl space-y-4 ${item.active ? 'bg-surface-container-lowest' : 'bg-surface-container-low shadow-none'}`}>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <span className={item.active ? 'text-primary' : 'text-on-surface-variant'}>{item.icon}</span>
                <span className={`font-bold ${item.active ? 'text-primary' : 'text-on-surface-variant'}`}>{item.label}</span>
              </div>
              <span className={`text-2xl font-extrabold ${item.active ? 'text-primary' : 'text-on-surface-variant'}`}>{settings[item.field as keyof BreathingSettings]}s</span>
            </div>
            <input 
              type="range" 
              min="1" 
              max="15" 
              value={settings[item.field as keyof BreathingSettings] as number}
              onChange={(e) => updateField(item.field as keyof BreathingSettings, parseInt(e.target.value))}
              className="w-full h-1.5 bg-surface-container-highest rounded-full appearance-none cursor-pointer accent-primary"
            />
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-xs font-bold text-on-surface-variant tracking-widest uppercase px-1">Feedback</h2>
        <div className="no-line-card rounded-xl overflow-hidden">
          <div className="flex justify-between items-center p-5 border-b border-surface-container-low">
            <div className="flex gap-4 items-center">
              <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center">
                <Vibrate size={20} className="text-on-secondary-container" />
              </div>
              <div>
                <p className="font-bold">Haptic Feedback</p>
                <p className="text-sm text-on-surface-variant">Vibrate at phase transitions</p>
              </div>
            </div>
            <button 
              onClick={() => updateField('hapticFeedback', !settings.hapticFeedback)}
              className={`w-12 h-6 rounded-full relative flex items-center px-1 transition-colors ${settings.hapticFeedback ? 'bg-primary' : 'bg-outline-variant/30'}`}
            >
              <motion.div 
                animate={{ x: settings.hapticFeedback ? 24 : 0 }}
                className="w-4 h-4 bg-white rounded-full" 
              />
            </button>
          </div>
          <div className="flex justify-between items-center p-5">
            <div className="flex gap-4 items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${settings.soundCues ? 'bg-primary-container' : 'bg-surface-container-highest'}`}>
                <Volume2 size={20} className={settings.soundCues ? 'text-on-primary-container' : 'text-on-surface-variant'} />
              </div>
              <div>
                <p className={`font-bold transition-colors ${settings.soundCues ? 'text-on-surface' : 'text-on-surface-variant'}`}>Sound Cues</p>
                <p className="text-sm text-on-surface-variant">Chimes and ambient guides</p>
              </div>
            </div>
            <button 
              onClick={() => {
                updateField('soundCues', !settings.soundCues);
                if (!settings.soundCues) playPing(659.25); // Feedback on enable
              }}
              className={`w-12 h-6 rounded-full relative flex items-center px-1 transition-colors ${settings.soundCues ? 'bg-primary' : 'bg-outline-variant/30'}`}
              aria-label="Toggle Sound Cues"
            >
              <motion.div 
                animate={{ x: settings.soundCues ? 24 : 0 }}
                className="w-4 h-4 bg-white rounded-full shadow-sm" 
              />
            </button>
          </div>
        </div>
      </section>

      <section className="bg-primary-container/30 p-8 rounded-3xl space-y-6 relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <Info size={20} />
            <h2 className="font-bold text-lg">About Box Breathing</h2>
          </div>
          <p className="text-on-primary-container leading-relaxed">
            Box breathing, also known as four-square breathing, is a powerful stress management technique used by Navy SEALs and athletes. It involves four equal steps: inhaling, holding, exhaling, and holding again.
          </p>
          <p className="text-on-primary-container leading-relaxed">
            By regulating your autonomic nervous system, you can clear your mind, relax your body, and improve your focus in as little as two minutes.
          </p>
        </div>
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-primary/10 rounded-full blur-3xl" />
      </section>

      <div className="rounded-3xl overflow-hidden aspect-[16/9]">
        <img 
          alt="Zen Atmosphere" 
          className="w-full h-full object-cover grayscale opacity-40 mix-blend-multiply" 
          src="https://picsum.photos/seed/meditation/800/450"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
};

const LibraryView = ({ settings, onSelect }: { settings: BreathingSettings, onSelect: (technique: any) => void }) => (
  <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
    <section className="space-y-2">
      <h1 className="text-3xl font-extrabold tracking-tight text-primary">Breathing Library</h1>
      <p className="text-on-surface-variant">Techniques to master your state of mind.</p>
    </section>

    <div className="grid grid-cols-1 gap-4">
      {[
        { id: 'BOX', title: 'Box Breathing', subtitle: 'Focus & Calm', time: '4-4-4-4' },
        { id: 'RELAX', title: '4-7-8 Technique', subtitle: 'Deep Sleep', time: '4-7-8-0' },
        { id: 'EQUAL', title: 'Equal Breath', subtitle: 'Balance', time: '5-0-5-0' },
        { id: 'POWER', title: 'Power Breath', subtitle: 'Energy Boost', time: '1-0-1-0' },
      ].map((item) => {
        const isActive = settings.currentTechnique === item.title;
        return (
          <button 
            key={item.id} 
            onClick={() => onSelect(TECHNIQUES[item.id as keyof typeof TECHNIQUES])}
            className={`no-line-card p-6 rounded-2xl flex justify-between items-center group cursor-pointer hover:bg-surface-container-low transition-all text-left w-full ${isActive ? 'bg-primary-container/20' : ''}`}
          >
            <div>
              <h3 className={`font-bold transition-colors ${isActive ? 'text-primary' : 'group-hover:text-primary'}`}>{item.title}</h3>
              <p className="text-sm text-on-surface-variant italic">{item.subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">{item.time}</span>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${isActive ? 'bg-primary text-on-primary' : 'bg-surface-container-highest text-on-surface-variant group-hover:bg-primary/10 group-hover:text-primary'}`}>
                {isActive ? <Wind size={14} /> : <Play size={14} fill="currentColor" />}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab ] = useState<ViewTab>('BREATH');
  const [settings, setSettings] = useState<BreathingSettings>(DEFAULT_SETTINGS);

  const renderView = () => {
    switch (activeTab) {
      case 'BREATH': return <BreathingTimer settings={settings} />;
      case 'LIBRARY': return (
        <LibraryView 
          settings={settings} 
          onSelect={(tech) => {
            setSettings({ ...settings, ...tech, currentTechnique: tech.name });
            setActiveTab('BREATH');
          }} 
        />
      );
      case 'SETTINGS': return <SettingsView settings={settings} onUpdate={setSettings} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden pb-20 md:pb-0">
      <Header 
        title={activeTab === 'SETTINGS' ? 'Session Settings' : 'The Atmospheric Lung'} 
        showBack={activeTab !== 'BREATH'}
        onBack={() => setActiveTab('BREATH')}
        onSettings={activeTab !== 'SETTINGS' ? () => setActiveTab('SETTINGS') : undefined}
      />
      
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: activeTab === 'BREATH' ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: activeTab === 'BREATH' ? 20 : -20 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="flex-1 flex flex-col"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      
      {/* Desktop Navigation Shell */}
      <div className="hidden md:flex fixed right-8 top-1/2 -translate-y-1/2 flex-col gap-6 z-50">
        {[
          { id: 'BREATH', icon: <Wind size={24} />, label: 'Breath' },
          { id: 'LIBRARY', icon: <BookOpen size={24} />, label: 'Library' },
          { id: 'SETTINGS', icon: <SettingsIcon size={24} />, label: 'Settings' },
        ].map((nav) => (
          <div key={nav.id} className="group relative">
            <div className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-surface-container-lowest text-primary px-3 py-1 rounded-lg text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-sm">
              {nav.label}
            </div>
            <button 
              onClick={() => setActiveTab(nav.id as ViewTab)}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${activeTab === nav.id ? 'bg-primary text-on-primary shadow-primary/30' : 'bg-surface-container-lowest text-on-surface-variant hover:text-primary'}`}
            >
              {nav.icon}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
