import React, { useState } from 'react';
import { Subject, StudySession } from '../types';
import { LucideIcon } from './LucideIcon';
import { motion } from 'motion/react';

interface AnalyticsProps {
  subjects: Subject[];
  sessions: StudySession[];
}

export const Analytics = ({ subjects, sessions }: AnalyticsProps) => {
  const [timeRange, setTimeRange] = useState<'7days' | '30days' | 'total'>('7days');

  // Filter sessions by range
  const getFilteredSessions = () => {
    const now = new Date();
    if (timeRange === '7days') {
      const limit = new Date();
      limit.setDate(now.getDate() - 7);
      return sessions.filter(s => new Date(s.date) >= limit);
    }
    if (timeRange === '30days') {
      const limit = new Date();
      limit.setDate(now.getDate() - 30);
      return sessions.filter(s => new Date(s.date) >= limit);
    }
    return sessions;
  };

  // Get total study minutes
  const filtered = getFilteredSessions();
  const totalMinutes = filtered.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalHours = parseFloat((totalMinutes / 60).toFixed(1));

  // Get spent hours per subject
  const subjectHours = subjects.map(sub => {
    const mins = filtered
      .filter(s => s.subjectId === sub.id)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      ...sub,
      hours: parseFloat((mins / 60).toFixed(1)),
      minutes: mins
    };
  });

  const maxHours = Math.max(...subjectHours.map(s => s.hours), 1);

  interface HeatmapDay {
    date: string;
    dayName: string;
    dayOfMonth: number;
    monthName: string;
    minutes: number;
  }

  // Generate heatmap grid for the last 42 days (6 weeks)
  const generateHeatmapData = (): HeatmapDay[] => {
    const data: HeatmapDay[] = [];
    const today = new Date();
    
    // We want 6 weeks = 42 days. Start from 41 days ago up to today
    for (let i = 41; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const daySessions = sessions.filter(s => s.date === dateStr);
      const minutes = daySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
      
      data.push({
        date: dateStr,
        dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dayOfMonth: date.getDate(),
        monthName: date.toLocaleDateString('en-US', { month: 'short' }),
        minutes
      });
    }
    return data;
  };

  const heatmapDays = generateHeatmapData();

  // Sort weeks into a 7 x 6 grid matrix
  const weeksMatrix: HeatmapDay[][] = [];
  let currentWeek: HeatmapDay[] = [];
  
  heatmapDays.forEach((day, index) => {
    currentWeek.push(day);
    if (currentWeek.length === 7 || index === heatmapDays.length - 1) {
      weeksMatrix.push(currentWeek);
      currentWeek = [];
    }
  });

  // Heatmap helper for colors based on study load
  const getHeatmapColor = (minutes: number) => {
    if (minutes === 0) return 'bg-neutral-50 dark:bg-neutral-800 border-neutral-100 dark:border-neutral-750';
    if (minutes <= 30) return 'bg-violet-100 dark:bg-violet-950/30 text-violet-800 border-violet-150 dark:border-violet-900/40';
    if (minutes <= 60) return 'bg-violet-200 dark:bg-violet-900/50 text-violet-900 border-violet-250 dark:border-violet-800';
    if (minutes <= 125) return 'bg-violet-400 dark:bg-violet-700/80 text-white border-violet-450';
    return 'bg-violet-600 dark:bg-violet-500 text-white border-violet-750';
  };

  return (
    <div className="space-y-6" id="analytics-panel-stage">
      {/* Selector Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4" id="analytics-header">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Performance Intelligence</h2>
          <p className="text-xs text-neutral-500">Visualize study session habits, subject loading and calendar progress</p>
        </div>

        {/* Range selectors */}
        <div className="inline-flex p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 self-start sm:self-auto text-neutral-400">
          {(['7days', '30days', 'total'] as const).map((r) => {
            const labelsMap = { '7days': 'Last 7 Days', '30days': 'Last Month', total: 'All Time' };
            return (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  timeRange === r
                    ? 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 shadow-2xs font-bold'
                    : 'hover:text-neutral-600'
                }`}
              >
                {labelsMap[r]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Aggregate stats and subject bar chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="analytics-dashboard-grid">
        {/* Core Quick stats cards */}
        <div className="space-y-4 lg:col-span-1">
          {/* Total study hours */}
          <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">Total Focused Investment</span>
            <div className="flex items-baseline gap-1.5 pt-1">
              <h2 className="text-3xl font-extrabold font-sans text-neutral-800 dark:text-neutral-100 leading-none">{totalHours}</h2>
              <span className="text-sm text-neutral-500">Hours</span>
            </div>
            <p className="text-[10px] text-neutral-400 leading-relaxed pt-2 border-t border-neutral-100 dark:border-neutral-800 mt-2">
              Aggregated across {filtered.length} direct interval blocks recorded.
            </p>
          </div>

          {/* Average session length */}
          <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">Mean Study Segment</span>
            <div className="flex items-baseline gap-1.5 pt-1">
              <h2 className="text-3xl font-extrabold font-sans text-neutral-800 dark:text-neutral-100 leading-none">
                {filtered.length > 0 ? Math.round(totalMinutes / filtered.length) : 0}
              </h2>
              <span className="text-sm text-neutral-500">Minutes</span>
            </div>
            <p className="text-[10px] text-neutral-400 leading-relaxed pt-2 border-t border-neutral-100 dark:border-neutral-800 mt-2">
              Optimal Pomodoro configuration ranges from 25 to 60 Mins.
            </p>
          </div>
        </div>

        {/* Subject wise Distribution (Visual Bar Chart) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-xs space-y-4 flex flex-col justify-between" id="subject-distribution-chart">
          <div>
            <h3 className="text-sm font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-wider">Subject Allocations</h3>
            <p className="text-xs text-neutral-400">Relative hours dedicated during selected time range</p>
          </div>

          <div className="space-y-3.5 pt-3">
            {subjectHours.length === 0 ? (
              <p className="text-xs text-neutral-400 text-center py-6">No subject time recorded yet</p>
            ) : (
              subjectHours.map((sub, index) => {
                const percentOfMax = Math.max(8, Math.round((sub.hours / maxHours) * 100));
                
                return (
                  <div key={sub.id} className="space-y-1" id={`analytic-sub-${sub.id}`}>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className={`p-1 rounded-md text-[10px] border flex items-center justify-center ${sub.color}`}>
                          <LucideIcon name={sub.icon} size={11} />
                        </div>
                        <span className="font-semibold text-neutral-700 dark:text-neutral-300">{sub.name}</span>
                      </div>
                      <span className="font-mono font-bold text-neutral-800 dark:text-neutral-100">{sub.hours}h</span>
                    </div>

                    <div className="h-6 w-full rounded-lg bg-neutral-50 dark:bg-neutral-800/60 overflow-hidden flex items-center p-1 border border-neutral-100 dark:border-neutral-850">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentOfMax}%` }}
                        transition={{ duration: 0.6, delay: index * 0.05 }}
                        className={`h-full rounded-md ${sub.color.split(' ')[0] || 'bg-neutral-400'} flex items-center px-2`}
                      >
                        {percentOfMax > 15 && (
                          <span className="text-[9px] font-bold text-neutral-700 dark:text-neutral-300 pointer-events-none truncate uppercase tracking-tight">
                            {sub.hours > 0 ? `${sub.minutes}m` : ''}
                          </span>
                        )}
                      </motion.div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Calendar Contribution Heatmap Grid */}
      <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-xs space-y-4" id="contributions-heatmap-card">
        <div>
          <h3 className="text-sm font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-widest">Productivity Heatmap</h3>
          <p className="text-xs text-neutral-400">Distribution of studying hours over the last 6 weeks (42 days)</p>
        </div>

        {/* Heatmap Grid Stage */}
        <div className="overflow-x-auto pb-2" id="heatmap-grid-scrollable">
          <div className="min-w-[420px] flex gap-3 items-start p-1 justify-center">
            
            {/* Days Indicators */}
            <div className="grid grid-rows-7 gap-1 font-mono text-[9px] text-neutral-400 font-bold uppercase pt-5 pr-1 text-right select-none leading-none">
              <span>Mon</span>
              <span className="opacity-0">Tue</span>
              <span>Wed</span>
              <span className="opacity-0">Thu</span>
              <span>Fri</span>
              <span className="opacity-0">Sat</span>
              <span>Sun</span>
            </div>

            {/* Weeks Columns */}
            <div className="flex gap-1.5 flex-1 max-w-4xl justify-between">
              {weeksMatrix.map((week, weekIdx) => {
                // Find first day of week's month to label nicely
                const firstDayMonth = week[0]?.monthName;
                return (
                  <div key={weekIdx} className="space-y-1 flex-1 text-center">
                    {/* Month header label block */}
                    <span className="text-[9px] font-bold text-neutral-400 block h-4 select-none">
                      {weekIdx === 0 || weeksMatrix[weekIdx - 1]?.[0]?.monthName !== firstDayMonth ? firstDayMonth : ''}
                    </span>

                    {/* Columns grid cells */}
                    <div className="grid grid-rows-7 gap-1.5 justify-center">
                      {week.map((day) => (
                        <div
                          key={day.date}
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-105 hover:shadow-2xs group relative ${getHeatmapColor(day.minutes)}`}
                          title={`${day.date}: ${day.minutes}m spent studying`}
                        >
                          <span className="text-[10px] font-sans font-bold leading-none">{day.dayOfMonth}</span>
                          
                          {/* Tooltip */}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10 p-1.5 rounded bg-neutral-900 border border-neutral-850 text-white text-[9px] font-semibold leading-none pointer-events-none shadow text-center whitespace-nowrap">
                            <p className="font-bold">{day.monthName} {day.dayOfMonth}</p>
                            <p className="font-mono font-medium opacity-80">{day.minutes} minutes study</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Grid legend help */}
        <div className="flex items-center justify-end gap-2 text-[10px] text-neutral-400 border-t border-neutral-100 dark:border-neutral-800 pt-3" id="heatmap-legend">
          <span>Less Active</span>
          <div className="w-3 h-3 rounded bg-neutral-50 dark:bg-neutral-800 border" />
          <div className="w-3 h-3 rounded bg-violet-100 dark:bg-violet-950/30 border" />
          <div className="w-3 h-3 rounded bg-violet-200 dark:bg-violet-900/50 border" />
          <div className="w-3 h-3 rounded bg-violet-400 border" />
          <div className="w-3 h-3 rounded bg-violet-600 border" />
          <span>Highly Active / Pro</span>
        </div>
      </div>
    </div>
  );
};
