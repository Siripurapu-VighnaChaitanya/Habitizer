import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, getDaysInMonth } from 'date-fns';
import { supabase } from '../lib/supabase';
import { loadDemoState, resetDemoState } from '../lib/demoData';
import { useAuth } from '../context/AuthContext';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { buildSmoothPath } from '../utils/svgChart';
import {
  ArrowLeftIcon,
  BarChartIcon,
  CalendarIcon,
  FlameIcon,
  LogOutIcon,
  MailIcon,
  TargetIcon,
  TrendingUpIcon,
  TrophyIcon,
} from '../components/Icons';
import '../styles/profile.css';

const PROFILE_PREFS_KEY = 'habitflow_profile_prefs_v1';
const AVATAR_CHOICES = ['INITIAL', '⚡', '🚀', '🦁', '💎', '🔥'];

function loadProfilePrefs() {
  try {
    const raw = localStorage.getItem(PROFILE_PREFS_KEY);
    return raw
      ? JSON.parse(raw)
      : { avatar: 'INITIAL', motto: 'Building 1% better daily habits every single day.' };
  } catch {
    return { avatar: 'INITIAL', motto: 'Building 1% better daily habits every single day.' };
  }
}

function saveProfilePrefs(prefs) {
  try {
    localStorage.setItem(PROFILE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

function getRankInfo(completions) {
  const level = Math.floor(completions / 12) + 1;
  const xpInLevel = completions % 12;
  const xpPct = Math.round((xpInLevel / 12) * 100);
  const titles = [
    'Habit Initiate',
    'Momentum Spark',
    'Rhythm Builder',
    'Streak Architect',
    'Focus Vanguard',
    'Consistency Legend',
  ];
  const title = titles[Math.min(level - 1, titles.length - 1)];
  return { level, xpInLevel, xpNeeded: 12, xpPct, title };
}

function getBarColor(count, isToday) {
  if (isToday) return '#34d399';
  if (count === 0) return 'rgba(148, 163, 184, 0.16)';
  if (count <= 2) return '#38bdf8';
  if (count <= 4) return '#60a5fa';
  return '#2dd4bf';
}

function TripleHabitRings({ monthlyPct, weeklyPct, dailyPct }) {
  const size = 132;
  const cx = size / 2;
  const cy = size / 2;

  const rings = [
    { r: 56, pct: monthlyPct, color: '#00f0ff', track: 'rgba(0, 240, 255, 0.14)' },
    { r: 42, pct: weeklyPct, color: '#b026ff', track: 'rgba(176, 38, 255, 0.15)' },
    { r: 28, pct: dailyPct, color: '#39ff14', track: 'rgba(57, 255, 20, 0.14)' },
  ];

  const avg = Math.round((monthlyPct + weeklyPct + dailyPct) / 3);
  const animatedAvg = useAnimatedNumber(avg, 600);

  return (
    <div className="rings-svg-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {rings.map((ring) => {
          const c = 2 * Math.PI * ring.r;
          const offset = c - (c * Math.min(100, ring.pct)) / 100;
          return (
            <g key={ring.r}>
              <circle
                cx={cx}
                cy={cy}
                r={ring.r}
                fill="none"
                stroke={ring.track}
                strokeWidth={8}
              />
              <circle
                className="rings-arc"
                cx={cx}
                cy={cy}
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeWidth={8}
                strokeDasharray={c}
                strokeDashoffset={offset}
                strokeLinecap="round"
                transform={`rotate(-90 ${cx} ${cy})`}
                style={{ filter: `drop-shadow(0 0 5px ${ring.color}65)` }}
              />
            </g>
          );
        })}
      </svg>
      <div className="rings-center-num">
        <span style={{ fontSize: 16, fontWeight: 900, color: '#ffffff' }}>{animatedAvg}%</span>
        <span style={{ fontSize: 8, fontWeight: 700, color: '#64748b', letterSpacing: '0.1em' }}>
          OVERALL
        </span>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, isDemo, signOut } = useAuth();
  const navigate = useNavigate();

  const [allHabits, setAllHabits] = useState([]);
  const [allLogs, setAllLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredSplineIdx, setHoveredSplineIdx] = useState(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);
  const [prefs, setPrefs] = useState(() => loadProfilePrefs());

  useEffect(() => {
    let active = true;

    async function fetchData() {
      if (!user) return;

      let habits = [];
      let logs = [];

      if (isDemo) {
        const demoState = loadDemoState();
        habits = demoState.habits;
        logs = demoState.logs;
      } else {
        const [{ data: hData }, { data: lData }] = await Promise.all([
          supabase.from('habits').select('*').eq('user_id', user.id),
          supabase.from('habit_logs').select('*').eq('user_id', user.id),
        ]);
        habits = hData || [];
        logs = lData || [];
      }

      if (!active) return;

      setAllHabits(habits);
      setAllLogs(logs);
      setLoading(false);
    }

    fetchData();
    return () => {
      active = false;
    };
  }, [user, isDemo]);

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');

  const stats = useMemo(() => {
    const completedLogs = allLogs.filter((l) => l.completed);
    const monthlyHabits = allHabits.filter((h) => !h.tracker_type || h.tracker_type === 'monthly');
    const weeklyHabits = allHabits.filter((h) => h.tracker_type === 'weekly');
    const dailyHabits = allHabits.filter((h) => h.tracker_type === 'daily');

    const monthPrefix = format(today, 'yyyy-MM');
    const monthDays = getDaysInMonth(today);
    const monthlyIds = new Set(monthlyHabits.map((h) => h.id));
    const monthlyDone = completedLogs.filter(
      (l) => monthlyIds.has(l.habit_id) && l.date.startsWith(monthPrefix)
    ).length;
    const monthlyPct =
      monthlyHabits.length > 0
        ? Math.round((monthlyDone / (monthlyHabits.length * monthDays)) * 100)
        : 0;

    const sunday = new Date(today);
    sunday.setDate(today.getDate() - today.getDay());
    const weekDates = new Set(
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(sunday);
        d.setDate(sunday.getDate() + i);
        return format(d, 'yyyy-MM-dd');
      })
    );
    const weeklyIds = new Set(weeklyHabits.map((h) => h.id));
    const weeklyDone = completedLogs.filter(
      (l) => weeklyIds.has(l.habit_id) && weekDates.has(l.date)
    ).length;
    const weeklyPct =
      weeklyHabits.length > 0 ? Math.round((weeklyDone / (weeklyHabits.length * 7)) * 100) : 0;

    const todaysDailyTasks = dailyHabits.filter(
      (h) => (h.description || format(new Date(h.created_at), 'yyyy-MM-dd')) === todayStr
    );
    const dailyDone = todaysDailyTasks.filter((h) =>
      completedLogs.some((l) => l.habit_id === h.id && l.date === todayStr)
    ).length;
    const dailyPct =
      todaysDailyTasks.length > 0 ? Math.round((dailyDone / todaysDailyTasks.length) * 100) : 0;

    const activeDates = new Set(completedLogs.map((l) => l.date));
    let globalStreak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const dStr = format(cursor, 'yyyy-MM-dd');
      if (activeDates.has(dStr)) {
        globalStreak++;
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      } else {
        break;
      }
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      daily: dailyHabits.length,
      weekly: weeklyHabits.length,
      monthly: monthlyHabits.length,
      completions: completedLogs.length,
      monthlyPct,
      weeklyPct,
      dailyPct,
      globalStreak,
    };
  }, [allHabits, allLogs, todayStr]);

  const animatedCompletions = useAnimatedNumber(stats.completions, 600);
  const animatedStreak = useAnimatedNumber(stats.globalStreak, 500);
  const rank = useMemo(() => getRankInfo(stats.completions), [stats.completions]);

  // 14-Day Cross-Tracker Momentum Curve
  const momentumPoints = useMemo(() => {
    const countsByDate = new Map();
    allLogs.forEach((l) => {
      if (l.completed) {
        countsByDate.set(l.date, (countsByDate.get(l.date) || 0) + 1);
      }
    });

    const raw = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const dateStr = format(d, 'yyyy-MM-dd');
      return {
        dateStr,
        label: format(d, 'MMM d'),
        count: countsByDate.get(dateStr) || 0,
        isToday: i === 13,
      };
    });

    const maxCount = Math.max(4, ...raw.map((r) => r.count));
    return raw.map((r, i) => ({
      ...r,
      x: (i / 13) * 560,
      y: 92 - (r.count / maxCount) * 78,
    }));
  }, [allLogs]);

  const smoothLine = useMemo(() => buildSmoothPath(momentumPoints, 0.22), [momentumPoints]);
  const smoothArea = useMemo(() => {
    if (!smoothLine || momentumPoints.length === 0) return '';
    return `${smoothLine} L 560,100 L 0,100 Z`;
  }, [smoothLine, momentumPoints]);

  // Top Mastery Habits across Monthly & Weekly
  const topMastery = useMemo(() => {
    const completedLogs = allLogs.filter((l) => l.completed);
    return allHabits
      .filter((h) => h.tracker_type !== 'daily')
      .map((h) => {
        const count = completedLogs.filter((l) => l.habit_id === h.id).length;
        const pct = Math.min(100, Math.round((count / 28) * 100));
        return {
          ...h,
          count,
          pct,
          accent: h.color && h.color !== '#1D4ED8' ? h.color : '#00f0ff',
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [allHabits, allLogs]);

  // Sleek 28-Day Activity Bar Chart Data
  const activity28 = useMemo(() => {
    const countsByDate = new Map();
    allLogs.forEach((l) => {
      if (l.completed) {
        countsByDate.set(l.date, (countsByDate.get(l.date) || 0) + 1);
      }
    });

    const days = Array.from({ length: 28 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (27 - i));
      const dateStr = format(d, 'yyyy-MM-dd');
      const count = countsByDate.get(dateStr) || 0;
      return {
        dateStr,
        shortDate: format(d, 'MMM d'),
        tick: i === 0 || i === 6 || i === 13 || i === 20 || i === 27 ? format(d, 'MMM d') : '',
        count,
        isToday: i === 27,
      };
    });

    const maxCount = Math.max(1, ...days.map((d) => d.count));
    const activeDays = days.filter((d) => d.count > 0).length;
    const total28 = days.reduce((s, d) => s + d.count, 0);
    const peakDay = Math.max(0, ...days.map((d) => d.count));

    return {
      days: days.map((d) => ({
        ...d,
        heightPct: d.count === 0 ? 4 : Math.max(12, Math.round((d.count / maxCount) * 100)),
      })),
      activeDays,
      total28,
      peakDay,
    };
  }, [allLogs]);

  const updatePrefs = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveProfilePrefs(next);
  };

  const cycleAvatar = () => {
    const idx = AVATAR_CHOICES.indexOf(prefs.avatar);
    const next = AVATAR_CHOICES[(idx + 1) % AVATAR_CHOICES.length];
    updatePrefs({ avatar: next });
  };

  const handleResetDemo = () => {
    const fresh = resetDemoState();
    setAllHabits(fresh.habits);
    setAllLogs(fresh.logs);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  if (loading || !user) {
    return (
      <div className="app-loader-screen">
        <div className="app-loader-ring" />
      </div>
    );
  }

  const rawName = user.email ? user.email.split('@')[0].split('.')[0] : 'Habitizer User';
  const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const avatarDisplay = prefs.avatar === 'INITIAL' ? displayName[0] : prefs.avatar;

  return (
    <div className="profile-stage">
      {/* ═══ AURORA HERO IDENTITY CARD ═══ */}
      <div className="profile-hero-card">
        <div className="profile-rainbow-line" />
        <div className="profile-hero-top">
          <div className="profile-identity">
            <button
              type="button"
              onClick={cycleAvatar}
              className="profile-avatar-btn"
              title="Click to switch avatar icon"
            >
              <div className="profile-avatar-inner">{avatarDisplay}</div>
              <span className="profile-avatar-hint">↻</span>
              <span className="profile-level-pill">LVL {rank.level}</span>
            </button>

            <div>
              <div className="profile-name-row">
                <h1 className="profile-title">{displayName}</h1>
                <span className="profile-rank-badge">✨ {rank.title}</span>
              </div>

              <input
                type="text"
                className="profile-motto-input"
                value={prefs.motto}
                onChange={(e) => updatePrefs({ motto: e.target.value })}
                aria-label="Personal motto"
                placeholder="Write your personal habit motto..."
              />

              <div className="profile-meta-row">
                <span className="profile-meta-pill">
                  <MailIcon size={12} style={{ color: '#00f0ff' }} />
                  <span>{user.email}</span>
                </span>
                <span className="profile-meta-pill">
                  <FlameIcon size={12} style={{ color: '#ff8c5a' }} />
                  <span>{animatedStreak}d Active Streak</span>
                </span>
                <span className="profile-meta-pill">
                  <TrophyIcon size={12} style={{ color: '#facc15' }} />
                  <span>{animatedCompletions} Completions</span>
                </span>
                <span className="profile-meta-pill">
                  <CalendarIcon size={12} style={{ color: '#ec4899' }} />
                  <span>Since {format(new Date(user.created_at), 'MMM yyyy')}</span>
                </span>
              </div>

              <div className="profile-xp-wrap">
                <div className="profile-xp-label-row">
                  <span>Next Level Progress</span>
                  <span>
                    {rank.xpInLevel} / {rank.xpNeeded} XP
                  </span>
                </div>
                <div className="profile-xp-track">
                  <div className="profile-xp-fill" style={{ width: `${rank.xpPct}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="profile-hero-actions">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="profile-btn-back"
            >
              <ArrowLeftIcon size={13} />
              <span>Dashboard</span>
            </button>

            {isDemo && (
              <button type="button" onClick={handleResetDemo} className="profile-btn-reset">
                Reset Demo
              </button>
            )}

            <button type="button" onClick={handleSignOut} className="profile-btn-signout">
              <LogOutIcon size={13} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* ═══ TELEMETRY TRIO: TRIPLE RINGS + 14-DAY PULSE + HABIT MASTERY ═══ */}
      <div className="profile-telemetry-grid">
        {/* 1. Triple Concentric Habit Rings */}
        <div className="profile-section-card">
          <div className="glass-card-top-line cyan" />
          <div className="profile-card-head">
            <div>
              <h2 className="profile-card-title">Habit Rings</h2>
              <p className="profile-card-sub">Monthly, Weekly &amp; Daily balance</p>
            </div>
            <TargetIcon size={16} style={{ color: '#00f0ff' }} />
          </div>

          <div className="rings-body">
            <TripleHabitRings
              monthlyPct={stats.monthlyPct}
              weeklyPct={stats.weeklyPct}
              dailyPct={stats.dailyPct}
            />

            <div className="rings-legend">
              <div className="rings-legend-row">
                <div className="rings-legend-left">
                  <span
                    className="rings-dot"
                    style={{ background: '#00f0ff', boxShadow: '0 0 8px #00f0ff' }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#f1f5f9' }}>Monthly</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 800, color: '#00f0ff' }}>
                  {stats.monthlyPct}% ({stats.monthly})
                </span>
              </div>

              <div className="rings-legend-row">
                <div className="rings-legend-left">
                  <span
                    className="rings-dot"
                    style={{ background: '#b026ff', boxShadow: '0 0 8px #b026ff' }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#f1f5f9' }}>Weekly</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 800, color: '#c084fc' }}>
                  {stats.weeklyPct}% ({stats.weekly})
                </span>
              </div>

              <div className="rings-legend-row">
                <div className="rings-legend-left">
                  <span
                    className="rings-dot"
                    style={{ background: '#39ff14', boxShadow: '0 0 8px #39ff14' }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#f1f5f9' }}>Daily</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 800, color: '#39ff14' }}>
                  {stats.dailyPct}% ({stats.daily})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. 14-Day Cross-Tracker Momentum Curve */}
        <div className="profile-section-card">
          <div className="glass-card-top-line purple" />
          <div className="profile-card-head">
            <div>
              <h2 className="profile-card-title">14-Day Output Pulse</h2>
              <p className="profile-card-sub">
                {hoveredSplineIdx !== null && momentumPoints[hoveredSplineIdx]
                  ? `${momentumPoints[hoveredSplineIdx].label}: ${momentumPoints[hoveredSplineIdx].count} total check-ins`
                  : 'Combined check-ins across all trackers'}
              </p>
            </div>
            <TrendingUpIcon size={16} style={{ color: '#c084fc' }} />
          </div>

          <div
            className="p-momentum-wrap"
            onMouseLeave={() => setHoveredSplineIdx(null)}
          >
            <svg className="p-momentum-svg" viewBox="0 0 560 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="pMomArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b026ff" stopOpacity="0.36" />
                  <stop offset="65%" stopColor="#00f0ff" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="pMomStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#00f0ff" />
                  <stop offset="50%" stopColor="#b026ff" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>

              <line
                x1="0"
                y1="20"
                x2="560"
                y2="20"
                stroke="rgba(148,163,184,0.1)"
                strokeDasharray="4 4"
              />
              <line
                x1="0"
                y1="56"
                x2="560"
                y2="56"
                stroke="rgba(148,163,184,0.1)"
                strokeDasharray="4 4"
              />
              <line x1="0" y1="92" x2="560" y2="92" stroke="rgba(148,163,184,0.16)" />

              {smoothArea && <path d={smoothArea} fill="url(#pMomArea)" />}
              {smoothLine && (
                <path
                  className="spline-line-anim"
                  d={smoothLine}
                  fill="none"
                  stroke="url(#pMomStroke)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{ filter: 'drop-shadow(0 0 5px rgba(176, 38, 255, 0.45))' }}
                />
              )}

              {hoveredSplineIdx !== null && momentumPoints[hoveredSplineIdx] && (
                <line
                  x1={momentumPoints[hoveredSplineIdx].x}
                  y1="10"
                  x2={momentumPoints[hoveredSplineIdx].x}
                  y2="94"
                  stroke="rgba(0,240,255,0.4)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}

              {momentumPoints.map((pt, idx) => {
                const isHov = hoveredSplineIdx === idx;
                return (
                  <g key={pt.dateStr}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHov ? 5 : pt.isToday ? 4 : 2.3}
                      fill={isHov ? '#ffffff' : pt.isToday ? '#39ff14' : '#00f0ff'}
                      style={{ transition: 'r 0.15s ease' }}
                    />
                    <rect
                      x={pt.x - 20}
                      y="0"
                      width="40"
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

        {/* 3. Habit Mastery Spotlight */}
        <div className="profile-section-card">
          <div className="glass-card-top-line green" />
          <div className="profile-card-head">
            <div>
              <h2 className="profile-card-title">Habit Mastery</h2>
              <p className="profile-card-sub">Strongest recurring routines</p>
            </div>
            <TrophyIcon size={16} style={{ color: '#39ff14' }} />
          </div>

          {topMastery.length === 0 ? (
            <div style={{ fontSize: 12, color: '#64748b', padding: '16px 0', textAlign: 'center' }}>
              Add Monthly or Weekly habits to see mastery rankings.
            </div>
          ) : (
            <div className="mastery-list">
              {topMastery.map((m) => (
                <div key={m.id} className="mastery-row">
                  <div className="mastery-top">
                    <span className="mastery-name">{m.name}</span>
                    <span className="mastery-tag">{m.tracker_type || 'monthly'}</span>
                  </div>
                  <div className="mastery-track">
                    <div
                      className="mastery-fill"
                      style={{
                        width: `${m.pct}%`,
                        background: `linear-gradient(90deg, ${m.accent}, #39ff14)`,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: '#94a3b8',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{m.count} check-ins</span>
                    <span style={{ color: '#39ff14', fontWeight: 700 }}>{m.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ═══ CLEAN 28-DAY ACTIVITY BAR CHART ═══ */}
      <div className="profile-section-card activity-chart-card">
        <div className="glass-card-top-line cyan" />
        <div className="profile-card-head">
          <div>
            <h2 className="profile-card-title">28-Day Activity Bar Chart</h2>
            <p className="profile-card-sub">
              {hoveredBarIdx !== null && activity28.days[hoveredBarIdx]
                ? `${activity28.days[hoveredBarIdx].shortDate} — ${activity28.days[hoveredBarIdx].count} habit completions`
                : 'Daily completions over the last 4 weeks'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="activity-summary-pills">
              <span className="activity-stat-pill">
                Active: <strong>{activity28.activeDays}/28d</strong>
              </span>
              <span className="activity-stat-pill">
                Total: <strong>{activity28.total28}</strong>
              </span>
              <span className="activity-stat-pill">
                Best Day: <strong>{activity28.peakDay}</strong>
              </span>
            </div>
            <BarChartIcon size={16} style={{ color: '#38bdf8' }} />
          </div>
        </div>

        <div className="activity-bars-wrap" onMouseLeave={() => setHoveredBarIdx(null)}>
          {activity28.days.map((bar, idx) => (
            <div
              key={bar.dateStr}
              className={`activity-bar-col ${bar.isToday ? 'is-today' : ''}`}
              onMouseEnter={() => setHoveredBarIdx(idx)}
            >
              {hoveredBarIdx === idx && (
                <div className="activity-bar-tooltip">
                  {bar.shortDate}: {bar.count}
                </div>
              )}
              <div
                className="activity-bar-capsule"
                style={{
                  height: `${bar.heightPct}%`,
                  backgroundColor: getBarColor(bar.count, bar.isToday),
                }}
              />
              <span className="activity-bar-date">{bar.tick}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
