import { useEffect, useRef, useCallback } from "react";
import { useCalendarStore } from "@stores/calendarStore";
import { useAuthStore } from "@stores/authStore";
import { useLayoutStore } from "@stores/layoutStore";
import { tauriFetchEvents, tauriGetCachedEvents } from "@lib/tauri";
import { triggerParticleScatter } from "@lib/animations";
import { REFRESH_INTERVALS } from "@lib/constants";

export function useCalendar() {
  const { setEvents, setLastSync, setLoading, setOffline } = useCalendarStore();
  const { isAuthenticated } = useAuthStore();
  const { isPaused } = useLayoutStore();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!isAuthenticated) {
      try {
        const cached = await tauriGetCachedEvents();
        setEvents(cached);
        setOffline(true);
      } catch {
        // Ignore
      }
      return;
    }

    setLoading(true);
    try {
      const events = await tauriFetchEvents();
      setEvents(events);
      setLastSync(new Date());
      setOffline(false);
      triggerParticleScatter();
    } catch (error) {
      console.error("Calendar fetch failed:", error);
      try {
        const cached = await tauriGetCachedEvents();
        setEvents(cached);
        setOffline(true);
      } catch {
        // Ignore
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, setEvents, setLastSync, setLoading, setOffline]);

  useEffect(() => {
    fetchEvents();

    if (timerRef.current) clearInterval(timerRef.current);
    if (!isPaused) {
      timerRef.current = setInterval(fetchEvents, REFRESH_INTERVALS.CALENDAR);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchEvents, isPaused]);

  return { refresh: fetchEvents };
}
