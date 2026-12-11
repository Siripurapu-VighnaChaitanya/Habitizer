import { createContext, useContext, useMemo, useState } from 'react';
import { getDaysInMonth } from 'date-fns';

const AppNavContext = createContext(null);

export function AppNavProvider({ children }) {
  const currentYear = new Date().getFullYear();
  const [viewMode, setViewMode] = useState('monthly');
  const [selectedDate, setSelectedDateState] = useState(() => new Date());

  const month = selectedDate.getMonth();
  const year = selectedDate.getFullYear();

  const yearOptions = useMemo(() => {
    const minY = Math.min(currentYear - 4, year - 2);
    const maxY = Math.max(currentYear + 4, year + 2);
    const list = [];
    for (let y = minY; y <= maxY; y++) list.push(y);
    return list;
  }, [currentYear, year]);

  const setSelectedDate = (next) => {
    setSelectedDateState((prev) =>
      typeof next === 'function' ? new Date(next(prev)) : new Date(next)
    );
  };

  const setMonth = (nextMonth) => {
    setSelectedDateState((prev) => {
      const maxDay = getDaysInMonth(new Date(prev.getFullYear(), nextMonth, 1));
      return new Date(prev.getFullYear(), nextMonth, Math.min(prev.getDate(), maxDay));
    });
  };

  const setYear = (nextYear) => {
    setSelectedDateState((prev) => {
      const maxDay = getDaysInMonth(new Date(nextYear, prev.getMonth(), 1));
      return new Date(nextYear, prev.getMonth(), Math.min(prev.getDate(), maxDay));
    });
  };

  const stepMonth = (delta) => {
    setSelectedDateState((prev) => {
      const targetFirst = new Date(prev.getFullYear(), prev.getMonth() + delta, 1);
      const maxDay = getDaysInMonth(targetFirst);
      return new Date(
        targetFirst.getFullYear(),
        targetFirst.getMonth(),
        Math.min(prev.getDate(), maxDay)
      );
    });
  };

  const stepPeriod = (delta) => {
    if (viewMode === 'monthly') {
      stepMonth(delta);
      return;
    }
    const dayStep = viewMode === 'weekly' ? delta * 7 : delta;
    setSelectedDateState((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + dayStep);
      return next;
    });
  };

  const jumpToToday = () => setSelectedDateState(new Date());

  return (
    <AppNavContext.Provider
      value={{
        viewMode,
        setViewMode,
        selectedDate,
        setSelectedDate,
        month,
        setMonth,
        year,
        setYear,
        yearOptions,
        stepMonth,
        stepPeriod,
        jumpToToday,
      }}
    >
      {children}
    </AppNavContext.Provider>
  );
}

export function useAppNav() {
  const ctx = useContext(AppNavContext);
  if (!ctx) {
    throw new Error('useAppNav must be used inside AppNavProvider');
  }
  return ctx;
}
