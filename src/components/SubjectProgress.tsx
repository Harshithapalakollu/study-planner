import React, { useState } from 'react';
import { Subject, StudySession } from '../types';
import { LucideIcon } from './LucideIcon';
import { motion, AnimatePresence } from 'motion/react';

interface SubjectProgressProps {
  subjects: Subject[];
  sessions: StudySession[];
  onAddSubject: (name: string, icon: string, color: string, targetHours: number) => void;
  onDeleteSubject: (id: string) => void;
  dailyGoalMinutes: number;
  onUpdateDailyGoal: (mins: number) => void;
  streakCount: number;
}

const ICON_OPTIONS = ['Book', 'Code', 'Calculator', 'Palette', 'Beaker', 'Music', 'Trophy', 'Languages', 'Glasses', 'PenTool'];

const COLOR_OPTIONS = [
  { name: 'Teal/Emerald', value: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60' },
  { name: 'Violet/Lavender', value: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60' },
  { name: 'Rose/Pink', value: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300 dark:border-pink-800/60' },
  { name: 'Peach/Amber', value: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60' },
  { name: 'Lavender/Purple', value: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60' },
  { name: 'Sage/Nature', value: 'bg-stone-50 text-stone-700 border-stone-200 dark:bg-stone-900/40 dark:text-stone-300 dark:border-stone-800/60' }
];

export const SubjectProgress = ({
  subjects,
  sessions,
  onAddSubject,
  onDeleteSubject,
  dailyGoalMinutes,
  onUpdateDailyGoal,
  streakCount
}: SubjectProgressProps) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubIcon, setNewSubIcon] = useState('Book');
  const [newSubColor, setNewSubColor] = useState(COLOR_OPTIONS[0].value);
  const [newSubTarget, setNewSubTarget] = useState(4); // target hours per week

  // Calculate current week's spent hours per subject
  const getSpentHours = (subjectId: string) => {
    // Current week: last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const minutes = sessions
      .filter(s => s.subjectId === subjectId && new Date(s.date) >= sevenDaysAgo)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    
    return parseFloat((minutes / 60).toFixed(1));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    onAddSubject(newSubName, newSubIcon, newSubColor, newSubTarget);
    setNewSubName('');
    setShowAddModal(false);
  };

  // Calculating daily progress towards today's goal
  const todayStr = new Date().toISOString().split('T')[0];
  const todayMins = sessions
    .filter(s => s.date === todayStr)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const dailyPercentage = Math.min(100, Math.round((todayMins / dailyGoalMinutes) * 100));

  return (
    <div className="space-y-6" id="subject-progress-container">
      {/* Upper Stats Row - Streak & Goal Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Daily Goal Card */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-xs flex flex-col justify-between" id="daily-goal-card">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium tracking-wider text-neutral-400 uppercase">Daily Study Goal</span>
              <h3 className="text-2xl font-bold font-sans tracking-tight text-neutral-800 dark:text-neutral-100">
                {todayMins}m <span className="text-sm font-normal text-neutral-400">/ {dailyGoalMinutes}m</span>
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/20 dark:text-orange-400">
              <LucideIcon name="Target" size={20} />
            </div>
          </div>
          
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{dailyPercentage}% Complete</span>
              <button 
                onClick={() => {
                  const input = prompt("Set your daily study goal (minutes):", dailyGoalMinutes.toString());
                  if (input && !isNaN(parseInt(input))) {
                    onUpdateDailyGoal(Math.max(10, parseInt(input)));
                  }
                }}
                className="text-violet-600 dark:text-violet-400 font-medium hover:underline flex items-center gap-1"
                id="edit-daily-goal-btn"
              >
                <LucideIcon name="Edit2" size={10} /> Adjust Goal
              </button>
            </div>
            <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-orange-400 to-amber-400" 
                initial={{ width: 0 }}
                animate={{ width: `${dailyPercentage}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
          </div>
        </div>

        {/* Streak Counter Card */}
        <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-xs flex flex-col justify-between" id="streak-counter-card">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium tracking-wider text-neutral-400 uppercase">Study Streak</span>
              <h3 className="text-2xl font-bold font-sans tracking-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                {streakCount} {streakCount === 1 ? 'Day' : 'Days'}
                <motion.span 
                  animate={{ scale: [1, 1.15, 1] }} 
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  className="inline-block text-orange-500"
                >
                  🔥
                </motion.span>
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/20 dark:text-orange-400">
              <LucideIcon name="Flame" size={20} />
            </div>
          </div>
          <p className="mt-4 text-xs text-neutral-500 leading-relaxed">
            {streakCount > 0 
              ? "Awesome! Keep studying every day to protect your streak. Consistency builds mastery."
              : "Start tracking active study sessions or finish tasks today to begin your streak! Key in some time."
            }
          </p>
        </div>
      </div>

      {/* Subjects Header / Toggle */}
      <div className="flex items-center justify-between mt-8" id="subjects-header-row">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Weekly Subject Progress</h2>
          <p className="text-xs text-neutral-500">Track and manage weekly study goals against targeted hours</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-violet-100 dark:shadow-none"
          id="add-subject-btn"
        >
          <LucideIcon name="Plus" size={14} /> Add Subject
        </button>
      </div>

      {/* Grid of Subject Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" id="subjects-grid">
        <AnimatePresence>
          {subjects.map((subj) => {
            const spent = getSpentHours(subj.id);
            const percentage = Math.min(100, Math.round((spent / subj.targetHours) * 100));
            return (
              <motion.div
                key={subj.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-xs flex flex-col justify-between group"
                id={`subject-card-${subj.id}`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl border border-solid ${subj.color}`}>
                        <LucideIcon name={subj.icon} size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">{subj.name}</h4>
                        <span className="text-xs text-neutral-400">Weekly Goal: {subj.targetHours}h</span>
                      </div>
                    </div>
                    {subjects.length > 1 && (
                      <button
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete ${subj.name}?`)) {
                            onDeleteSubject(subj.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-950/20 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete Subject"
                        id={`delete-subj-${subj.id}`}
                      >
                        <LucideIcon name="Trash2" size={14} />
                      </button>
                    )}
                  </div>

                  <div className="mt-6 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-neutral-500 dark:text-neutral-400">Weekly Spent: {spent}h</span>
                      <span className="font-semibold text-neutral-700 dark:text-neutral-300">{percentage}%</span>
                    </div>
                    
                    {/* Visual Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                      <motion.div 
                        className={`h-full rounded-full ${
                          percentage >= 100 
                            ? 'bg-emerald-500' 
                            : percentage >= 50 
                            ? 'bg-violet-500' 
                            : percentage >= 20 
                            ? 'bg-amber-500' 
                            : 'bg-rose-500'
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Add Subject Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="add-subject-modal">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-100 dark:border-neutral-800 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-800 dark:text-neutral-100">Create New Subject</h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-400"
              >
                <LucideIcon name="X" size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Subject Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Physics, Literature, French"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Weekly Target (Hours)</label>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    value={newSubTarget}
                    onChange={(e) => setNewSubTarget(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Icon</label>
                  <select
                    value={newSubIcon}
                    onChange={(e) => setNewSubIcon(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500 dark:bg-neutral-900"
                  >
                    {ICON_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Color picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Aesthetic Palette Theme</label>
                <div className="grid grid-cols-3 gap-2">
                  {COLOR_OPTIONS.map((col) => {
                    const isSelected = newSubColor === col.value;
                    return (
                      <button
                        key={col.value}
                        type="button"
                        onClick={() => setNewSubColor(col.value)}
                        className={`p-2 text-[10px] font-medium rounded-lg text-center border capitalize transition-all cursor-pointer ${col.value} ${
                          isSelected ? 'ring-2 ring-violet-500 scale-102 border-transparent' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {col.name.split('/')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-violet-600 hover:bg-violet-700 text-white cursor-pointer"
                >
                  Create Subject
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
