import { useCallback, useEffect, useMemo, useState } from 'react';
import { format, getDay, getDaysInMonth } from 'date-fns';
import { supabase } from '../lib/supabase';
import { loadDemoState, saveDemoState } from '../lib/demoData';
import { useAuth } from '../context/AuthContext';
import { useAppNav } from '../context/AppNavContext';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { buildSmoothPath } from '../utils/svgChart';
import DailyTracker from '../components/DailyTracker';
import HabitModal from '../components/HabitModal';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BarChartIcon,
  FlameIcon,
  MenuIcon,
  PencilIcon,
  PlusIcon,
  TargetIcon,
  TrashIcon,
  TrendingUpIcon,
} from '../components/Icons';
import '../styles/dashboard.css';

const NEON_FALLBACKS = ['#00f0ff', '#3b82f6', '#b026ff', '#39ff14', '#f59e0b', '#ec4899'];
const WEEK_ACCENTS = ['#00f0ff', '#818cf8', '#c084fc', '#34d399', '#fbbf24', '#fb7185'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function resolveHabitColor(habit, index) {
  if (!habit.color || habit.color === '#1D4ED8' || habit.color === '#06b6d4') {
    return NEON_FALLBACKS[index % NEON_FALLBACKS.length];
  }
  return habit.color;
}

function progressColor(pct) {
  if (pct >= 80) return '#39ff14';
  if (pct >= 60) return '#00f0ff';
  if (pct >= 40) return '#fbbf24';
  return '#fb7185';
}

function HeroDonut({ pct }) {
  const size = 58;
  const thickness = 6;
  const r = (size - thickness) / 2;
  const c = Math.PI * 2 * r;
  const animatedPct = useAnimatedNumber(pct, 550);

  return (
    <div className="kpi-donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="kpiHeroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00f0ff" />
            <stop offset="50%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#b026ff" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={thickness}
        />
        <circle
          className="kpi-donut-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#kpiHeroGrad)"
          strokeWidth={thickness}
          strokeDasharray={c}
          strokeDashoffset={c - (c * Math.min(pct, 100)) / 100}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ filter: 'drop-shadow(0 0 6px rgba(0, 240, 255, 0.45))' }}
        />
      </svg>
      <div className="kpi-donut-center">{animatedPct}%</div>
    </div>
  );
}

