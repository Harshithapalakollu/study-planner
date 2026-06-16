import React, { useState, useEffect } from 'react';
import { Subject, Task, Note, StudySession } from './types';
import { SubjectProgress } from './components/SubjectProgress';
import { Scheduler } from './components/Scheduler';
import { FocusPomodoro } from './components/FocusPomodoro';
import { Analytics } from './components/Analytics';
import { NotesAndResources } from './components/NotesAndResources';
import { LucideIcon } from './components/LucideIcon';
import { INITIAL_SUBJECTS, INITIAL_TASKS, INITIAL_NOTES, generateInitialSessions } from './utils/initialData';

export default function App() {
  // --- Persistent States (LocalStorage) ---
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const raw = localStorage.getItem('study_subjects');
    return raw ? JSON.parse(raw) : INITIAL_SUBJECTS;
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    const raw = localStorage.getItem('study_tasks');
    return raw ? JSON.parse(raw) : INITIAL_TASKS;
  });

  const [notes, setNotes] = useState<Note[]>(() => {
    const raw = localStorage.getItem('study_notes');
    return raw ? JSON.parse(raw) : INITIAL_NOTES;
  });

  const [sessions, setSessions] = useState<StudySession[]>(() => {
    const raw = localStorage.getItem('study_sessions');
    return raw ? JSON.parse(raw) : generateInitialSessions();
  });

  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(() => {
    const raw = localStorage.getItem('study_daily_goal');
    return raw ? parseInt(raw) : 90;
  });

  const [theme, setTheme] = useState<'pastel' | 'dark' | 'nature'>(() => {
    const raw = localStorage.getItem('study_theme');
    return (raw as any) || 'pastel';
  });

  const [font, setFont] = useState<'sans' | 'mono'>(() => {
    const raw = localStorage.getItem('study_font');
    return (raw as any) || 'sans';
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'scheduler' | 'focus' | 'notes' | 'analytics'>('dashboard');
  const [isDistractionFree, setIsDistractionFree] = useState<boolean>(false);

  // --- Sync State back to LocalStorage ---
  useEffect(() => {
    localStorage.setItem('study_subjects', JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('study_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('study_notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('study_sessions', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem('study_daily_goal', dailyGoalMinutes.toString());
  }, [dailyGoalMinutes]);

  useEffect(() => {
    localStorage.setItem('study_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('study_font', font);
  }, [font]);

  // --- Streak Calculator ---
  const calculateStreak = (): number => {
    if (sessions.length === 0) return 0;

    // Get all unique active dates
    const uniqueDates = Array.from(new Set(sessions.map(s => s.date))) as string[];
    uniqueDates.sort((a, b) => {
      return new Date(b).getTime() - new Date(a).getTime(); // descending (newest first)
    });

    if (uniqueDates.length === 0) return 0;

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Check if user has study records today or yesterday
    const firstDate = uniqueDates[0];
    if (firstDate !== todayStr && firstDate !== yesterdayStr) {
      return 0; // Streak broken
    }

    let streak = 1;
    let expectedDate = new Date(firstDate);

    for (let i = 1; i < uniqueDates.length; i++) {
      expectedDate.setDate(expectedDate.getDate() - 1);
      const expectedStr = expectedDate.toISOString().split('T')[0];

      if (uniqueDates[i] === expectedStr) {
        streak++;
      } else {
        break; // Streak sequence ended
      }
    }

    return streak;
  };

  const streakCount = calculateStreak();

  const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const level = Math.floor(totalMinutes / 120) + 1; // 1 level per 2 hours
  const xpInCurrentLevel = totalMinutes % 120;
  const xpProgressPercent = Math.min(100, Math.round((xpInCurrentLevel / 120) * 100));

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning, Harshita 👋';
    if (hr < 17) return 'Good afternoon, Harshita 👋';
    return 'Good evening, Harshita 👋';
  };

  // --- Callback handlers ---

  const handleAddSubject = (name: string, icon: string, color: string, targetHours: number) => {
    const newSub: Subject = {
      id: `subj-${Date.now()}`,
      name,
      icon,
      color,
      targetHours
    };
    setSubjects([...subjects, newSub]);
  };

  const handleDeleteSubject = (id: string) => {
    setSubjects(subjects.filter(s => s.id !== id));
    // Orphan other structures
    setTasks(tasks.filter(t => t.subjectId !== id));
    setNotes(notes.filter(n => n.subjectId !== id));
    setSessions(sessions.filter(s => s.subjectId !== id));
  };

  const handleAddTask = (blankTask: Omit<Task, 'id' | 'completed'>) => {
    const newTask: Task = {
      ...blankTask,
      id: `task-${Date.now()}`,
      completed: false
    };
    setTasks([newTask, ...tasks]);
  };

  const handleToggleTask = (id: string) => {
    setTasks(
      tasks.map(t => {
        if (t.id === id) {
          const updatedState = !t.completed;
          // If completing a task, record a quick study session as completed task block! (e.g. counts as 20 mins of session log)
          if (updatedState) {
            const todayStr = new Date().toISOString().split('T')[0];
            const sessionLog: StudySession = {
              id: `sess-comp-${Date.now()}`,
              subjectId: t.subjectId,
              durationMinutes: Math.min(60, t.durationMinutes), // capped at 60 for finishing
              date: todayStr
            };
            setSessions(prev => [sessionLog, ...prev]);
          }
          return { ...t, completed: updatedState };
        }
        return t;
      })
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const handleAddNote = (title: string, content: string, subjectId?: string) => {
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title,
      content,
      subjectId,
      updatedAt: new Date().toISOString()
    };
    setNotes([newNote, ...notes]);
  };

  const handleUpdateNote = (id: string, title: string, content: string, subjectId?: string) => {
    setNotes(
      notes.map(n => (n.id === id ? { ...n, title, content, subjectId, updatedAt: new Date().toISOString() } : n))
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes(notes.filter(n => n.id !== id));
  };

  const handleRecordStudySession = (subjectId: string, durationMinutes: number) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const newSession: StudySession = {
      id: `session-pom-${Date.now()}`,
      subjectId,
      durationMinutes,
      date: todayStr
    };
    setSessions([newSession, ...sessions]);
  };

  // --- Theme styling resolver ---
  const getThemeClass = () => {
    if (theme === 'dark') {
      return 'bg-slate-950 text-slate-100 dark';
    }
    if (theme === 'nature') {
      return 'bg-stone-50/90 text-stone-900';
    }
    // Sleek Interface Theme
    return 'bg-[#FAF9FF] text-[#2D3142]';
  };

  const getContainerClass = () => {
    if (theme === 'dark') {
      return 'bg-slate-900 border-slate-800/80 shadow-xs';
    }
    if (theme === 'nature') {
      return 'bg-stone-100 border-stone-200/60 shadow-xs';
    }
    // Beautiful pure white card with subtle lavender border and shadow
    return 'bg-white border-slate-100 shadow-[0_4px_22px_0_rgba(124,58,237,0.06)]';
  };

  const getFontClass = () => {
    return font === 'mono' ? 'font-mono' : 'font-sans';
  };

  return (
    <div className={`min-h-screen py-6 px-4 sm:px-6 transition-all duration-300 ${getThemeClass()} ${getFontClass()}`} id="study-planner-global-shell">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Header - Only render when NOT in distraction free mode */}
        {!isDistractionFree && (
          <header className={`p-6 sm:p-8 rounded-3xl border transition-all flex flex-col lg:flex-row items-center justify-between gap-6 ${getContainerClass()}`} id="app-landing-header">
            {/* Greeting & Branding */}
            <div className="flex items-center gap-4 w-full lg:w-auto">
              <div className="p-4 bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300 rounded-2xl shadow-lg shadow-violet-100 dark:shadow-none shrink-0 font-sans">
                <LucideIcon name="Sparkles" size={26} className="animate-pulse" />
              </div>
              <div className="space-y-1">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-800 dark:text-slate-100">
                  {getGreeting()}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium italic">"The secret of getting ahead is getting started."</p>
              </div>
            </div>

            {/* Level & Controls Cluster */}
            <div className="flex flex-wrap items-center gap-5 w-full lg:w-auto justify-between lg:justify-end">
              {/* Level progress indicator exactly matching design */}
              <div className="flex items-center gap-3 bg-slate-50 dark:bg-neutral-900 border border-slate-100 dark:border-neutral-800 p-2 pr-4 rounded-full shadow-sm">
                <div className="w-9 h-9 rounded-full bg-violet-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-violet-200 dark:shadow-none">
                  H
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider leading-none">LEVEL {level}</span>
                  <div className="w-20 h-1.5 bg-slate-200 dark:bg-neutral-800 rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-violet-600 rounded-full" style={{ width: `${xpProgressPercent}%` }}></div>
                  </div>
                </div>
              </div>

              {/* Theme/Font customizers side-by-side */}
              <div className="flex items-center gap-3">
                {/* Theme select */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-50 dark:bg-neutral-900 border border-slate-100 dark:border-neutral-800">
                  <button
                    onClick={() => setTheme('pastel')}
                    className={`px-3 py-1.5 text-[10px] font-extrabold rounded-lg cursor-pointer transition-all ${theme === 'pastel' ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-violet-400 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    title="Pastel theme"
                  >
                    Sleek ✨
                  </button>
                  <button
                    onClick={() => setTheme('dark')}
                    className={`px-3 py-1.5 text-[10px] font-extrabold rounded-lg cursor-pointer transition-all ${theme === 'dark' ? 'bg-white dark:bg-slate-800 text-violet-400 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                    title="Dark theme"
                  >
                    Dark 🌙
                  </button>
                  <button
                    onClick={() => setTheme('nature')}
                    className={`px-3 py-1.5 text-[10px] font-extrabold rounded-lg cursor-pointer transition-all ${theme === 'nature' ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-500 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    title="Nature-inspired theme"
                  >
                    Nature 🍃
                  </button>
                </div>

                {/* Font selector */}
                <div className="hidden sm:flex items-center gap-1 p-1 rounded-xl bg-slate-50 dark:bg-neutral-900 border border-slate-100 dark:border-neutral-800">
                  <button
                    onClick={() => setFont('sans')}
                    className={`px-2.5 py-1.5 text-[10px] font-bold rounded-lg cursor-pointer transition-colors ${font === 'sans' ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm' : 'text-slate-400'}`}
                  >
                    Sans
                  </button>
                  <button
                    onClick={() => setFont('mono')}
                    className={`px-2.5 py-1.5 text-[10px] font-bold rounded-lg cursor-pointer transition-colors ${font === 'mono' ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm' : 'text-slate-400'}`}
                  >
                    Mono
                  </button>
                </div>
              </div>
            </div>
          </header>
        )}

        {/* Primary tab select menu - Only render when NOT in distraction free mode */}
        {!isDistractionFree && (
          <nav className="flex items-center justify-center p-1.5 rounded-2xl bg-slate-100/75 dark:bg-neutral-900 border border-slate-200/50 dark:border-neutral-800 max-w-2xl mx-auto overflow-x-auto shadow-sm" id="navigation-tabs-deck">
            <div className="flex gap-1" id="navigation-tabs-deck-flex">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'dashboard'
                    ? 'bg-white dark:bg-neutral-800 text-violet-600 dark:text-violet-400 shadow-[0_2px_8px_-1px_rgba(124,58,237,0.12)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
                id="tab-btn-dashboard"
              >
                <LucideIcon name="Layers" size={14} /> My Goals
              </button>

              <button
                onClick={() => setActiveTab('scheduler')}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'scheduler'
                    ? 'bg-white dark:bg-neutral-800 text-violet-600 dark:text-violet-400 shadow-[0_2px_8px_-1px_rgba(124,58,237,0.12)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
                id="tab-btn-scheduler"
              >
                <LucideIcon name="Calendar" size={14} /> Planner
              </button>

              <button
                onClick={() => setActiveTab('focus')}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'focus'
                    ? 'bg-white dark:bg-neutral-800 text-violet-600 dark:text-violet-400 shadow-[0_2px_8px_-1px_rgba(124,58,237,0.12)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
                id="tab-btn-focus"
              >
                <LucideIcon name="Compass" size={14} /> Focus Box
              </button>

              <button
                onClick={() => setActiveTab('notes')}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'notes'
                    ? 'bg-white dark:bg-neutral-800 text-violet-600 dark:text-violet-400 shadow-[0_2px_8px_-1px_rgba(124,58,237,0.12)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
                id="tab-btn-notes"
              >
                <LucideIcon name="BookOpen" size={14} /> Journal
              </button>

              <button
                onClick={() => setActiveTab('analytics')}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'analytics'
                    ? 'bg-white dark:bg-neutral-800 text-violet-600 dark:text-violet-400 shadow-[0_2px_8px_-1px_rgba(124,58,237,0.12)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
                id="tab-btn-analytics"
              >
                <LucideIcon name="TrendingUp" size={14} /> Intelligence
              </button>
            </div>
          </nav>
        )}

        {/* Primary Screen rendering frame with fade animate checks */}
        <main className="animate-fade-in relative" id="applet-viewport-hub">
          {activeTab === 'dashboard' && !isDistractionFree && (
            <SubjectProgress
              subjects={subjects}
              sessions={sessions}
              onAddSubject={handleAddSubject}
              onDeleteSubject={handleDeleteSubject}
              dailyGoalMinutes={dailyGoalMinutes}
              onUpdateDailyGoal={setDailyGoalMinutes}
              streakCount={streakCount}
            />
          )}

          {activeTab === 'scheduler' && !isDistractionFree && (
            <Scheduler
              subjects={subjects}
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {(activeTab === 'focus' || isDistractionFree) && (
            <FocusPomodoro
              subjects={subjects}
              onRecordStudySession={handleRecordStudySession}
              isDistractionFree={isDistractionFree}
              onToggleDistractionFree={setIsDistractionFree}
            />
          )}

          {activeTab === 'notes' && !isDistractionFree && (
            <NotesAndResources
              subjects={subjects}
              notes={notes}
              onAddNote={handleAddNote}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
            />
          )}

          {activeTab === 'analytics' && !isDistractionFree && (
            <Analytics
              subjects={subjects}
              sessions={sessions}
            />
          )}
        </main>

        {/* Footer - Only render when NOT in distraction free mode */}
        {!isDistractionFree && (
          <footer className="text-center text-[10px] text-neutral-400 py-6 border-t border-neutral-100 dark:border-neutral-900 mt-12 select-none" id="app-branding-footer">
            Study Planner Cocktail &bull; Calming Aesthetic &bull; Crafted with absolute design precision
          </footer>
        )}

      </div>
    </div>
  );
}
