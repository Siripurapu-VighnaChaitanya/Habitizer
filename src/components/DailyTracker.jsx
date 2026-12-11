import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BarChartIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleIcon,
  FlameIcon,
  MenuIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from './Icons';
import '../styles/daily.css';

const NEON_COLORS = ['#00f0ff', '#b026ff', '#39ff14', '#f59e0b', '#ec4899'];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getTaskDate(habit) {
  return habit.description || format(new Date(habit.created_at), 'yyyy-MM-dd');
}

function resolveTaskColor(habit, index) {
  if (!habit.color || habit.color === '#1D4ED8' || habit.color === '#06b6d4') {
    return NEON_COLORS[index % NEON_COLORS.length];
  }
  return habit.color;
}

/* Pure SVG Filled Pie Chart */
function PieChartSvg({ slices, centerLabel, centerSub }) {
  const size = 108;
  const cx = size / 2;
  const cy = size / 2;
  const r = 48;

  const total = slices.reduce((sum, s) => sum + s.value, 0);

  if (total === 0) {
    return (
      <div className="pie-svg-wrap">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={cx} cy={cy} r={r} fill="rgba(148, 163, 184, 0.12)" />
          <circle cx={cx} cy={cy} r={24} fill="#091028" />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 900, color: '#64748b' }}>0%</span>
        </div>
      </div>
    );
  }

  let currentAngle = -Math.PI / 2;

  return (
    <div className="pie-svg-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {slices.map((slice) => {
          if (slice.value <= 0) return null;
          const fraction = slice.value / total;
          if (fraction >= 0.999) {
            return (
              <circle
                key={slice.label}
                className="pie-slice"
                cx={cx}
                cy={cy}
                r={r}
                fill={slice.color}
              />
            );
          }

          const angle = fraction * Math.PI * 2;
          const startAngle = currentAngle;
          const endAngle = currentAngle + angle;
          currentAngle = endAngle;

          const x1 = cx + r * Math.cos(startAngle);
          const y1 = cy + r * Math.sin(startAngle);
          const x2 = cx + r * Math.cos(endAngle);
          const y2 = cy + r * Math.sin(endAngle);
          const largeArc = angle > Math.PI ? 1 : 0;

          const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

          return (
            <path
              key={slice.label}
              className="pie-slice"
              d={d}
              fill={slice.color}
              stroke="#091028"
              strokeWidth="2"
            />
          );
        })}
        {/* Subtle inner cutout for crisp modern pie-donut clarity */}
        <circle cx={cx} cy={cy} r={23} fill="#091028" />
      </svg>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 900, color: '#ffffff', lineHeight: 1.1 }}>
          {centerLabel}
        </span>
        {centerSub && (
          <span style={{ fontSize: 8, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            {centerSub}
          </span>
        )}
      </div>
    </div>
  );
}

