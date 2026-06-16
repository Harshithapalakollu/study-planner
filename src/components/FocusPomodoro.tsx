import React, { useState, useEffect, useRef } from 'react';
import { Subject, StudySession } from '../types';
import { LucideIcon } from './LucideIcon';
import { audioManager } from '../utils/audio';
import { motion } from 'motion/react';

interface FocusPomodoroProps {
  subjects: Subject[];
  onRecordStudySession: (subjectId: string, durationMinutes: number) => void;
  // Distraction free togglers passed to central state
  isDistractionFree: boolean;
  onToggleDistractionFree: (val: boolean) => void;
}

export const FocusPomodoro = ({
  subjects,
  onRecordStudySession,
  isDistractionFree,
  onToggleDistractionFree
}: FocusPomodoroProps) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || '');

  // Timers: Work (25m), Short Break (5m), Long Break (15m)
  const [workMinutes, setWorkMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [longBreakMinutes, setLongBreakMinutes] = useState(15);

  const [mode, setMode] = useState<'work' | 'short' | 'long'>('work');
  const [isActive, setIsActive] = useState(false);
  
  // Custom states
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [ambientSound, setAmbientSound] = useState<'none' | 'rain' | 'waves' | 'forest' | 'white-noise'>('none');
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimestampRef = useRef<number | null>(null);
  const totalDurationRef = useRef<number>(25 * 60);

  // Initialize seconds left when mode or custom settings change
  useEffect(() => {
    if (!isActive) {
      const getDuration = () => {
        if (mode === 'work') return workMinutes * 60;
        if (mode === 'short') return breakMinutes * 60;
        return longBreakMinutes * 60;
      };
      setSecondsLeft(getDuration());
      totalDurationRef.current = getDuration();
    }
  }, [mode, workMinutes, breakMinutes, longBreakMinutes, isActive]);

  // Handle countdown
  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, mode]);

  // Play/stop ambient sound on selection changes
  const handleSoundChange = (sound: 'none' | 'rain' | 'waves' | 'forest' | 'white-noise') => {
    setAmbientSound(sound);
    if (sound === 'none') {
      audioManager.stop();
    } else {
      audioManager.play(sound);
    }
  };

  // Terminate sound on unmount
  useEffect(() => {
    return () => {
      audioManager.stop();
    };
  }, []);

  const handleTimerComplete = () => {
    setIsActive(false);
    audioManager.stop();
    setAmbientSound('none');

    // Synthesize gentle browser notification chime using Web Audio
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5 note
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5 note
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.30); // G5 note
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.9);
    } catch (e) {
      // Browser blocks audio until interaction
    }

    if (mode === 'work') {
      alert("Core study slot complete! Fantastic focus. Recording session.");
      // Record session to dashboard state
      if (selectedSubjectId) {
        onRecordStudySession(selectedSubjectId, workMinutes);
      }
      // Auto switch to break mode
      setMode('short');
    } else {
      alert("Break complete! Ready to slide back into focus?");
      setMode('work');
    }
  };

  const togglePlay = () => {
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    const duration = mode === 'work' ? workMinutes * 60 : mode === 'short' ? breakMinutes * 60 : longBreakMinutes * 60;
    setSecondsLeft(duration);
    totalDurationRef.current = duration;
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  // SVG circular path calculations
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = totalDurationRef.current > 0 ? secondsLeft / totalDurationRef.current : 0;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const getModeColorClass = () => {
    if (mode === 'work') return 'text-violet-500 hover:text-violet-600 border-violet-100';
    if (mode === 'short') return 'text-emerald-500 hover:text-emerald-600 border-emerald-100';
    return 'text-sky-500 hover:text-sky-600 border-sky-100';
  };

  const getProgCircleColorClass = () => {
    if (mode === 'work') return 'stroke-violet-500 dark:stroke-violet-400';
    if (mode === 'short') return 'stroke-emerald-500 dark:stroke-emerald-400';
    return 'stroke-sky-500 dark:stroke-sky-400';
  };

  return (
    <div className={`space-y-6 ${isDistractionFree ? 'max-w-xl mx-auto py-12' : ''}`} id="pomodoro-focus-container">
      {/* Hide metadata in distraction free mode */}
      {!isDistractionFree && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4" id="pomodoro-header">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Zen Focus Arena</h2>
            <p className="text-xs text-neutral-500">Configure study intervals and trigger calming procedural ambient sound nodes</p>
          </div>
          
          <button
            onClick={() => onToggleDistractionFree(true)}
            className="px-3.5 py-1.5 rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 hover:bg-violet-100 text-xs font-semibold cursor-pointer border border-violet-100 dark:border-violet-900/50 flex items-center gap-1.5 transition-colors"
            id="enter-zen-space-btn"
          >
            <LucideIcon name="Maximize2" size={13} /> Focus Floating Space
          </button>
        </div>
      )}

      {/* Main Focus card stack */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-6 shadow-sm flex flex-col items-center justify-center space-y-6" id="pomodoro-timer-stage">
        {/* Toggle mode buttons */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-400">
          <button
            onClick={() => { setMode('work'); resetTimer(); }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'work'
                ? 'bg-white dark:bg-neutral-900 text-violet-600 dark:text-violet-400 shadow-2xs font-bold'
                : 'hover:text-neutral-600'
            }`}
          >
            Study Segment
          </button>
          <button
            onClick={() => { setMode('short'); resetTimer(); }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'short'
                ? 'bg-white dark:bg-neutral-900 text-emerald-600 dark:text-emerald-400 shadow-2xs font-bold'
                : 'hover:text-neutral-600'
            }`}
          >
            Short Rest
          </button>
          <button
            onClick={() => { setMode('long'); resetTimer(); }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'long'
                ? 'bg-white dark:bg-neutral-900 text-sky-600 dark:text-sky-400 shadow-2xs font-bold'
                : 'hover:text-neutral-600'
            }`}
          >
            Long Rest
          </button>
        </div>

        {/* Circular custom Countdown SVG Progress bar */}
        <div className="relative flex items-center justify-center my-4 w-52 h-52 lg:w-60 lg:h-60" id="radial-clock-wheel">
          <svg className="w-full h-full -rotate-90">
            {/* Background ring */}
            <circle
              cx="50%"
              cy="50%"
              r={radius}
              className="fill-transparent stroke-neutral-50 dark:stroke-neutral-800/60"
              strokeWidth="4"
            />
            {/* Active countdown animated progress ring */}
            <motion.circle
              cx="50%"
              cy="50%"
              r={radius}
              className={`fill-transparent ${getProgCircleColorClass()}`}
              strokeWidth="5"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ ease: "linear" }}
            />
          </svg>

          {/* Time digits & details overlayed inside center */}
          <div className="absolute text-center space-y-1">
            <h1 className="text-4xl lg:text-5xl font-mono font-bold tracking-tight text-neutral-800 dark:text-neutral-100">
              {formatTime(secondsLeft)}
            </h1>
            <p className="text-[10px] uppercase font-bold tracking-widest text-neutral-400">
              {mode === 'work' ? 'stay focused' : 'rest period'}
            </p>
          </div>
        </div>

        {/* Play control triggers */}
        <div className="flex items-center gap-4">
          <button
            onClick={resetTimer}
            className="p-3 rounded-2xl bg-neutral-50 hover:bg-neutral-150 text-neutral-500 border border-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-750 dark:border-neutral-700 transition"
            title="Reset timer"
            id="reset-pomodoro-btn"
          >
            <LucideIcon name="RotateCcw" size={16} />
          </button>

          <button
            onClick={togglePlay}
            className={`p-5 rounded-3xl text-white shadow-md hover:scale-103 active:scale-98 transition ${
              mode === 'work' ? 'bg-violet-600 hover:bg-violet-700' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
            id="play-pause-pomodoro-btn"
          >
            <LucideIcon name={isActive ? 'Pause' : 'Play'} size={24} className="fill-white" />
          </button>

          <button
            onClick={handleTimerComplete}
            className="p-3 rounded-2xl bg-neutral-50 hover:bg-neutral-150 text-neutral-500 border border-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-750 dark:border-neutral-700 transition"
            title="Fast forward slot (for testing)"
            id="skip-pomodoro-btn"
          >
            <LucideIcon name="FastForward" size={16} />
          </button>
        </div>

        {/* Ambient Synthesized sounds selector */}
        <div className="w-full max-w-sm space-y-2 border-t border-solid border-neutral-100 dark:border-neutral-800 pt-5">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block text-center mb-1">
            Calming Ambient Synthesizers (Web Audio API)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {(['none', 'rain', 'waves', 'forest', 'white-noise'] as const).map((sound) => {
              const isChosen = ambientSound === sound;
              const soundLabels: Record<string, string> = {
                none: 'Silent',
                rain: 'Rain 🌦️',
                waves: 'Waves 🌊',
                forest: 'Forest 🍃',
                'white-noise': 'Pink 🎚️'
              };

              return (
                <button
                  key={sound}
                  type="button"
                  onClick={() => handleSoundChange(sound)}
                  className={`py-1.5 px-2 rounded-xl text-center border text-[10px] font-semibold transition cursor-pointer capitalize leading-none truncate ${
                    isChosen
                      ? 'bg-violet-50 border-violet-200 text-violet-700 dark:bg-violet-950/40 dark:border-violet-900 dark:text-violet-300 font-bold scale-102'
                      : 'bg-transparent border-neutral-150 hover:border-neutral-300 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400'
                  }`}
                  id={`sound-selector-${sound}`}
                >
                  {soundLabels[sound]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Associated Subject picker (so session maps correctly to user charts) */}
        {!isDistractionFree && subjects.length > 0 && (
          <div className="w-full max-w-xs space-y-1.5 pt-2 flex flex-col items-center">
            <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
              Associate Active Session With:
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full max-w-xs p-2 rounded-xl border border-neutral-200 dark:border-slate-800 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500 dark:bg-neutral-900"
              id="pomodoro-subject-picker"
            >
              {subjects.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Quick interval settings */}
        {!isDistractionFree && (
          <div className="grid grid-cols-3 gap-3 w-full border-t border-neutral-100 dark:border-neutral-800 pt-5 text-center">
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-neutral-400 block uppercase">Work Mins</span>
              <input
                type="number"
                min="5"
                max="120"
                value={workMinutes}
                onChange={(e) => setWorkMinutes(Math.max(5, parseInt(e.target.value) || 25))}
                className="w-full max-w-[65px] mx-auto p-1 border rounded-lg text-center text-xs dark:bg-neutral-800 dark:border-neutral-700 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-neutral-400 block uppercase">Short Mins</span>
              <input
                type="number"
                min="1"
                max="45"
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Math.max(1, parseInt(e.target.value) || 5))}
                className="w-full max-w-[65px] mx-auto p-1 border rounded-lg text-center text-xs dark:bg-neutral-800 dark:border-neutral-700 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-neutral-400 block uppercase">Long Mins</span>
              <input
                type="number"
                min="5"
                max="60"
                value={longBreakMinutes}
                onChange={(e) => setLongBreakMinutes(Math.max(5, parseInt(e.target.value) || 15))}
                className="w-full max-w-[65px] mx-auto p-1 border rounded-lg text-center text-xs dark:bg-neutral-800 dark:border-neutral-700 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Exit Floating Arena for Distraction Free mode */}
        {isDistractionFree && (
          <div className="pt-2">
            <button
              onClick={() => onToggleDistractionFree(false)}
              className="px-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 hover:text-white text-white text-xs font-semibold cursor-pointer shadow-md flex items-center gap-2 transition"
              id="exit-distraction-free-btn"
            >
              <LucideIcon name="Minimize2" size={13} /> Exit Focus Canvas
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
