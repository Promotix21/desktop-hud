import { create } from "zustand";

export interface CalendarEvent {
  gcal_id: string;
  title: string;
  start_time: string;
  end_time: string;
  location: string | null;
  attendees_count: number;
  color: string | null;
  is_all_day: boolean;
  minutes_until: number | null;
}

interface CalendarStore {
  events: CalendarEvent[];
  nextEvent: CalendarEvent | null;
  lastSync: Date | null;
  isLoading: boolean;
  isOffline: boolean;
  setEvents: (events: CalendarEvent[]) => void;
  setNextEvent: (event: CalendarEvent | null) => void;
  setLastSync: (date: Date) => void;
  setLoading: (loading: boolean) => void;
  setOffline: (offline: boolean) => void;
}

export const useCalendarStore = create<CalendarStore>((set) => ({
  events: [],
  nextEvent: null,
  lastSync: null,
  isLoading: false,
  isOffline: false,

  setEvents: (events) =>
    set({
      events,
      nextEvent: events.find((e) => (e.minutes_until ?? -1) >= 0) ?? null,
      isOffline: false,
    }),

  setNextEvent: (event) => set({ nextEvent: event }),
  setLastSync: (date) => set({ lastSync: date }),
  setLoading: (loading) => set({ isLoading: loading }),
  setOffline: (offline) => set({ isOffline: offline }),
}));
