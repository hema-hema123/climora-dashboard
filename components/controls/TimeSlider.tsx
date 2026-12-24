'use client';

import { addMonths, differenceInMonths, format, startOfMonth } from 'date-fns';
import { Calendar } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Slider } from '@/components/ui/slider';
import { useDashboardStore } from '@/lib/store';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function TimeSlider() {
  const { selectedDate, timeSliderValue, setTimeSliderValue, setSelectedDate } =
    useDashboardStore();

  // Calculate date range: 12 months (0-11 months ago to current month)
  const dateRange = useMemo(() => {
    const now = new Date();
    const end = startOfMonth(now);
    const start = startOfMonth(addMonths(now, -11));
    // Ensure dates are valid
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      const fallback = startOfMonth(new Date());
      return { start: fallback, end: fallback };
    }
    return { start, end };
  }, []);

  // Initialize slider to rightmost position (100) on mount
  useEffect(() => {
    // Set to maximum on initial mount
    setTimeSliderValue(100);
  }, [setTimeSliderValue]);

  // Sync slider value when selectedDate changes externally (but not on initial mount)
  useEffect(() => {
    if (
      !dateRange.start ||
      Number.isNaN(dateRange.start.getTime()) ||
      !selectedDate ||
      Number.isNaN(selectedDate.getTime())
    ) {
      return;
    }
    const monthsDiff = differenceInMonths(startOfMonth(selectedDate), dateRange.start);
    const calculatedValue = Math.min(100, Math.max(0, (monthsDiff / 11) * 100));
    // Only update if there's a meaningful difference to avoid loops
    if (Math.abs(calculatedValue - timeSliderValue) > 0.1) {
      setTimeSliderValue(calculatedValue);
    }
  }, [selectedDate, dateRange.start, timeSliderValue, setTimeSliderValue]);

  // Calculate current month from slider value
  const currentMonth = useMemo(() => {
    if (!dateRange.start || Number.isNaN(dateRange.start.getTime())) {
      return format(new Date(), 'MMMM yyyy');
    }
    const monthIndex = Math.round((timeSliderValue / 100) * 11);
    const clampedIndex = Math.min(11, Math.max(0, monthIndex));
    const date = addMonths(dateRange.start, clampedIndex);
    if (Number.isNaN(date.getTime())) {
      return format(new Date(), 'MMMM yyyy');
    }
    return format(date, 'MMMM yyyy');
  }, [timeSliderValue, dateRange]);

  // Get the actual selected month (0-11, where 0=Jan, 11=Dec)
  const selectedCalendarMonth = useMemo(() => {
    if (!dateRange.start || Number.isNaN(dateRange.start.getTime())) {
      return new Date().getMonth();
    }
    const monthIndex = Math.round((timeSliderValue / 100) * 11);
    const clampedIndex = Math.min(11, Math.max(0, monthIndex));
    const date = addMonths(dateRange.start, clampedIndex);
    if (Number.isNaN(date.getTime())) {
      return new Date().getMonth();
    }
    return date.getMonth(); // 0-11 (Jan-Dec)
  }, [timeSliderValue, dateRange]);

  const handleSliderChange = (value: number[]) => {
    const newValue = value[0];
    setTimeSliderValue(newValue);

    if (!dateRange.start || Number.isNaN(dateRange.start.getTime())) {
      return;
    }

    const monthIndex = Math.round((newValue / 100) * 11);
    const clampedIndex = Math.min(11, Math.max(0, monthIndex));
    // Sliding to the current (rightmost) month restores live today's weather
    const newDate =
      clampedIndex === 11
        ? new Date()
        : startOfMonth(addMonths(dateRange.start, clampedIndex));

    if (!Number.isNaN(newDate.getTime())) {
      setSelectedDate(newDate);
    }
  };

  const handleResetToToday = () => {
    setSelectedDate(new Date());
    setTimeSliderValue(100);
  };

  const handleDatePickerChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (!value) return;
    const parsed = new Date(`${value}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      setSelectedDate(parsed);
    }
  };

  const formattedInputDate =
    selectedDate && !Number.isNaN(selectedDate.getTime())
      ? format(selectedDate, 'yyyy-MM-dd')
      : format(new Date(), 'yyyy-MM-dd');

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const isTodaySelected = formattedInputDate === todayStr;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0f161d] px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-xs font-medium text-gray-300">Time Period</span>
          <span className="text-xs font-semibold text-emerald-400">
            {isTodaySelected ? `Live · ${formattedInputDate}` : currentMonth}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {!isTodaySelected && (
            <button
              type="button"
              onClick={handleResetToToday}
              className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer"
            >
              Today
            </button>
          )}
          <input
            type="date"
            aria-label="Select date for heat zone analysis"
            value={formattedInputDate}
            onChange={handleDatePickerChange}
            className="rounded-md border border-white/[0.12] bg-[#0b1016] px-2 py-0.5 text-[11px] text-gray-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 [color-scheme:dark]"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1">
          <Slider
            value={[timeSliderValue]}
            onValueChange={handleSliderChange}
            max={100}
            step={100 / 11}
            className="w-full cursor-pointer"
          />
        </div>
        <div className="hidden sm:flex items-center gap-1 text-[10px] text-gray-500 shrink-0">
          {months.map((month, index) => {
            const isSelected = selectedCalendarMonth === index;
            return (
              <span
                key={`${month}-${index}`}
                className={`w-3 text-center ${isSelected ? 'font-bold text-emerald-400' : ''}`}
              >
                {month.charAt(0)}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
