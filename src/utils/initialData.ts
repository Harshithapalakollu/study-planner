import { Subject, Task, Note, StudySession } from '../types';

export const INITIAL_SUBJECTS: Subject[] = [
  { id: 'sub-1', name: 'Computer Science', color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60', icon: 'Code', targetHours: 8 },
  { id: 'sub-2', name: 'Mathematics', color: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60', icon: 'Calculator', targetHours: 6 },
  { id: 'sub-3', name: 'User Interface Design', color: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300 dark:border-pink-800/60', icon: 'Palette', targetHours: 5 },
  { id: 'sub-4', name: 'Organic Chemistry', color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60', icon: 'Beaker', targetHours: 4 }
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Design high-fidelity wireframes',
    subjectId: 'sub-3',
    type: 'task',
    dueDate: new Date(Date.now()).toISOString().split('T')[0], // Today
    dueTime: '17:00',
    durationMinutes: 60,
    completed: false,
    notes: 'Create responsive mobile and desktop variants for the dashboard, focusing on card containers and clean typography.',
    resources: [
      { id: 'res-1', type: 'link', name: 'Design Inspiration Board', url: 'https://dribbble.com' }
    ]
  },
  {
    id: 'task-2',
    title: 'Discrete Mathematics Midterm Exam',
    subjectId: 'sub-2',
    type: 'exam',
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 2 Days from now
    dueTime: '10:00',
    durationMinutes: 120,
    completed: false,
    notes: 'Covers graph theory, trees, combinatorics, and modular arithmetic. Focus on final review questions.',
    resources: []
  },
  {
    id: 'task-3',
    title: 'Submit Compiler Labs - Part 2',
    subjectId: 'sub-1',
    type: 'deadline',
    dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 4 Days from now
    dueTime: '23:59',
    durationMinutes: 90,
    completed: false,
    notes: 'Complete the parser and symbol table manager modules. Run standard integration sanity tests.',
    resources: [
      { id: 'res-2', type: 'link', name: 'Submission Portal', url: 'https://github.com' }
    ]
  },
  {
    id: 'task-4',
    title: 'Identify Organic Functional Groups',
    subjectId: 'sub-4',
    type: 'task',
    dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Yesterday
    dueTime: '14:00',
    durationMinutes: 45,
    completed: true,
    notes: 'Read chapter 4 and draw diagrams for Aldehydes, Ketones, and Carboxylic Acids.',
    resources: []
  },
  {
    id: 'task-5',
    title: 'Review Algorithms complexity',
    subjectId: 'sub-1',
    type: 'task',
    dueDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 3 days ago
    dueTime: '11:00',
    durationMinutes: 60,
    completed: true,
    notes: 'Practice master theorem solutions for recurring equations in lab handout.',
    resources: []
  }
];

export const INITIAL_NOTES: Note[] = [
  {
    id: 'note-1',
    title: 'Personal Study Strategies 🌟',
    subjectId: 'sub-1',
    content: `# Personal Study Strategies

Here is a quick overview of highly effective study methods integrated right into this planner:

## 1. The Pomodoro Technique ⏱️
- **Work:** 25 mins of focused study (No phone, no notifications).
- **Short Break:** 5 mins of hydration or walking.
- **Repeat:** After 4 cycles, take a long break (15-30 mins).
- *Tip:* Turn on the client-side synthesized **Rain** or **Ocean Waves** ambient noise generator inside the Focus Tab to block external distractions!

## 2. Active Recall
- Don't just re-read. Close the notes and try to summarize what you learned from memory.
- Use tasks to quiz yourself on topics.

## 3. Spaced Repetition 📅
- Review materials at expanding intervals (1 day, 3 days, 7 days, 14 days).
- Add upcoming exam cards with realistic duration estimates to trigger the scheduling assistant.`,
    updatedAt: new Date().toISOString()
  },
  {
    id: 'note-2',
    title: 'Graph Theory Reference Cheat Sheet',
    subjectId: 'sub-2',
    content: `# Graph Theory Definitions

Quick sheet to prep for upcoming Discrete Mathematics exam:

- **Graph:** $G = (V, E)$, consisting of vertices $V$ and edges $E$.
- **Path:** A sequence of edges which connects a sequence of vertices.
- **Tree:** A connected acyclic undirected graph.
- **Eulerian Path:** A trail in a finite graph that visits every edge exactly once.
- **Hamiltonian Path:** A path in an undirected or directed graph that visits each vertex exactly once.

### Core Algorithms:
- **DFS (Depth-First Search):** Uses a Stack. Good for path verification.
- **BFS (Breadth-First Search):** Uses a Queue. Guarantees shortest path on unweighted graphs!`,
    updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  }
];

// Let's generate study sessions for the last 14 days to provide a gorgeous heatmap instantly.
export const generateInitialSessions = (): StudySession[] => {
  const sessions: StudySession[] = [];
  const subjectIds = ['sub-1', 'sub-2', 'sub-3', 'sub-4'];
  
  // Create sessions for the last 20 days with varying durations to look realistic
  for (let i = 0; i < 20; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split('T')[0];
    
    // Skip some days to make it look like a real pattern
    if (i % 5 === 4) continue;
    
    // Add 1 to 2 sessions per of those days
    const numSessions = (i % 3 === 0) ? 2 : 1;
    for (let s = 0; s < numSessions; s++) {
      const subId = subjectIds[(i + s) % subjectIds.length];
      const duration = 25 + ((i * 13 + s * 17) % 95); // realistic durations between 25 and 120 mins
      sessions.push({
        id: `sess-${i}-${s}`,
        subjectId: subId,
        durationMinutes: duration,
        date: dateString
      });
    }
  }
  
  return sessions;
};
