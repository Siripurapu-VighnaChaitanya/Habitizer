import { useEffect, useMemo, useState } from 'react';
import { format, getDay, getDaysInMonth } from 'date-fns';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppNav } from '../context/AppNavContext';
import BrandLogo from './BrandLogo';
import {
  BarChartIcon,
  CalendarDaysIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LogOutIcon,
  UserIcon,
} from './Icons';
import '../styles/navbar.css';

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

const WEEKDAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const VIEW_TABS = [
  { label: 'Monthly', value: 'monthly', icon: CalendarDaysIcon },
  { label: 'Weekly', value: 'weekly', icon: CalendarIcon },
  { label: 'Daily', value: 'daily', icon: BarChartIcon },
];

export default function Navbar() {
  const { user, isDemo, signOut } = useAuth();
  const {
    viewMode,
    setViewMode,
    selectedDate,
    setSelectedDate,
    month,
    year,
    yearOptions,
    stepPeriod,
    jumpToToday,
  } = useAppNav();
  const navigate = useNavigate();
  const location = useLocation();

  const [calOpen, setCalOpen] = useState(false);
  const [browseMonth, setBrowseMonth] = useState(month);
  const [browseYear, setBrowseYear] = useState(year);

  const isProfile = location.pathname === '/profile';
  const activeIdx = VIEW_TABS.findIndex((t) => t.value === viewMode);
  const firstName = user?.email ? user.email.split('@')[0].split('.')[0] : null;
  const displayName = firstName ? firstName.charAt(0).toUpperCase() + firstName.slice(1) : null;

  useEffect(() => {
    setCalOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!calOpen) return undefined;
    const close = () => setCalOpen(false);
    const onKey = (e) => {
      if (e.key === 'Escape') setCalOpen(false);
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [calOpen]);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const selectedStr = format(selectedDate, 'yyyy-MM-dd');

  const selectedWeekSet = useMemo(() => {
    const sun = new Date(selectedDate);
    sun.setDate(selectedDate.getDate() - selectedDate.getDay());
    const set = new Set();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sun);
      d.setDate(sun.getDate() + i);
      set.add(format(d, 'yyyy-MM-dd'));
    }
    return set;
  }, [selectedDate]);

  const triggerLabel = useMemo(() => {
    if (viewMode === 'monthly') {
      return `${MONTHS[month]} ${year}`;
    }
    if (viewMode === 'weekly') {
      const sun = new Date(selectedDate);
      sun.setDate(selectedDate.getDate() - selectedDate.getDay());
      const sat = new Date(sun);
      sat.setDate(sun.getDate() + 6);
      return `${format(sun, 'MMM d')} – ${format(sat, 'MMM d')}`;
    }
    return format(selectedDate, 'MMM d, yyyy');
  }, [viewMode, month, year, selectedDate]);

  const calendarCells = useMemo(() => {
    const firstDow = getDay(new Date(browseYear, browseMonth, 1));
    const daysInCurrent = getDaysInMonth(new Date(browseYear, browseMonth, 1));
    const prevMonthDate = new Date(browseYear, browseMonth - 1, 1);
    const daysInPrev = getDaysInMonth(prevMonthDate);

    const cells = [];
    for (let i = firstDow - 1; i >= 0; i--) {
      const d = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), daysInPrev - i);
      const dateStr = format(d, 'yyyy-MM-dd');
      cells.push({
        date: d,
        day: d.getDate(),
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedStr,
        inWeek: viewMode === 'weekly' && selectedWeekSet.has(dateStr),
        isSunday: d.getDay() === 0,
      });
    }
    for (let day = 1; day <= daysInCurrent; day++) {
      const d = new Date(browseYear, browseMonth, day);
      const dateStr = format(d, 'yyyy-MM-dd');
      cells.push({
        date: d,
        day,
        dateStr,
        isCurrentMonth: true,
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedStr,
        inWeek: viewMode === 'weekly' && selectedWeekSet.has(dateStr),
        isSunday: d.getDay() === 0,
      });
    }
    const nextMonthDate = new Date(browseYear, browseMonth + 1, 1);
    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), day);
      const dateStr = format(d, 'yyyy-MM-dd');
      cells.push({
        date: d,
        day,
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedStr,
        inWeek: viewMode === 'weekly' && selectedWeekSet.has(dateStr),
        isSunday: d.getDay() === 0,
      });
    }
    return cells;
  }, [browseYear, browseMonth, todayStr, selectedStr, viewMode, selectedWeekSet]);

  const browseYearOptions = useMemo(() => {
    const base = new Set(yearOptions);
    for (let y = browseYear - 2; y <= browseYear + 2; y++) base.add(y);
    return Array.from(base).sort((a, b) => a - b);
  }, [yearOptions, browseYear]);

  const shiftBrowseMonth = (delta) => {
    const next = new Date(browseYear, browseMonth + delta, 1);
    setBrowseMonth(next.getMonth());
    setBrowseYear(next.getFullYear());
  };

  const handlePickDate = (dateObj) => {
    setSelectedDate(dateObj);
    setBrowseMonth(dateObj.getMonth());
    setBrowseYear(dateObj.getFullYear());
    setCalOpen(false);
  };

  const handleTabSelect = (mode) => {
    setViewMode(mode);
    if (location.pathname !== '/dashboard') {
      navigate('/dashboard');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <header className="glass-navbar">
      {/* Brand */}
      <button
        type="button"
        className="navbar-brand"
        onClick={() => navigate('/dashboard')}
      >
        <div className="navbar-logo-badge">
          <BrandLogo size={26} />
        </div>
        <div className="navbar-brand-text">
          <span className="navbar-brand-title">Habitizer</span>
          <span className="navbar-brand-sub">Master Your Rhythm</span>
        </div>
      </button>

      {/* Center-Locked Sliding Segmented View Switcher */}
      <nav className="navbar-tabs-shell" aria-label="Tracker Views">
        <div
          className={`navbar-tabs-pill ${isProfile ? 'is-hidden' : ''}`}
          style={{ transform: `translate3d(${Math.max(0, activeIdx) * 100}%, 0, 0)` }}
        />
        {VIEW_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = !isProfile && viewMode === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleTabSelect(tab.value)}
              className={`navbar-tab-btn ${isActive ? 'active' : ''}`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Controls */}
      <div className="navbar-right">
        <div className={`navbar-date-controls ${isProfile ? 'hidden' : ''}`}>
          <button
            type="button"
            className="navbar-month-nav-btn"
            onClick={() => stepPeriod(-1)}
            title={
              viewMode === 'monthly'
                ? 'Previous Month'
                : viewMode === 'weekly'
                ? 'Previous Week'
                : 'Previous Day'
            }
          >
            <ChevronLeftIcon size={14} />
          </button>

          <div className="navbar-cal-wrap">
            <button
              type="button"
              className={`navbar-cal-trigger ${calOpen ? 'is-open' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                if (!calOpen) {
                  setBrowseMonth(month);
                  setBrowseYear(year);
                }
                setCalOpen((prev) => !prev);
              }}
              aria-expanded={calOpen}
              title="Open Quick Calendar"
            >
              <CalendarDaysIcon size={13} style={{ color: '#00f0ff', flexShrink: 0 }} />
              <span className="navbar-cal-label">{triggerLabel}</span>
              <span className="navbar-cal-caret" aria-hidden="true">▾</span>
            </button>

            {calOpen && (
              <div
                className="navbar-cal-popover"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-label="Quick Calendar Date Picker"
              >
                <div className="cal-pop-head">
                  <button
                    type="button"
                    className="cal-pop-nav"
                    onClick={() => shiftBrowseMonth(-1)}
                    title="Previous Month"
                  >
                    <ChevronLeftIcon size={13} />
                  </button>

                  <div className="cal-pop-selectors">
                    <select
                      value={browseMonth}
                      onChange={(e) => setBrowseMonth(Number(e.target.value))}
                      className="cal-pop-select"
                      aria-label="Select calendar month"
                    >
                      {MONTHS.map((m, i) => (
                        <option key={m} value={i}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      value={browseYear}
                      onChange={(e) => setBrowseYear(Number(e.target.value))}
                      className="cal-pop-select"
                      aria-label="Select calendar year"
                    >
                      {browseYearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    className="cal-pop-nav"
                    onClick={() => shiftBrowseMonth(1)}
                    title="Next Month"
                  >
                    <ChevronRightIcon size={13} />
                  </button>
                </div>

                <div className="cal-pop-weekdays">
                  {WEEKDAYS_SHORT.map((wd, wi) => (
                    <span key={wd} className={`cal-pop-wd ${wi === 0 ? 'sunday' : ''}`}>
                      {wd}
                    </span>
                  ))}
                </div>

                <div className="cal-pop-grid">
                  {calendarCells.map((cell) => (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => handlePickDate(cell.date)}
                      className={`cal-pop-day ${cell.isCurrentMonth ? '' : 'is-outside'} ${
                        cell.isToday ? 'is-today' : ''
                      } ${cell.inWeek ? 'in-week' : ''} ${
                        cell.isSelected ? 'is-selected' : ''
                      } ${cell.isSunday ? 'sunday' : ''}`}
                    >
                      {cell.day}
                    </button>
                  ))}
                </div>

                <div className="cal-pop-foot">
                  <button
                    type="button"
                    className="cal-pop-today-btn"
                    onClick={() => {
                      const now = new Date();
                      jumpToToday();
                      setBrowseMonth(now.getMonth());
                      setBrowseYear(now.getFullYear());
                      setCalOpen(false);
                    }}
                  >
                    Today
                  </button>

                  {viewMode === 'monthly' && (browseMonth !== month || browseYear !== year) && (
                    <button
                      type="button"
                      className="cal-pop-apply-btn"
                      onClick={() => {
                        setSelectedDate(new Date(browseYear, browseMonth, 1));
                        setCalOpen(false);
                      }}
                    >
                      Open {MONTHS[browseMonth].slice(0, 3)} {browseYear}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="navbar-month-nav-btn"
            onClick={() => stepPeriod(1)}
            title={
              viewMode === 'monthly'
                ? 'Next Month'
                : viewMode === 'weekly'
                ? 'Next Week'
                : 'Next Day'
            }
          >
            <ChevronRightIcon size={14} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/profile')}
          className={`navbar-profile-pill ${isProfile ? 'is-active' : ''}`}
          title="My Profile"
        >
          <span className="navbar-avatar">
            {displayName ? displayName[0] : <UserIcon size={11} />}
          </span>
          {displayName && <span>{displayName}</span>}
          {isDemo && <span className="navbar-demo-badge">DEMO</span>}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="navbar-logout-btn"
          title="Sign Out"
        >
          <LogOutIcon size={14} />
        </button>
      </div>
    </header>
  );
}
