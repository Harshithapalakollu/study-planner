import React, { useState } from 'react';
import { Subject, Task, Resource } from '../types';
import { LucideIcon } from './LucideIcon';
import { motion, AnimatePresence } from 'motion/react';

interface SchedulerProps {
  subjects: Subject[];
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'completed'>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

interface SuggestedSlot {
  taskTitle: string;
  subjectName: string;
  subjectId: string;
  date: string;
  timeSlot: string;
  duration: number;
}

export const Scheduler = ({ subjects, tasks, onAddTask, onToggleTask, onDeleteTask }: SchedulerProps) => {
  const [filterType, setFilterType] = useState<'all' | 'task' | 'exam' | 'deadline'>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'all'>('active');
  
  // States for adding task
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [type, setType] = useState<'task' | 'exam' | 'deadline'>('task');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueTime, setDueTime] = useState('14:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [notes, setNotes] = useState('');
  
  // resource links
  const [resName, setResName] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [tempResources, setTempResources] = useState<Omit<Resource, 'id'>[]>([]);

  // Suggested Slots State
  const [suggestedSlots, setSuggestedSlots] = useState<SuggestedSlot[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const handleAddResource = () => {
    if (!resName.trim() || !resUrl.trim()) return;
    setTempResources([...tempResources, { type: 'link', name: resName, url: resUrl }]);
    setResName('');
    setResUrl('');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subjectId) return;

    onAddTask({
      title,
      subjectId,
      type,
      dueDate,
      dueTime,
      durationMinutes,
      notes: notes.trim() || undefined,
      resources: tempResources.map((r, index) => ({ ...r, id: `res-${Date.now()}-${index}` }))
    });

    // Reset Form
    setTitle('');
    setNotes('');
    setTempResources([]);
    setShowAddForm(false);
  };

  // Filtered Tasks
  const filteredTasks = tasks.filter(task => {
    const typeOk = filterType === 'all' || task.type === filterType;
    const statusOk = 
      statusFilter === 'all' ||
      (statusFilter === 'active' && !task.completed) ||
      (statusFilter === 'completed' && task.completed);
    return typeOk && statusOk;
  });

  // Smart Scheduler Logic: Suggest Study Slots for upcoming active tasks
  const handleAutoSuggest = () => {
    setIsSuggesting(true);
    setSuggestedSlots([]);

    setTimeout(() => {
      const activeTasks = tasks.filter(t => !t.completed);
      if (activeTasks.length === 0) {
        setIsSuggesting(false);
        return;
      }

      // Sort tasks by due date (soonest first)
      const sortedTasks = [...activeTasks].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
      
      const suggestions: SuggestedSlot[] = [];
      const daysToSuggest = 3;
      const today = new Date();
      
      const timeSlots = [
        { label: 'Morning Slot 🌅', range: '09:00 - 10:30' },
        { label: 'Afternoon Slot ☀️', range: '14:30 - 16:00' },
        { label: 'Evening Slot 🌙', range: '19:30 - 21:00' }
      ];

      let taskIndex = 0;
      for (let dayOffset = 0; dayOffset < daysToSuggest; dayOffset++) {
        const targetDate = new Date();
        targetDate.setDate(today.getDate() + dayOffset);
        const dateStr = targetDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

        // Fill up to 2 slots per day with priority tasks
        for (let s = 0; s < Math.min(timeSlots.length, 2); s++) {
          if (taskIndex >= sortedTasks.length) break;
          const currentTask = sortedTasks[taskIndex];
          const subj = subjects.find(s => s.id === currentTask.subjectId);

          suggestions.push({
            taskTitle: currentTask.title,
            subjectName: subj?.name || 'General Study',
            subjectId: currentTask.subjectId,
            date: dateStr,
            timeSlot: timeSlots[s + dayOffset % 2].range, // oscillate slots
            duration: currentTask.durationMinutes
          });

          taskIndex++;
        }
      }

      setSuggestedSlots(suggestions);
      setIsSuggesting(false);
    }, 800);
  };

  return (
    <div className="space-y-6" id="scheduler-component-container">
      {/* Upper header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Smart Schedule Planner</h2>
          <p className="text-xs text-neutral-500">Plan tasks, exam parameters, and auto-generate ideal review blocks</p>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Smart Suggest trigger */}
          <button
            onClick={handleAutoSuggest}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all shadow-md shadow-violet-100 dark:shadow-none"
            id="smart-algo-scheduler-btn"
          >
            <LucideIcon name="Sparkles" size={14} /> Auto-Suggest Slots
          </button>
          
          <button
            onClick={() => {
              if (subjects.length === 0) {
                alert("Please create a subject first before designing a study task!");
                return;
              }
              setSubjectId(subjects[0].id);
              setShowAddForm(!showAddForm);
            }}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer animate-none"
            id="trigger-add-task-form-btn"
          >
            <LucideIcon name={showAddForm ? 'X' : 'Plus'} size={14} /> {showAddForm ? 'Close Editor' : 'New Task'}
          </button>
        </div>
      </div>

      {/* Suggested Slots Panel */}
      {isSuggesting || suggestedSlots.length > 0 ? (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-50/50 to-purple-50/30 dark:from-violet-950/20 dark:to-purple-950/10 border border-violet-100 dark:border-violet-900/50" id="suggestions-render-panel">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-widest flex items-center gap-1.5">
              <LucideIcon name="Sparkles" size={14} /> AI-Powered Intelligent Study Slots
            </span>
            <button 
              onClick={() => setSuggestedSlots([])}
              className="text-xs text-neutral-400 hover:text-neutral-600 hover:underline"
            >
              Clear
            </button>
          </div>
          
          {isSuggesting ? (
            <div className="py-6 flex flex-col items-center justify-center gap-2">
              <div className="w-5 h-5 border-2 border-violet-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-violet-600 dark:text-violet-400 font-medium">Analyzing upcoming workload and gaps...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {suggestedSlots.map((slot, index) => {
                const sub = subjects.find(s => s.id === slot.subjectId);
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-3.5 rounded-xl bg-white dark:bg-neutral-900/80 border border-neutral-100 dark:border-neutral-800 shadow-2xs flex flex-col justify-between space-y-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/40 px-2 py-0.5 rounded-full uppercase">
                          {slot.date}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-400 flex items-center gap-1">
                          <LucideIcon name="Clock" size={10} /> {slot.timeSlot}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-neutral-800 dark:text-neutral-105 mt-2 line-clamp-1">{slot.taskTitle}</h4>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-dotted border-neutral-100 dark:border-neutral-800">
                      <span className="text-neutral-400">Subject: <span className="font-semibold text-neutral-700 dark:text-neutral-300">{slot.subjectName}</span></span>
                      <span className="font-bold text-neutral-500 font-mono">{slot.duration}m</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Task adding collapsible form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onSubmit={handleCreateTask}
            className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-sm space-y-4 overflow-hidden"
            id="add-task-form"
          >
            <h3 className="text-sm font-bold text-neutral-800 dark:text-neutral-200">Outline Study Project or Exam</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="Review chapters or complete sheets"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-2 rounded-xl border border-neutral-200 dark:border-neutral-850 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Subject</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full p-2 rounded-xl border border-neutral-200 dark:border-neutral-850 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500 dark:bg-neutral-900"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Classification</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full p-2 rounded-xl border border-neutral-200 dark:border-neutral-850 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500 dark:bg-neutral-900"
                >
                  <option value="task">Standard Study Task</option>
                  <option value="exam">Official Exam Date</option>
                  <option value="deadline">Project/Assignment Deadline</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Due Date</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full p-2 rounded-xl border border-neutral-200 dark:border-neutral-850 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Due Time</label>
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full p-2 rounded-xl border border-neutral-200 dark:border-neutral-850 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Est. Study Minutes</label>
                <input
                  type="number"
                  min="10"
                  max="480"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(10, parseInt(e.target.value) || 60))}
                  className="w-full p-2 rounded-xl border border-neutral-200 dark:border-neutral-850 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Additional Directives (Optional)</label>
              <textarea
                rows={2}
                placeholder="Details of the specific chapters, equations, or pages to read."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>

            {/* Quick Link resource inputs */}
            <div className="space-y-2 border-t border-neutral-100 dark:border-neutral-800 pt-3">
              <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1">
                <LucideIcon name="Link" size={10} /> Resource Links & Attachments
              </label>
              
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Website Name (e.g. Kahn Academy)"
                  value={resName}
                  onChange={(e) => setResName(e.target.value)}
                  className="flex-1 p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent text-[11px] focus:outline-none"
                />
                <input
                  type="url"
                  placeholder="Web link (e.g. https://...)"
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  className="flex-1 p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent text-[11px] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddResource}
                  className="px-3 py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs font-semibold"
                >
                  Attach
                </button>
              </div>

              {tempResources.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {tempResources.map((r, i) => (
                    <span key={i} className="text-[10px] bg-neutral-50 dark:bg-neutral-800 px-2 py-1 rounded-md text-neutral-600 dark:text-neutral-300 border flex items-center gap-1">
                      <LucideIcon name="Link" size={8} /> {r.name}
                      <button 
                        type="button" 
                        onClick={() => setTempResources(tempResources.filter((_, idx) => idx !== i))}
                        className="text-red-500 hover:text-red-700 ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-700 text-white cursor-pointer shadow-md shadow-violet-100 dark:shadow-none"
              >
                Save Task to Schedule
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Filter and task container card */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-5 shadow-xs space-y-4" id="task-list-board">
        {/* Filters bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-neutral-100 dark:border-neutral-800" id="filter-bar">
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filterType === 'all'
                  ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 font-bold'
                  : 'text-neutral-400 hover:text-neutral-600'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setFilterType('task')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
                filterType === 'task'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                  : 'text-neutral-400 hover:text-emerald-600'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Tasks
            </button>
            <button
              onClick={() => setFilterType('exam')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
                filterType === 'exam'
                  ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 font-bold'
                  : 'text-neutral-400 hover:text-violet-600'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500" /> Exams
            </button>
            <button
              onClick={() => setFilterType('deadline')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
                filterType === 'deadline'
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold'
                  : 'text-neutral-400 hover:text-amber-600'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Deadlines
            </button>
          </div>

          <div className="flex gap-1.5 border-l border-neutral-100 dark:border-neutral-800 pl-3">
            {(['active', 'completed', 'all'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 rounded-md text-xs border border-transparent hover:border-neutral-100 capitalize ${
                  statusFilter === status 
                    ? 'font-bold text-violet-600 dark:text-violet-400 bg-violet-50/50 dark:bg-violet-950/20' 
                    : 'text-neutral-400'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Tasks execution stack */}
        <div className="space-y-3" id="task-cards-stack">
          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-neutral-50 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-300">
                <LucideIcon name="Briefcase" size={18} />
              </div>
              <p className="text-xs font-medium text-neutral-400">No scheduled study blocks found in this view</p>
              <p className="text-[10px] text-neutral-400">Click New Task or try Auto-Suggest to populate slots</p>
            </div>
          ) : (
            <AnimatePresence>
              {filteredTasks.map((task) => {
                const sub = subjects.find(s => s.id === task.subjectId);
                const isOverdue = !task.completed && new Date(task.dueDate) < new Date(new Date().toDateString());
                
                return (
                  <motion.div
                    key={task.id}
                    layoutId={`task-${task.id}`}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      task.completed 
                        ? 'bg-neutral-50/60 border-neutral-100/60 text-neutral-400 dark:bg-neutral-900/30 dark:border-neutral-800/40' 
                        : 'bg-white border-neutral-100 hover:border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800'
                    }`}
                    id={`task-item-${task.id}`}
                  >
                    <div className="flex items-start gap-3.5 flex-1">
                      {/* Custom styled checkbox */}
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className={`mt-1.5 w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                          task.completed
                            ? 'bg-violet-500 border-violet-500 text-white'
                            : 'border-neutral-300 hover:border-violet-400 hover:bg-violet-50/30'
                        }`}
                        id={`toggle-task-${task.id}`}
                      >
                        {task.completed && <LucideIcon name="Check" size={12} />}
                      </button>

                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className={`text-xs font-semibold leading-normal ${task.completed ? 'line-through text-neutral-400' : 'text-neutral-800 dark:text-neutral-100'}`}>
                            {task.title}
                          </h4>
                          
                          {/* Subject Accent Name Tag */}
                          {sub && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center gap-1 border">
                              <span className={`w-1.5 h-1.5 rounded-full ${sub.color.split(' ')[0] || 'bg-neutral-400'}`} />
                              {sub.name}
                            </span>
                          )}

                          {/* Classification pill */}
                          <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                            task.type === 'exam' 
                              ? 'bg-violet-50 text-violet-600 dark:bg-violet-950/20 dark:text-violet-400' 
                              : task.type === 'deadline' 
                              ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400'
                              : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                          }`}>
                            {task.type}
                          </span>
                        </div>

                        {task.notes && (
                          <p className="text-[11px] text-neutral-400 dark:text-neutral-500">{task.notes}</p>
                        )}

                        {/* Resources Links */}
                        {task.resources && task.resources.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {task.resources.map((res) => (
                              <a
                                key={res.id}
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] inline-flex items-center gap-1 text-violet-500 hover:underline hover:text-violet-600"
                              >
                                <LucideIcon name="Link" size={8} /> {res.name}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:flex-col md:items-end gap-2 border-t md:border-t-0 border-neutral-50 dark:border-neutral-850 pt-2.5 md:pt-0">
                      {/* Timeslots metadata */}
                      <div className="text-right">
                        <span className={`text-[10px] font-medium block ${isOverdue ? 'text-red-500 font-semibold animate-pulse' : 'text-neutral-400'}`}>
                          {isOverdue ? 'Overdue: ' : 'Due: '}
                          {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          {task.dueTime ? ` @ ${task.dueTime}` : ''}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-400 block mt-0.5">
                          💼 Est. Duration: <span className="font-bold">{task.durationMinutes}m</span>
                        </span>
                      </div>

                      {/* Delete controller */}
                      <button
                        onClick={() => {
                          if (confirm(`Delete: "${task.title}"?`)) {
                            onDeleteTask(task.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-neutral-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
                        title="Delete this block"
                        id={`delete-task-${task.id}`}
                      >
                        <LucideIcon name="Trash2" size={12} />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
};