function DailyTaskRow({
  habit,
  index,
  completed,
  isMenuOpen,
  openUp,
  onToggleMenu,
  onCloseMenu,
  onToggle,
  onEdit,
  onDelete,
  onReorderUp,
  onReorderDown,
}) {
  const color = resolveTaskColor(habit, index);

  return (
    <div
      className={`daily-task-row ${completed ? 'is-completed' : ''} ${isMenuOpen ? 'menu-active' : ''}`}
    >
      <div
        className="daily-task-strip"
        style={{
          background: completed ? '#39ff14' : color,
          boxShadow: `0 0 6px ${completed ? '#39ff14' : color}`,
        }}
      />

      <button type="button" onClick={onToggle} className="daily-check-btn">
        {completed ? (
          <span className="daily-check-pop">
            <CheckCircleIcon
              size={18}
              style={{ color: '#39ff14', filter: 'drop-shadow(0 0 4px #39ff14)' }}
            />
          </span>
        ) : (
          <CircleIcon size={18} style={{ color, opacity: 0.7 }} />
        )}
      </button>

      <span className="daily-task-name" onClick={onToggle} title={habit.name}>
        {habit.name}
      </span>

      <button
        type="button"
        className={`daily-menu-trigger ${isMenuOpen ? 'is-open' : ''}`}
        aria-label="Task actions"
        aria-expanded={isMenuOpen}
        title="Task Actions"
        onClick={(e) => {
          e.stopPropagation();
          onToggleMenu();
        }}
      >
        <MenuIcon size={13} />
      </button>

      {isMenuOpen && (
        <div
          className={`daily-task-popover ${openUp ? 'open-up' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="daily-menu-item"
            onClick={() => {
              onCloseMenu();
              onReorderUp();
            }}
          >
            <ArrowUpIcon size={12} />
            <span>Move Up</span>
          </button>
          <button
            type="button"
            className="daily-menu-item"
            onClick={() => {
              onCloseMenu();
              onReorderDown();
            }}
          >
            <ArrowDownIcon size={12} />
            <span>Move Down</span>
          </button>
          <button
            type="button"
            className="daily-menu-item edit"
            onClick={() => {
              onCloseMenu();
              onEdit();
            }}
          >
            <PencilIcon size={12} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="daily-menu-item delete"
            onClick={() => {
              onCloseMenu();
              onDelete();
            }}
          >
            <TrashIcon size={12} />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function DailyTracker({
  habits,
  userEmail,
  selectedDate: controlledDate,
  onSelectDate,
  onToggle,
  onAdd,
  onCompleteAll,
  onEdit,
  onDelete,
  onReorder,
}) {
  const firstName = userEmail ? userEmail.split('@')[0].split('.')[0] : null;
  const displayName = firstName ? firstName.charAt(0).toUpperCase() + firstName.slice(1) : null;

  const [localDate, setLocalDate] = useState(() => new Date());
  const selectedDate = controlledDate || localDate;
  const setSelectedDate = onSelectDate || setLocalDate;
  const selectedDateStr = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const isTodaySelected = selectedDateStr === todayStr;

  const [filterMode, setFilterMode] = useState('all');
  const [barRange, setBarRange] = useState(7); // 7 | 14
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!openMenuId) return undefined;
    const handleClose = () => setOpenMenuId(null);
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('click', handleClose);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleClose);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenuId]);

  const handlePrevDay = () =>
    setSelectedDate((d) => {
      const nd = new Date(d);
      nd.setDate(nd.getDate() - 1);
      return nd;
    });

  const handleNextDay = () =>
    setSelectedDate((d) => {
      const nd = new Date(d);
      nd.setDate(nd.getDate() + 1);
      return nd;
    });

  const todaysHabits = useMemo(() => {
    return habits
      .filter((h) => getTaskDate(h) === selectedDateStr)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [habits, selectedDateStr]);

  const completedHabits = todaysHabits.filter((h) =>
    h.habit_logs.some((l) => l.date === selectedDateStr && l.completed)
  );
  const pendingHabits = todaysHabits.filter(
    (h) => !h.habit_logs.some((l) => l.date === selectedDateStr && l.completed)
  );

  const pct =
    todaysHabits.length > 0 ? Math.round((completedHabits.length / todaysHabits.length) * 100) : 0;
  const animatedPct = useAnimatedNumber(pct, 480);

  // 7-day pie & bar data
  const barSeries = useMemo(() => {
    return Array.from({ length: barRange }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (barRange - 1 - i));
      const dateStr = format(d, 'yyyy-MM-dd');
      const dayTasks = habits.filter((h) => getTaskDate(h) === dateStr);
      const completed = dayTasks.filter((h) =>
        h.habit_logs.some((l) => l.date === dateStr && l.completed)
      ).length;
      const dayPct = dayTasks.length > 0 ? Math.round((completed / dayTasks.length) * 100) : 0;
      return {
        dateStr,
        label: barRange === 7 ? format(d, 'EEE') : format(d, 'd'),
        fullLabel: format(d, 'MMM d'),
        completed,
        total: dayTasks.length,
        pct: dayPct,
        isToday: i === barRange - 1,
      };
    });
  }, [habits, barRange]);

  const weekSummary = useMemo(() => {
    let done = 0;
    let total = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = format(d, 'yyyy-MM-dd');
      const dayTasks = habits.filter((h) => getTaskDate(h) === dateStr);
      const dayDone = dayTasks.filter((h) =>
        h.habit_logs.some((l) => l.date === dateStr && l.completed)
      ).length;
      total += dayTasks.length;
      done += dayDone;
    }
    const pending = Math.max(0, total - done);
    const weekPct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { done, pending, total, weekPct };
  }, [habits]);

  const animatedWeekPct = useAnimatedNumber(weekSummary.weekPct, 480);

  const streak = useMemo(() => {
    if (habits.length === 0) return 0;
    let s = 0;
    const cursor = new Date();
    for (let guard = 0; guard < 365; guard++) {
      const dateStr = format(cursor, 'yyyy-MM-dd');
      const dayTasks = habits.filter((h) => getTaskDate(h) === dateStr);
      if (dayTasks.length === 0) {
        if (guard === 0) {
          cursor.setDate(cursor.getDate() - 1);
          continue;
        }
        break;
      }
      const allDone = dayTasks.every((h) =>
        h.habit_logs.some((l) => l.date === dateStr && l.completed)
      );
      if (!allDone) {
        if (guard === 0) {
          cursor.setDate(cursor.getDate() - 1);
          continue;
        }
        break;
      }
      s++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return s;
  }, [habits]);

  const todayPieSlices = [
    { label: 'Completed', value: completedHabits.length, color: '#00f0ff' },
    { label: 'Pending', value: pendingHabits.length, color: '#334155' },
  ];

  const weekPieSlices = [
    { label: 'Done (7d)', value: weekSummary.done, color: '#39ff14' },
    { label: 'Remaining', value: weekSummary.pending, color: '#b026ff' },
  ];

  const showPending = filterMode === 'all' || filterMode === 'pending';
  const showCompleted = filterMode === 'all' || filterMode === 'completed';
  const activeBar = hoveredBarIdx !== null ? barSeries[hoveredBarIdx] : null;

  return (
    <div className="daily-stage">
      {/* Slim Top Header Bar */}
      <div className="daily-topbar">
        <div className="daily-top-left">
          <h1 className="daily-greeting">
            {getGreeting()}
            {displayName ? `, ${displayName}` : ''}
          </h1>

          <div className="daily-date-nav">
            <button type="button" onClick={handlePrevDay} className="daily-date-arrow">
              <ChevronLeftIcon size={13} />
            </button>
            <span className="daily-date-text">{format(selectedDate, 'EEE, MMM d, yyyy')}</span>
            <button type="button" onClick={handleNextDay} className="daily-date-arrow">
              <ChevronRightIcon size={13} />
            </button>
            {!isTodaySelected && (
              <button
                type="button"
                onClick={() => setSelectedDate(new Date())}
                className="daily-today-chip"
              >
                Today
              </button>
            )}
          </div>
        </div>

        <div className="daily-top-right">
          <div className="daily-filters">
            {[
              { key: 'all', label: `All (${todaysHabits.length})` },
              { key: 'pending', label: `Pending (${pendingHabits.length})` },
              { key: 'completed', label: `Done (${completedHabits.length})` },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilterMode(f.key)}
                className={`daily-filter-pill ${filterMode === f.key ? 'active' : ''}`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="daily-clock-chip">{format(now, 'HH:mm:ss')}</div>
        </div>
      </div>

      {/* Main Fixed-Height 2-Column Workspace */}
      <div className="daily-workspace">
        {/* Left: Simple Daily Tasks List */}
        <div className="glass-card daily-tasks-card">
          <div className="glass-card-top-line cyan" />
          <div className="daily-panel-head">
            <h2 className="daily-panel-title">Daily Habits</h2>
            <div className="daily-head-badges">
              {pendingHabits.length > 0 && (
                <button
                  type="button"
                  onClick={() => onCompleteAll(selectedDateStr)}
                  className="daily-complete-all-btn"
                >
                  Complete All
                </button>
              )}
              <span className="daily-count-pill">
                {completedHabits.length}/{todaysHabits.length} Done
              </span>
              <span className="daily-streak-pill">
                <FlameIcon size={11} />
                {streak}d
              </span>
            </div>
          </div>

          <div className="daily-list-scroll">
            {todaysHabits.length === 0 ? (
              <div className="daily-empty-box">
                <span style={{ fontSize: 32 }}>📋</span>
                <strong style={{ color: '#e2e8f0', fontSize: 14 }}>No daily habits yet</strong>
                <span style={{ fontSize: 12 }}>
                  Click &ldquo;Add New Daily Habit&rdquo; below to get started.
                </span>
              </div>
            ) : (
              <>
                {showPending && pendingHabits.length > 0 && (
                  <>
                    <div className="daily-group-label">
                      Pending ({pendingHabits.length})
                    </div>
                    {pendingHabits.map((h, i) => (
                      <DailyTaskRow
                        key={h.id}
                        habit={h}
                        index={i}
                        completed={false}
                        isMenuOpen={openMenuId === h.id}
                        openUp={
                          (!showCompleted || completedHabits.length === 0) &&
                          pendingHabits.length > 2 &&
                          i >= pendingHabits.length - 2
                        }
                        onToggleMenu={() =>
                          setOpenMenuId((cur) => (cur === h.id ? null : h.id))
                        }
                        onCloseMenu={() => setOpenMenuId(null)}
                        onToggle={() => onToggle(h.id, selectedDateStr)}
                        onEdit={() => onEdit(h)}
                        onDelete={() => onDelete(h)}
                        onReorderUp={() => onReorder(h.id, 'up', selectedDateStr)}
                        onReorderDown={() => onReorder(h.id, 'down', selectedDateStr)}
                      />
                    ))}
                  </>
                )}

                {showCompleted && completedHabits.length > 0 && (
                  <>
                    <div className="daily-group-label">
                      Completed ({completedHabits.length})
                    </div>
                    {completedHabits.map((h, i) => (
                      <DailyTaskRow
                        key={h.id}
                        habit={h}
                        index={i}
                        completed={true}
                        isMenuOpen={openMenuId === h.id}
                        openUp={completedHabits.length > 1 && i >= completedHabits.length - 2}
                        onToggleMenu={() =>
                          setOpenMenuId((cur) => (cur === h.id ? null : h.id))
                        }
                        onCloseMenu={() => setOpenMenuId(null)}
                        onToggle={() => onToggle(h.id, selectedDateStr)}
                        onEdit={() => onEdit(h)}
                        onDelete={() => onDelete(h)}
                        onReorderUp={() => onReorder(h.id, 'up', selectedDateStr)}
                        onReorderDown={() => onReorder(h.id, 'down', selectedDateStr)}
                      />
                    ))}
                  </>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onAdd('daily', selectedDateStr)}
            className="daily-add-footer"
          >
            <PlusIcon size={13} />
            <span>Add New Daily Habit</span>
          </button>
        </div>

        {/* Right: Pie Charts (Top) + Bar Graph (Bottom) */}
        <div className="daily-charts-col">
          {/* Row 1: Two Clean Pie Charts */}
          <div className="daily-pies-row">
            <div className="glass-card daily-chart-card">
              <div className="glass-card-top-line cyan" />
              <div className="daily-chart-head">
                <div>
                  <h3 className="daily-chart-title">Today&apos;s Progress</h3>
                  <p className="daily-chart-sub">Completion pie chart</p>
                </div>
              </div>

              <div className="pie-layout">
                <PieChartSvg
                  slices={todayPieSlices}
                  centerLabel={`${animatedPct}%`}
                  centerSub="Today"
                />
                <div className="pie-legend">
                  <div className="pie-legend-item">
                    <span className="pie-legend-left">
                      <span className="pie-dot" style={{ background: '#00f0ff' }} />
                      Done
                    </span>
                    <span className="pie-legend-val">{completedHabits.length}</span>
                  </div>
                  <div className="pie-legend-item">
                    <span className="pie-legend-left">
                      <span className="pie-dot" style={{ background: '#334155' }} />
                      Pending
                    </span>
                    <span className="pie-legend-val">{pendingHabits.length}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card daily-chart-card">
              <div className="glass-card-top-line purple" />
              <div className="daily-chart-head">
                <div>
                  <h3 className="daily-chart-title">7-Day Split</h3>
                  <p className="daily-chart-sub">Weekly completion ratio</p>
                </div>
              </div>

              <div className="pie-layout">
                <PieChartSvg
                  slices={weekPieSlices}
                  centerLabel={`${animatedWeekPct}%`}
                  centerSub="7 Days"
                />
                <div className="pie-legend">
                  <div className="pie-legend-item">
                    <span className="pie-legend-left">
                      <span className="pie-dot" style={{ background: '#39ff14' }} />
                      Done
                    </span>
                    <span className="pie-legend-val">{weekSummary.done}</span>
                  </div>
                  <div className="pie-legend-item">
                    <span className="pie-legend-left">
                      <span className="pie-dot" style={{ background: '#b026ff' }} />
                      Missed
                    </span>
                    <span className="pie-legend-val">{weekSummary.pending}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Daily Completion Bar Graph */}
          <div className="glass-card daily-chart-card">
            <div className="glass-card-top-line green" />
            <div className="daily-chart-head">
              <div>
                <h3 className="daily-chart-title">Daily Completion Bar Graph</h3>
                <p className="daily-chart-sub">
                  {activeBar
                    ? `${activeBar.fullLabel}: ${activeBar.completed}/${activeBar.total} (${activeBar.pct}%)`
                    : `Hover bars to inspect last ${barRange} days`}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="bar-range-toggle">
                  <button
                    type="button"
                    onClick={() => setBarRange(7)}
                    className={`bar-range-btn ${barRange === 7 ? 'active' : ''}`}
                  >
                    7D
                  </button>
                  <button
                    type="button"
                    onClick={() => setBarRange(14)}
                    className={`bar-range-btn ${barRange === 14 ? 'active' : ''}`}
                  >
                    14D
                  </button>
                </div>
                <BarChartIcon size={15} style={{ color: '#00f0ff' }} />
              </div>
            </div>

            <div className="daily-bars-area" onMouseLeave={() => setHoveredBarIdx(null)}>
              {barSeries.map((b, idx) => (
                <div
                  key={b.dateStr}
                  className={`daily-bar-col ${b.isToday ? 'is-today' : ''}`}
                  onMouseEnter={() => setHoveredBarIdx(idx)}
                >
                  <span className="daily-bar-val">
                    {b.total > 0 ? `${b.pct}%` : '—'}
                  </span>
                  <div
                    className="daily-bar-fill"
                    style={{
                      height: `${Math.max(5, b.pct)}%`,
                      background: b.isToday
                        ? 'linear-gradient(to top, #00f0ff, #39ff14)'
                        : b.pct >= 70
                        ? 'linear-gradient(to top, #3b82f6, #00f0ff)'
                        : b.pct > 0
                        ? 'linear-gradient(to top, #7c3aed, #c084fc)'
                        : 'rgba(148, 163, 184, 0.16)',
                      boxShadow: b.isToday ? '0 0 12px rgba(0, 240, 255, 0.4)' : 'none',
                    }}
                  />
                  <span className="daily-bar-lbl">{b.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
