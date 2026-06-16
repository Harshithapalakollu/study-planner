export type ThemeType = 'pastel' | 'dark' | 'nature';
export type FontType = 'sans' | 'poppins' | 'mono';

export interface Subject {
  id: string;
  name: string;
  color: string; // Tailwind color name like 'pink', 'lavender', 'mint', 'peach'
  icon: string;  // Lucide icon name
  targetHours: number; // Weekly goal
}

export interface Resource {
  id: string;
  type: 'link' | 'pdf' | 'image';
  name: string;
  url: string;
}

export interface Task {
  id: string;
  title: string;
  subjectId: string;
  type: 'task' | 'exam' | 'deadline';
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  durationMinutes: number; // For autoscheduling estimation
  completed: boolean;
  notes?: string;
  resources: Resource[];
}

export interface StudySession {
  id: string;
  subjectId: string;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
}

export interface Note {
  id: string;
  title: string;
  content: string;
  subjectId?: string;
  updatedAt: string;
}

export interface StudyGoal {
  dailyMinutes: number;
}

export interface PomodoroState {
  isActive: boolean;
  mode: 'work' | 'shortBreak' | 'longBreak';
  timeLeft: number; // in seconds
  elapsed: number; // in seconds
  soundPlaying: 'none' | 'rain' | 'waves' | 'forest' | 'white-noise';
}