function HabitCheckSquare({ status, accent, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`habit-box ${status === 'checked' ? 'checked' : ''} ${
        status === 'missed' ? 'missed' : ''
      }`}
      style={{
        '--box-accent': accent,
        '--box-bg': `${accent}26`,
        '--box-glow': `${accent}55`,
      }}
      role="checkbox"
      aria-checked={status === 'checked'}
      title={
        status === 'empty'
          ? 'Click to mark done'
          : status === 'checked'
          ? 'Click to mark missed (✕)'
          : 'Click to clear'
      }
    >
      {status === 'checked' && (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <path
            className="habit-box-tick"
            d="M2.5 7.5L5.5 10.5L11.5 3.5"
            stroke={accent}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {status === 'missed' && (
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
          <path
            className="habit-box-cross"
            d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
            stroke="#fb7185"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
}

export default function DashboardPage() {
  const { user, isDemo } = useAuth();
  const { viewMode, setViewMode, month, year, selectedDate, setSelectedDate } = useAppNav();

  const persistDemo = useCallback((nextHabits) => {
    const cleanHabits = nextHabits.map(({ habit_logs, ...rest }) => rest);
    const allLogs = nextHabits.flatMap((h) => h.habit_logs || []);
    saveDemoState({ habits: cleanHabits, logs: allLogs });
  }, []);

  const [habits, setHabits] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Chart interactive hover states
  const [hoveredSplineIdx, setHoveredSplineIdx] = useState(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = () => setOpenMenuId(null);
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    window.addEventListener('click', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('click', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuId]);

  // Modal state
  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'add',
    title: '',
    initialValue: '',
    initialColor: '#00f0ff',
    trackerType: 'monthly',
    targetDate: null,
    habit: null,
  });

  const numDays = useMemo(() => getDaysInMonth(new Date(year, month)), [month, year]);
  const firstDayOfWeek = useMemo(() => getDay(new Date(year, month, 1)), [month, year]);
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const currentWeekDays = useMemo(() => {
    const base = new Date(selectedDate);
    const sunday = new Date(base);
    sunday.setDate(base.getDate() - base.getDay());

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      return {
        dateStr: format(d, 'yyyy-MM-dd'),
        dayLetter: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()],
        dayNum: d.getDate(),
        shortLabel: format(d, 'EEE d'),
        isSunday: d.getDay() === 0,
      };
    });
  }, [selectedDate]);

  const fetchDashboardData = useCallback(async () => {
    if (!user) return;

    if (isDemo) {
      const { habits: demoHabits, logs: demoLogs } = loadDemoState();
      setHabits(
        demoHabits.map((h) => ({
          ...h,
          habit_logs: demoLogs.filter((l) => l.habit_id === h.id),
        }))
      );
      setLoadingData(false);
      return;
    }

    const monthStart = format(new Date(year, month, 1), 'yyyy-MM-dd');
    const monthEnd = format(new Date(year, month, numDays), 'yyyy-MM-dd');
    const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
    const weekStartStr = currentWeekDays[0]?.dateStr || selectedDateStr;
    const weekEndStr = currentWeekDays[6]?.dateStr || selectedDateStr;

    const rollingStartDate = new Date();
    rollingStartDate.setDate(rollingStartDate.getDate() - 35);
    const rollingStart = format(rollingStartDate, 'yyyy-MM-dd');
    const rollingEnd = format(new Date(), 'yyyy-MM-dd');

    const bounds = [
      monthStart,
      monthEnd,
      rollingStart,
      rollingEnd,
      weekStartStr,
      weekEndStr,
      selectedDateStr,
    ].sort();
    const minDate = bounds[0];
    const maxDate = bounds[bounds.length - 1];

    const [{ data: habitsData, error: habitsErr }, { data: logsData, error: logsErr }] =
      await Promise.all([
        supabase
          .from('habits')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('habit_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('date', minDate)
          .lte('date', maxDate),
      ]);

    if (!habitsErr && habitsData) {
      const logs = !logsErr && logsData ? logsData : [];
      setHabits(
        habitsData.map((h) => ({
          ...h,
          habit_logs: logs.filter((l) => l.habit_id === h.id),
        }))
      );
    }
    setLoadingData(false);
  }, [user, isDemo, year, month, numDays, selectedDate, currentWeekDays]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const weeks = useMemo(() => {
    const w = [];
    for (let d = 1; d <= numDays; d++) {
      const wi = Math.floor((d - 1) / 7);
      if (!w[wi]) w[wi] = [];
      w[wi].push(d);
    }
    return w;
  }, [numDays]);

  const dayLetters = useMemo(() => {
    const letters = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return Array.from({ length: numDays }, (_, i) => {
      const dow = (firstDayOfWeek + i) % 7;
      return { letter: letters[dow], isSunday: dow === 0 };
    });
  }, [numDays, firstDayOfWeek]);

  // CRUD handlers (3-state for Monthly/Weekly: empty -> checked -> missed -> empty; 2-state for Daily)
  const toggleHabit = async (habitId, dateStr, threeState = true) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit || !user) return;

    const existingLog = habit.habit_logs.find((l) => l.date === dateStr);

    let action; // 'insert_true' | 'update_true' | 'update_false' | 'delete'
    if (threeState) {
      if (!existingLog) {
        action = 'insert_true';
      } else if (existingLog.completed) {
        action = 'update_false';
      } else {
        action = 'delete';
      }
    } else {
      if (!existingLog) {
        action = 'insert_true';
      } else {
        action = existingLog.completed ? 'update_false' : 'update_true';
      }
    }

    const nextHabits = habits.map((h) => {
      if (h.id !== habitId) return h;
      const otherLogs = h.habit_logs.filter((l) => l.date !== dateStr);
      if (action === 'delete') {
        return { ...h, habit_logs: otherLogs };
      }
      const nextCompleted = action === 'insert_true' || action === 'update_true';
      return {
        ...h,
        habit_logs: [
          ...otherLogs,
          {
            id: existingLog?.id || `demo-log-${Date.now()}`,
            habit_id: habitId,
            user_id: user.id,
            date: dateStr,
            completed: nextCompleted,
          },
        ],
      };
    });

    setHabits(nextHabits);

    if (isDemo) {
      persistDemo(nextHabits);
      return;
    }

    if (action === 'delete') {
      await supabase
        .from('habit_logs')
        .delete()
        .eq('habit_id', habitId)
        .eq('date', dateStr);
    } else if (action === 'insert_true') {
      await supabase
        .from('habit_logs')
        .insert({ habit_id: habitId, user_id: user.id, date: dateStr, completed: true });
    } else {
      await supabase
        .from('habit_logs')
        .update({ completed: action === 'update_true' })
        .eq('habit_id', habitId)
        .eq('date', dateStr);
    }
  };

  const openAddModal = (trackerType = 'monthly', targetDate = null) => {
    const labelMap = {
      monthly: 'New Monthly Habit',
      weekly: 'New Weekly Habit',
      daily: 'New Daily Task',
    };
    setModalState({
      isOpen: true,
      mode: 'add',
      title: labelMap[trackerType] || 'New Habit',
      initialValue: '',
      initialColor: '#00f0ff',
      trackerType,
      targetDate,
      habit: null,
    });
  };

  const openEditModal = (habit) => {
    setModalState({
      isOpen: true,
      mode: 'edit',
      title: 'Edit Habit',
      initialValue: habit.name,
      initialColor: habit.color || '#00f0ff',
      trackerType: habit.tracker_type,
      targetDate: null,
      habit,
    });
  };

  const openDeleteModal = (habit) => {
    setModalState({
      isOpen: true,
      mode: 'delete',
      title: 'Delete Habit',
      initialValue: '',
      initialColor: '#00f0ff',
      trackerType: habit.tracker_type,
      targetDate: null,
      habit,
    });
  };

  const closeModal = () => setModalState((prev) => ({ ...prev, isOpen: false }));

  const handleModalConfirm = async (inputName, inputColor) => {
    if (!user) return;

    if (isDemo) {
      let nextHabits = habits;
      if (modalState.mode === 'add') {
        const newHabit = {
          id: `demo-h-${Date.now()}`,
          user_id: user.id,
          name: inputName,
          description: modalState.targetDate || null,
          color: inputColor || '#00f0ff',
          target: 1,
          tracker_type: modalState.trackerType,
          created_at: new Date().toISOString(),
          habit_logs: [],
        };
        nextHabits = [...habits, newHabit];
      } else if (modalState.mode === 'edit' && modalState.habit) {
        nextHabits = habits.map((h) =>
          h.id === modalState.habit.id
            ? { ...h, name: inputName, color: inputColor || h.color }
            : h
        );
      } else if (modalState.mode === 'delete' && modalState.habit) {
        nextHabits = habits.filter((h) => h.id !== modalState.habit.id);
      }

      setHabits(nextHabits);
      persistDemo(nextHabits);
      closeModal();
      return;
    }

    if (modalState.mode === 'add') {
      const payload = {
        name: inputName,
        user_id: user.id,
        color: inputColor || '#00f0ff',
        tracker_type: modalState.trackerType,
      };
      if (modalState.targetDate) {
        payload.description = modalState.targetDate;
      }

      const { data, error } = await supabase.from('habits').insert(payload).select().single();
      if (!error && data) {
        setHabits((prev) => [...prev, { ...data, habit_logs: [] }]);
      }
    } else if (modalState.mode === 'edit' && modalState.habit) {
      const { error } = await supabase
        .from('habits')
        .update({ name: inputName, color: inputColor || modalState.habit.color })
        .eq('id', modalState.habit.id);

      if (!error) {
        setHabits((prev) =>
          prev.map((h) =>
            h.id === modalState.habit.id
              ? { ...h, name: inputName, color: inputColor || h.color }
              : h
          )
        );
      }
    } else if (modalState.mode === 'delete' && modalState.habit) {
      const { error } = await supabase.from('habits').delete().eq('id', modalState.habit.id);
      if (!error) {
        setHabits((prev) => prev.filter((h) => h.id !== modalState.habit.id));
      }
    }

    closeModal();
  };

  const reorderDailyHabit = async (habitId, direction, targetDateStr) => {
    const currentList = habits
      .filter((h) => {
        if (h.tracker_type !== 'daily') return false;
        const d = h.description || format(new Date(h.created_at), 'yyyy-MM-dd');
        return d === targetDateStr;
      })
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const idx = currentList.findIndex((h) => h.id === habitId);
    if (idx === -1) return;
    const swapWith = direction === 'up' ? currentList[idx - 1] : currentList[idx + 1];
    if (!swapWith) return;

    const t1 = currentList[idx].created_at;
    const t2 = swapWith.created_at;

    const nextHabits = habits.map((h) => {
      if (h.id === currentList[idx].id) return { ...h, created_at: t2 };
      if (h.id === swapWith.id) return { ...h, created_at: t1 };
      return h;
    });
    setHabits(nextHabits);

    if (isDemo) {
      persistDemo(nextHabits);
      return;
    }

    await Promise.all([
      supabase.from('habits').update({ created_at: t2 }).eq('id', currentList[idx].id),
      supabase.from('habits').update({ created_at: t1 }).eq('id', swapWith.id),
    ]);
  };

  const reorderTrackerHabit = async (habitId, direction) => {
    const currentList = habits
      .filter((h) => {
        if (viewMode === 'monthly') return !h.tracker_type || h.tracker_type === 'monthly';
        if (viewMode === 'weekly') return h.tracker_type === 'weekly';
        return h.tracker_type === 'daily';
      })
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const idx = currentList.findIndex((h) => h.id === habitId);
    if (idx === -1) return;
    const swapWith = direction === 'up' ? currentList[idx - 1] : currentList[idx + 1];
    if (!swapWith) return;

    const t1 = currentList[idx].created_at;
    const t2 = swapWith.created_at;

    const nextHabits = habits.map((h) => {
      if (h.id === currentList[idx].id) return { ...h, created_at: t2 };
      if (h.id === swapWith.id) return { ...h, created_at: t1 };
      return h;
    });
    setHabits(nextHabits);

    if (isDemo) {
      persistDemo(nextHabits);
      return;
    }

    await Promise.all([
      supabase.from('habits').update({ created_at: t2 }).eq('id', currentList[idx].id),
      supabase.from('habits').update({ created_at: t1 }).eq('id', swapWith.id),
    ]);
  };

  const completeAllDailyHabits = async (targetDateStr) => {
    if (!user) return;
    const pendingTasks = habits.filter((h) => {
      if (h.tracker_type !== 'daily') return false;
      const d = h.description || format(new Date(h.created_at), 'yyyy-MM-dd');
      if (d !== targetDateStr) return false;
      return !h.habit_logs.some((l) => l.date === targetDateStr && l.completed);
    });
    if (pendingTasks.length === 0) return;

    const pendingIds = new Set(pendingTasks.map((t) => t.id));
    const nextHabits = habits.map((h) => {
      if (!pendingIds.has(h.id)) return h;
      const otherLogs = h.habit_logs.filter((l) => l.date !== targetDateStr);
      const existing = h.habit_logs.find((l) => l.date === targetDateStr);
      return {
        ...h,
        habit_logs: [
          ...otherLogs,
          {
            id: existing?.id || `demo-log-${Date.now()}-${h.id}`,
            habit_id: h.id,
            user_id: user.id,
            date: targetDateStr,
            completed: true,
          },
        ],
      };
    });
    setHabits(nextHabits);

    if (isDemo) {
      persistDemo(nextHabits);
      return;
    }

    await Promise.all(
      pendingTasks.map((task) => {
        const existing = task.habit_logs.find((l) => l.date === targetDateStr);
        if (existing) {
          return supabase
            .from('habit_logs')
            .update({ completed: true })
            .eq('habit_id', task.id)
            .eq('date', targetDateStr);
        }
        return supabase
          .from('habit_logs')
          .insert({ habit_id: task.id, user_id: user.id, date: targetDateStr, completed: true });
      })
    );
  };

  // Filtered habits by view mode
  const monthlyHabits = useMemo(
    () => habits.filter((h) => !h.tracker_type || h.tracker_type === 'monthly'),
    [habits]
  );
  const weeklyHabits = useMemo(
    () => habits.filter((h) => h.tracker_type === 'weekly'),
    [habits]
  );
  const dailyHabits = useMemo(
    () => habits.filter((h) => h.tracker_type === 'daily'),
    [habits]
  );

  const currentModeHabits = useMemo(() => {
    const list =
      viewMode === 'monthly'
        ? monthlyHabits
        : viewMode === 'weekly'
        ? weeklyHabits
        : dailyHabits;
    return [...list].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [viewMode, monthlyHabits, weeklyHabits, dailyHabits]);

  const activeDaysMeta = useMemo(() => {
    if (viewMode === 'weekly') {
      return currentWeekDays.map((d) => ({
        dateStr: d.dateStr,
        shortLabel: d.shortLabel,
        tickLabel: d.dayLetter,
        isToday: d.dateStr === todayStr,
      }));
    }
    return Array.from({ length: numDays }, (_, i) => {
      const dateStr = format(new Date(year, month, i + 1), 'yyyy-MM-dd');
      return {
        dateStr,
        shortLabel: `${MONTHS[month].slice(0, 3)} ${i + 1}`,
        tickLabel: `${i + 1}`,
        isToday: dateStr === todayStr,
      };
    });
  }, [viewMode, currentWeekDays, numDays, year, month, todayStr]);

  const activeDayCount = activeDaysMeta.length;

  const habitStats = useMemo(() => {
    return currentModeHabits.map((h, idx) => {
      const completedDateSet = new Set(
        h.habit_logs.filter((l) => l.completed).map((l) => l.date)
      );
      const completed = activeDaysMeta.filter((d) => completedDateSet.has(d.dateStr)).length;
      const pct = activeDayCount > 0 ? Math.round((completed / activeDayCount) * 100) : 0;

      let streak = 0;
      const eligibleDays = activeDaysMeta.filter((d) => d.dateStr <= todayStr);
      for (let i = eligibleDays.length - 1; i >= 0; i--) {
        const dStr = eligibleDays[i].dateStr;
        if (completedDateSet.has(dStr)) {
          streak++;
        } else if (dStr === todayStr && i === eligibleDays.length - 1) {
          continue;
        } else {
          break;
        }
      }

      return {
        ...h,
        accent: resolveHabitColor(h, idx),
        completed,
        pct,
        streak,
      };
    });
  }, [currentModeHabits, activeDaysMeta, activeDayCount, todayStr]);

  const totalCompleted = habitStats.reduce((sum, h) => sum + h.completed, 0);
  const totalPossible = currentModeHabits.length * activeDayCount;
  const overallPct = totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

  const dailyMetrics = useMemo(() => {
    return activeDaysMeta.map((meta) => {
      const done = currentModeHabits.filter((h) =>
        h.habit_logs.some((l) => l.date === meta.dateStr && l.completed)
      ).length;
      const pct =
        currentModeHabits.length > 0 ? Math.round((done / currentModeHabits.length) * 100) : 0;
      return {
        ...meta,
        done,
        total: currentModeHabits.length,
        pct,
      };
    });
  }, [activeDaysMeta, currentModeHabits]);

  const splinePoints = useMemo(() => {
    return dailyMetrics.map((m, i) => ({
      x: activeDayCount > 1 ? (i / (activeDayCount - 1)) * 600 : 300,
      y: 94 - (m.pct / 100) * 82,
      ...m,
    }));
  }, [dailyMetrics, activeDayCount]);

  const smoothLinePath = useMemo(() => buildSmoothPath(splinePoints, 0.22), [splinePoints]);
  const smoothAreaPath = useMemo(() => {
    if (!smoothLinePath || splinePoints.length === 0) return '';
    const last = splinePoints[splinePoints.length - 1];
    const first = splinePoints[0];
    return `${smoothLinePath} L ${last.x.toFixed(2)},100 L ${first.x.toFixed(2)},100 Z`;
  }, [smoothLinePath, splinePoints]);

  if (loadingData) {
    return (
      <div className="app-loader-screen">
        <div className="app-loader-ring" />
        <span className="app-loader-text">Syncing telemetry...</span>
      </div>
    );
  }

  const periodBadgeLabel =
    viewMode === 'monthly'
      ? `${MONTHS[month]} ${year}`
      : `${currentWeekDays[0].shortLabel} – ${currentWeekDays[6].shortLabel}`;

  return (
    <>
      <div key={viewMode} className="view-stage">
        {viewMode === 'daily' ? (
          <DailyTracker
            habits={dailyHabits}
            userEmail={user?.email}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onToggle={(id, dateStr) => toggleHabit(id, dateStr, false)}
            onAdd={openAddModal}
            onCompleteAll={completeAllDailyHabits}
            onEdit={openEditModal}
            onDelete={openDeleteModal}
            onReorder={reorderDailyHabit}
          />
        ) : (
            <div
              key={`${viewMode}-${year}-${month}-${currentWeekDays[0]?.dateStr}`}
              className="period-stage"
            >
              {/* UPPER ANALYTICS ROW: Rate + Consistency Trend Curve + Daily Goal Velocity */}
              <div className="top-telemetry-row">
                {/* 1. Monthly / Weekly Rate Ring */}
                <div className="glass-card rate-kpi-card">
                  <div className="glass-card-top-line cyan" />
                  <div className="kpi-head">
                    <span className="kpi-label">
                      {viewMode === 'monthly' ? 'Monthly Rate' : 'Weekly Rate'}
                    </span>
                    <div className="kpi-icon-badge cyan">
                      <TargetIcon size={15} />
                    </div>
                  </div>
                  <div className="kpi-ring-body">
                    <HeroDonut pct={overallPct} />
                    <div>
                      <div className="kpi-big-num">
                        {totalCompleted}
                        <span style={{ fontSize: 15, color: '#64748b', fontWeight: 600 }}>
                          {' '}
                          / {totalPossible}
                        </span>
                      </div>
                      <p className="kpi-sub">Check-ins completed</p>
                    </div>
                  </div>
                </div>

                {/* 2. Consistency Trend Curve */}
                <div className="glass-card analytics-card">
                  <div className="glass-card-top-line cyan" />
                  <div className="analytics-head">
                    <div>
                      <h3 className="analytics-title">Consistency Trend Curve</h3>
                      <p className="analytics-sub">Hover any day to inspect completion rate</p>
                    </div>
                    <TrendingUpIcon size={16} style={{ color: '#00f0ff' }} />
                  </div>

                  <div
                    className="spline-chart-wrap"
                    onMouseLeave={() => setHoveredSplineIdx(null)}
                  >
                    {hoveredSplineIdx !== null && splinePoints[hoveredSplineIdx] && (
                      <div
                        className="chart-tooltip"
                        style={{
                          left: `${(splinePoints[hoveredSplineIdx].x / 600) * 100}%`,
                        }}
                      >
                        <div className="chart-tooltip-date">
                          {splinePoints[hoveredSplineIdx].shortLabel}
                        </div>
                        <div className="chart-tooltip-val">
                          {splinePoints[hoveredSplineIdx].pct}% ({splinePoints[hoveredSplineIdx].done}/
                          {splinePoints[hoveredSplineIdx].total})
                        </div>
                      </div>
                    )}

                    <svg
                      className="spline-svg"
                      viewBox="0 0 600 100"
                      preserveAspectRatio="none"
                    >
                      <defs>
                        <linearGradient id="splineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.34" />
                          <stop offset="65%" stopColor="#b026ff" stopOpacity="0.1" />
                          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="splineStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#00f0ff" />
                          <stop offset="50%" stopColor="#38bdf8" />
                          <stop offset="100%" stopColor="#39ff14" />
                        </linearGradient>
                      </defs>

                      <line x1="0" y1="12" x2="600" y2="12" stroke="rgba(148,163,184,0.1)" strokeDasharray="4 4" />
                      <line x1="0" y1="53" x2="600" y2="53" stroke="rgba(148,163,184,0.1)" strokeDasharray="4 4" />
                      <line x1="0" y1="94" x2="600" y2="94" stroke="rgba(148,163,184,0.14)" />

                      {smoothAreaPath && <path d={smoothAreaPath} fill="url(#splineAreaGrad)" />}
                      {smoothLinePath && (
                        <path
                          className="spline-line-anim"
                          d={smoothLinePath}
                          fill="none"
                          stroke="url(#splineStrokeGrad)"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          style={{ filter: 'drop-shadow(0 0 5px rgba(0,240,255,0.45))' }}
                        />
                      )}

                      {hoveredSplineIdx !== null && splinePoints[hoveredSplineIdx] && (
                        <line
                          x1={splinePoints[hoveredSplineIdx].x}
                          y1="8"
                          x2={splinePoints[hoveredSplineIdx].x}
                          y2="96"
                          stroke="rgba(0,240,255,0.35)"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                      )}

                      {splinePoints.map((pt, idx) => {
                        const isHovered = hoveredSplineIdx === idx;
                        return (
                          <g key={pt.dateStr}>
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isHovered ? 5 : pt.isToday ? 4 : 2.2}
                              fill={isHovered ? '#ffffff' : pt.isToday ? '#39ff14' : '#00f0ff'}
                              style={{
                                transition: 'r 0.15s ease',
                                filter:
                                  isHovered || pt.isToday
                                    ? 'drop-shadow(0 0 6px #00f0ff)'
                                    : 'none',
                              }}
                            />
                            <rect
                              x={pt.x - 300 / Math.max(1, activeDayCount)}
                              y="0"
                              width={600 / Math.max(1, activeDayCount)}
                              height="100"
                              fill="transparent"
                              style={{ cursor: 'crosshair' }}
                              onMouseEnter={() => setHoveredSplineIdx(idx)}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* 3. Daily Goal Velocity */}
                <div className="glass-card analytics-card">
                  <div className="glass-card-top-line purple" />
                  <div className="analytics-head">
                    <div>
                      <h3 className="analytics-title">Daily Goal Velocity</h3>
                      <p className="analytics-sub">
                        {hoveredBarIdx !== null && dailyMetrics[hoveredBarIdx]
                          ? `${dailyMetrics[hoveredBarIdx].shortLabel}: ${dailyMetrics[hoveredBarIdx].pct}% (${dailyMetrics[hoveredBarIdx].done}/${dailyMetrics[hoveredBarIdx].total})`
                          : 'Daily completion intensity'}
                      </p>
                    </div>
                    <BarChartIcon size={16} style={{ color: '#c084fc' }} />
                  </div>

                  <div
                    className="velocity-bars-area"
                    onMouseLeave={() => setHoveredBarIdx(null)}
                  >
                    {dailyMetrics.map((m, idx) => {
                      const showLabel =
                        viewMode === 'weekly' || idx === 0 || (idx + 1) % 5 === 0 || m.isToday;
                      return (
                        <div
                          key={m.dateStr}
                          className={`velocity-bar-col ${m.isToday ? 'is-today' : ''}`}
                          onMouseEnter={() => setHoveredBarIdx(idx)}
                        >
                          <div
                            className="velocity-bar-fill"
                            style={{
                              height: `${Math.max(5, m.pct)}%`,
                              background: m.isToday
                                ? 'linear-gradient(to top, #00f0ff, #39ff14)'
                                : m.pct >= 75
                                ? 'linear-gradient(to top, #3b82f6, #00f0ff)'
                                : m.pct >= 40
                                ? 'linear-gradient(to top, #7c3aed, #c084fc)'
                                : 'rgba(148, 163, 184, 0.2)',
                              boxShadow: m.isToday
                                ? '0 0 12px rgba(0, 240, 255, 0.45)'
                                : 'none',
                            }}
                          />
                          <span className="velocity-bar-lbl">
                            {showLabel ? m.tickLabel : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* CENTERPIECE: NON-SCROLLING HABIT MATRIX */}
              <div className="glass-card matrix-card">
                <div className="glass-card-top-line cyan" />
                <div className="matrix-toolbar">
                  <div className="matrix-title-group">
                    <h2 className="matrix-title">
                      {viewMode === 'monthly' ? 'Monthly Habit Matrix' : 'Weekly Focus Matrix'}
                    </h2>
                    <span className="matrix-period-badge">{periodBadgeLabel}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddModal(viewMode === 'weekly' ? 'weekly' : 'monthly')}
                    className="matrix-add-pill"
                  >
                    <PlusIcon size={13} />
                    <span>Add Habit</span>
                  </button>
                </div>

                {habitStats.length === 0 ? (
                  <div className="matrix-empty">
                    <div className="matrix-empty-icon">
                      <TargetIcon size={24} />
                    </div>
                    <h3 className="matrix-empty-title">
                      No {viewMode} habits tracked yet
                    </h3>
                    <p className="matrix-empty-sub">
                      Create your first {viewMode} habit to start tracking daily streaks and live telemetry curves.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddModal(viewMode === 'weekly' ? 'weekly' : 'monthly')}
                      className="kpi-cta-btn"
                      style={{ width: 'auto', padding: '10px 20px', marginTop: 6 }}
                    >
                      <PlusIcon size={14} />
                      <span>Create First Habit</span>
                    </button>
                  </div>
                ) : (
                  <div className="matrix-scroll-x">
                    <div className={`matrix-table ${viewMode === 'weekly' ? 'is-weekly' : ''}`}>
                      {/* Matrix Head */}
                      <div className="matrix-head">
                        <div className="matrix-col-habit-head">Habit</div>

                        <div className="matrix-days-head">
                          {viewMode === 'monthly' &&
                            weeks.map((wDays, wi) => (
                              <div
                                key={wi}
                                className={`matrix-week-block ${
                                  wi < weeks.length - 1 ? 'has-sep' : ''
                                }`}
                                style={{ flex: wDays.length }}
                              >
                                <div
                                  className="matrix-week-label"
                                  style={{ color: WEEK_ACCENTS[wi % WEEK_ACCENTS.length] }}
                                >
                                  {wDays.length >= 4 ? `WEEK ${wi + 1}` : `W${wi + 1}`}
                                </div>
                                <div className="matrix-week-days">
                                  {wDays.map((d) => {
                                    const dStr = format(new Date(year, month, d), 'yyyy-MM-dd');
                                    const isToday = dStr === todayStr;
                                    return (
                                      <div
                                        key={d}
                                        className={`matrix-day-head ${isToday ? 'is-today' : ''}`}
                                      >
                                        <span
                                          className={`matrix-day-dow ${
                                            dayLetters[d - 1].isSunday ? 'sunday' : ''
                                          }`}
                                        >
                                          {dayLetters[d - 1].letter.slice(0, 2)}
                                        </span>
                                        <span className="matrix-day-num">{d}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}

                          {viewMode === 'weekly' && (
                            <div className="matrix-week-block" style={{ flex: 7 }}>
                              <div className="matrix-week-label" style={{ color: '#00f0ff' }}>
                                {currentWeekDays.some((wDay) => wDay.dateStr === todayStr)
                                  ? 'THIS WEEK'
                                  : 'SELECTED WEEK'}
                              </div>
                              <div className="matrix-week-days">
                                {currentWeekDays.map((wDay) => {
                                  const isToday = wDay.dateStr === todayStr;
                                  return (
                                    <div
                                      key={wDay.dateStr}
                                      className={`matrix-day-head ${isToday ? 'is-today' : ''}`}
                                    >
                                      <span
                                        className={`matrix-day-dow ${
                                          wDay.isSunday ? 'sunday' : ''
                                        }`}
                                      >
                                        {wDay.dayLetter}
                                      </span>
                                      <span className="matrix-day-num">{wDay.dayNum}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        {viewMode === 'weekly' && (
                          <div className="matrix-col-progress-head">
                            <span>Progress</span>
                            <span>Streak</span>
                          </div>
                        )}
                      </div>

                      {/* Matrix Body */}
                      <div className="matrix-body">
                        {habitStats.map((h, idx) => {
                          const isMenuOpen = openMenuId === h.id;
                          const openUpward = idx > 1 && idx >= habitStats.length - 2;
                          return (
                            <div
                              key={h.id}
                              className={`matrix-row ${isMenuOpen ? 'menu-active' : ''}`}
                              style={{ animationDelay: `${Math.min(idx, 10) * 0.03}s` }}
                            >
                              <div
                                className="matrix-row-accent"
                                style={{
                                  backgroundColor: h.accent,
                                  boxShadow: `0 0 10px ${h.accent}`,
                                }}
                              />

                              <div className="matrix-habit-cell" title={h.name}>
                                <div className="matrix-habit-info">
                                  <span className="matrix-habit-idx">{idx + 1}</span>
                                  <span className="matrix-habit-name">{h.name}</span>
                                </div>

                                {/* Top-right 3-lines hover menu button */}
                                <button
                                  type="button"
                                  className={`task-menu-trigger ${isMenuOpen ? 'is-open' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenuId((prev) => (prev === h.id ? null : h.id));
                                  }}
                                  title="Task actions"
                                >
                                  <MenuIcon size={12} />
                                </button>

                                {isMenuOpen && (
                                  <div
                                    className={`task-menu-popover ${openUpward ? 'open-up' : ''}`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      className="task-menu-item"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        reorderTrackerHabit(h.id, 'up');
                                      }}
                                    >
                                      <ArrowUpIcon size={12} />
                                      <span>Move Up</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="task-menu-item"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        reorderTrackerHabit(h.id, 'down');
                                      }}
                                    >
                                      <ArrowDownIcon size={12} />
                                      <span>Move Down</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="task-menu-item edit"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openEditModal(h);
                                      }}
                                    >
                                      <PencilIcon size={12} />
                                      <span>Edit</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="task-menu-item delete"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openDeleteModal(h);
                                      }}
                                    >
                                      <TrashIcon size={12} />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="matrix-checks-row">
                                {viewMode === 'monthly' &&
                                  weeks.map((wDays, wi) => (
                                    <div
                                      key={wi}
                                      className={`matrix-week-checks ${
                                        wi < weeks.length - 1 ? 'has-sep' : ''
                                      }`}
                                      style={{ flex: wDays.length }}
                                    >
                                      {wDays.map((d) => {
                                        const dateStr = format(new Date(year, month, d), 'yyyy-MM-dd');
                                        const log = h.habit_logs.find((l) => l.date === dateStr);
                                        const status = !log
                                          ? 'empty'
                                          : log.completed
                                          ? 'checked'
                                          : 'missed';
                                        const isToday = dateStr === todayStr;
                                        return (
                                          <div
                                            key={d}
                                            className={`matrix-check-cell ${
                                              isToday ? 'is-today' : ''
                                            }`}
                                          >
                                            <HabitCheckSquare
                                              status={status}
                                              accent={h.accent}
                                              onClick={() => toggleHabit(h.id, dateStr, true)}
                                            />
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ))}

                                {viewMode === 'weekly' &&
                                  currentWeekDays.map((wDay) => {
                                    const log = h.habit_logs.find((l) => l.date === wDay.dateStr);
                                    const status = !log
                                      ? 'empty'
                                      : log.completed
                                      ? 'checked'
                                      : 'missed';
                                    const isToday = wDay.dateStr === todayStr;
                                    return (
                                      <div
                                        key={wDay.dateStr}
                                        className={`matrix-check-cell ${
                                          isToday ? 'is-today' : ''
                                        }`}
                                      >
                                        <HabitCheckSquare
                                          status={status}
                                          accent={h.accent}
                                          onClick={() => toggleHabit(h.id, wDay.dateStr, true)}
                                        />
                                      </div>
                                    );
                                  })}
                              </div>

                              {viewMode === 'weekly' && (
                                <div className="matrix-progress-cell">
                                  <div className="matrix-prog-track">
                                    <div
                                      className="matrix-prog-fill"
                                      style={{
                                        width: `${h.pct}%`,
                                        background: `linear-gradient(90deg, ${h.accent}, ${progressColor(h.pct)})`,
                                        boxShadow: h.pct > 0 ? `0 0 8px ${h.accent}66` : 'none',
                                      }}
                                    />
                                  </div>
                                  <span className="matrix-prog-pct">{h.pct}%</span>
                                  <span
                                    className={`matrix-streak-chip ${
                                      h.streak === 0 ? 'zero' : ''
                                    }`}
                                  >
                                    <FlameIcon size={10} />
                                    {h.streak}d
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      <HabitModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        title={modalState.title}
        initialValue={modalState.initialValue}
        initialColor={modalState.initialColor}
        confirmText={
          modalState.habit
            ? `Are you sure you want to delete "${modalState.habit.name}"? All logs will be lost.`
            : ''
        }
        onClose={closeModal}
        onConfirm={handleModalConfirm}
      />
    </>
  );
}
