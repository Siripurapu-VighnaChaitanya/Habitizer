import { format } from 'date-fns';

const DEMO_STORAGE_KEY = 'habitflow_demo_data_v2';

export const DEMO_USER = {
  id: 'demo-user-0001',
  email: 'chaitanya@habitizer.demo',
  created_at: '2026-01-15T08:30:00.000Z',
  isDemo: true,
};

function daysAgoStr(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return format(d, 'yyyy-MM-dd');
}

function daysAgoIso(daysAgo, offsetMinutes = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setMinutes(d.getMinutes() + offsetMinutes);
  return d.toISOString();
}

export function createInitialDemoState() {
  const habits = [
    // Monthly Habits
    {
      id: 'demo-m-1',
      user_id: DEMO_USER.id,
      name: 'Morning Hydration & Sunlight',
      description: null,
      color: '#00f0ff',
      target: 1,
      tracker_type: 'monthly',
      created_at: daysAgoIso(30, 1),
    },
    {
      id: 'demo-m-2',
      user_id: DEMO_USER.id,
      name: '90m Deep Coding & Build',
      description: null,
      color: '#b026ff',
      target: 1,
      tracker_type: 'monthly',
      created_at: daysAgoIso(30, 2),
    },
    {
      id: 'demo-m-3',
      user_id: DEMO_USER.id,
      name: 'Workout & Mobility',
      description: null,
      color: '#39ff14',
      target: 1,
      tracker_type: 'monthly',
      created_at: daysAgoIso(30, 3),
    },
    {
      id: 'demo-m-4',
      user_id: DEMO_USER.id,
      name: 'Read 20 Pages',
      description: null,
      color: '#f59e0b',
      target: 1,
      tracker_type: 'monthly',
      created_at: daysAgoIso(30, 4),
    },
    {
      id: 'demo-m-5',
      user_id: DEMO_USER.id,
      name: 'Zero Sugar After 8 PM',
      description: null,
      color: '#ec4899',
      target: 1,
      tracker_type: 'monthly',
      created_at: daysAgoIso(30, 5),
    },

    // Weekly Habits
    {
      id: 'demo-w-1',
      user_id: DEMO_USER.id,
      name: 'Weekly Sprint & Goal Review',
      description: null,
      color: '#00f0ff',
      target: 1,
      tracker_type: 'weekly',
      created_at: daysAgoIso(20, 1),
    },
    {
      id: 'demo-w-2',
      user_id: DEMO_USER.id,
      name: 'Long Endurance Run (5K)',
      description: null,
      color: '#39ff14',
      target: 1,
      tracker_type: 'weekly',
      created_at: daysAgoIso(20, 2),
    },
    {
      id: 'demo-w-3',
      user_id: DEMO_USER.id,
      name: 'Clean Desk & Digital Declutter',
      description: null,
      color: '#b026ff',
      target: 1,
      tracker_type: 'weekly',
      created_at: daysAgoIso(20, 3),
    },
    {
      id: 'demo-w-4',
      user_id: DEMO_USER.id,
      name: 'System Design Practice',
      description: null,
      color: '#3b82f6',
      target: 1,
      tracker_type: 'weekly',
      created_at: daysAgoIso(20, 4),
    },

    // Daily Tasks (Today)
    {
      id: 'demo-d-1',
      user_id: DEMO_USER.id,
      name: 'Review Habitizer Daily & Profile UI',
      description: daysAgoStr(0),
      color: '#00f0ff',
      target: 2,
      tracker_type: 'daily',
      created_at: daysAgoIso(0, 1),
    },
    {
      id: 'demo-d-2',
      user_id: DEMO_USER.id,
      name: 'Ship API Integration Spec',
      description: daysAgoStr(0),
      color: '#b026ff',
      target: 2,
      tracker_type: 'daily',
      created_at: daysAgoIso(0, 2),
    },
    {
      id: 'demo-d-3',
      user_id: DEMO_USER.id,
      name: 'Evening Walk 6,000 Steps',
      description: daysAgoStr(0),
      color: '#39ff14',
      target: 3,
      tracker_type: 'daily',
      created_at: daysAgoIso(0, 3),
    },
    {
      id: 'demo-d-4',
      user_id: DEMO_USER.id,
      name: 'Journal 3 Wins Before Sleep',
      description: daysAgoStr(0),
      color: '#f59e0b',
      target: 2,
      tracker_type: 'daily',
      created_at: daysAgoIso(0, 4),
    },

    // Daily Tasks (Yesterday & Past Days for 7-Day / 14-Day charts & Profile history)
    {
      id: 'demo-d-y1',
      user_id: DEMO_USER.id,
      name: 'Refactor Component CSS Variables',
      description: daysAgoStr(1),
      color: '#00f0ff',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(1, 1),
    },
    {
      id: 'demo-d-y2',
      user_id: DEMO_USER.id,
      name: '30m Mobility & Stretching',
      description: daysAgoStr(1),
      color: '#39ff14',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(1, 2),
    },
    {
      id: 'demo-d-y3',
      user_id: DEMO_USER.id,
      name: 'Read System Architecture Notes',
      description: daysAgoStr(1),
      color: '#b026ff',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(1, 3),
    },
    {
      id: 'demo-d-2d1',
      user_id: DEMO_USER.id,
      name: 'Plan Weekly Priorities',
      description: daysAgoStr(2),
      color: '#00f0ff',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(2, 1),
    },
    {
      id: 'demo-d-2d2',
      user_id: DEMO_USER.id,
      name: 'Gym Upper Body Session',
      description: daysAgoStr(2),
      color: '#ec4899',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(2, 2),
    },
    {
      id: 'demo-d-3d1',
      user_id: DEMO_USER.id,
      name: 'Clean Inbox to Zero',
      description: daysAgoStr(3),
      color: '#3b82f6',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(3, 1),
    },
    {
      id: 'demo-d-4d1',
      user_id: DEMO_USER.id,
      name: 'Database Index Check',
      description: daysAgoStr(4),
      color: '#00f0ff',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(4, 1),
    },
    {
      id: 'demo-d-5d1',
      user_id: DEMO_USER.id,
      name: 'Weekend Grocery & Meal Prep',
      description: daysAgoStr(5),
      color: '#39ff14',
      target: 1,
      tracker_type: 'daily',
      created_at: daysAgoIso(5, 1),
    },
  ];

  const logs = [];
  let logSeq = 1;
  const pushLog = (habitId, dateStr, completed = true) => {
    logs.push({
      id: `demo-log-${logSeq++}`,
      habit_id: habitId,
      user_id: DEMO_USER.id,
      date: dateStr,
      completed,
    });
  };

  // Seed realistic monthly & weekly check-ins over the past 28 days + current month
  const patterns = {
    'demo-m-1': [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 17, 18, 19, 20, 22, 23, 25],
    'demo-m-2': [0, 1, 2, 3, 4, 6, 7, 9, 10, 12, 13, 14, 16, 17, 19, 21, 24],
    'demo-m-3': [1, 2, 4, 5, 7, 8, 10, 12, 14, 15, 18, 20, 22],
    'demo-m-4': [0, 1, 2, 5, 6, 8, 11, 12, 15, 16, 19, 21, 23],
    'demo-m-5': [1, 3, 4, 7, 9, 11, 13, 16, 18, 21],
    'demo-w-1': [0, 1, 3, 4, 6],
    'demo-w-2': [0, 2, 4, 5],
    'demo-w-3': [1, 2, 5],
    'demo-w-4': [0, 2, 3, 6],
  };

  Object.entries(patterns).forEach(([habitId, offsets]) => {
    offsets.forEach((off) => pushLog(habitId, daysAgoStr(off), true));
  });

  // Daily logs
  pushLog('demo-d-1', daysAgoStr(0), true);
  pushLog('demo-d-2', daysAgoStr(0), true);
  pushLog('demo-d-y1', daysAgoStr(1), true);
  pushLog('demo-d-y2', daysAgoStr(1), true);
  pushLog('demo-d-y3', daysAgoStr(1), true);
  pushLog('demo-d-2d1', daysAgoStr(2), true);
  pushLog('demo-d-2d2', daysAgoStr(2), true);
  pushLog('demo-d-3d1', daysAgoStr(3), true);
  pushLog('demo-d-4d1', daysAgoStr(4), true);
  pushLog('demo-d-5d1', daysAgoStr(5), true);

  return { habits, logs };
}

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.habits) && Array.isArray(parsed?.logs)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors and seed fresh state
  }
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function saveDemoState(state) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function resetDemoState() {
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}
