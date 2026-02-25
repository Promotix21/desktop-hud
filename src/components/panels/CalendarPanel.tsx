import React, { useEffect, useRef, useState } from "react";
import { HUDPanel } from "@components/hud/HUDPanel";
import { LoadingSkeleton } from "@components/ui/LoadingSkeleton";
import { useCalendarStore, type CalendarEvent } from "@stores/calendarStore";
import { useCalendar } from "@hooks/useCalendar";
import {
  formatEventTime,
  formatDuration,
  formatDayHeader,
  formatCountdown,
} from "@lib/formatters";
import { COLORS } from "@lib/constants";
import { animateNumber } from "@lib/animations";

/**
 * Calendar Panel — shows next 7 days of events with "now" marker and countdown.
 * P0 feature: must have for MVP.
 */
export const CalendarPanel: React.FC = () => {
  const { events, nextEvent, isLoading, isOffline } = useCalendarStore();
  const { refresh } = useCalendar();
  const [countdown, setCountdown] = useState<string>("");
  const [animatedMinutes, setAnimatedMinutes] = useState(0);

  // Update countdown every minute
  useEffect(() => {
    const update = () => {
      if (nextEvent?.minutes_until !== null && nextEvent?.minutes_until !== undefined) {
        const mins = nextEvent.minutes_until;
        animateNumber(setAnimatedMinutes, animatedMinutes, mins, 0.5);
        setCountdown(formatCountdown(mins));
      }
    };

    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [nextEvent]);

  // Group events by day
  const eventsByDay = groupEventsByDay(events);

  const allDayEvents = events.filter((e) => e.is_all_day);

  const headerRight = (
    <div className="flex items-center gap-2">
      {nextEvent && countdown && (
        <span className="font-mono text-[9px] text-electric-blue">
          {countdown}
        </span>
      )}
      {isOffline && <span className="offline-badge">CACHED</span>}
      <button
        onClick={refresh}
        className="text-dim-gray hover:text-cyan-green transition-colors font-mono text-[9px]"
        onMouseDown={(e) => e.stopPropagation()}
        title="Refresh"
      >
        ↻
      </button>
    </div>
  );

  return (
    <HUDPanel
      id="calendar"
      title="CALENDAR"
      titleColor={COLORS.CYAN_GREEN}
      headerRight={headerRight}
      defaultWidth={340}
      defaultHeight={440}
    >
      {isLoading && events.length === 0 ? (
        <LoadingSkeleton lines={4} />
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 gap-2">
          <span className="text-dim-gray text-[11px] font-mono">No upcoming events</span>
          <span className="text-dim-gray text-[9px]">Connect Google account in Settings</span>
        </div>
      ) : (
        <div className="py-1">
          {/* All-day events — top banners */}
          {allDayEvents.length > 0 && (
            <div className="px-3 py-2 space-y-1">
              {allDayEvents.map((ev) => (
                <AllDayBanner key={ev.gcal_id} event={ev} />
              ))}
            </div>
          )}

          {/* Now marker */}
          <NowMarker />

          {/* Events by day */}
          {Object.entries(eventsByDay).map(([day, dayEvents]) => (
            <DayGroup key={day} day={day} events={dayEvents} nextEventId={nextEvent?.gcal_id} />
          ))}
        </div>
      )}
    </HUDPanel>
  );
};

// ---- Sub-components ----

const NowMarker: React.FC = () => (
  <div className="px-3 py-1">
    <div className="now-marker" />
  </div>
);

interface AllDayBannerProps {
  event: CalendarEvent;
}

const AllDayBanner: React.FC<AllDayBannerProps> = ({ event }) => (
  <div
    className="rounded px-2 py-1 font-mono text-[9px] tracking-wide"
    style={{
      background: `${event.color ?? COLORS.ELECTRIC_BLUE}22`,
      border: `1px solid ${event.color ?? COLORS.ELECTRIC_BLUE}44`,
      color: event.color ?? COLORS.ELECTRIC_BLUE,
    }}
  >
    ALL DAY — {event.title}
  </div>
);

interface DayGroupProps {
  day: string;
  events: CalendarEvent[];
  nextEventId?: string;
}

const DayGroup: React.FC<DayGroupProps> = ({ day, events, nextEventId }) => (
  <div className="mb-1">
    <div
      className="px-3 py-1.5 font-mono text-[9px] tracking-[0.15em] text-dim-gray uppercase"
      style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}
    >
      {formatDayHeader(day)}
    </div>
    {events
      .filter((e) => !e.is_all_day)
      .map((ev) => (
        <EventRow key={ev.gcal_id} event={ev} isNext={ev.gcal_id === nextEventId} />
      ))}
  </div>
);

interface EventRowProps {
  event: CalendarEvent;
  isNext: boolean;
}

const EventRow: React.FC<EventRowProps> = ({ event, isNext }) => {
  const handleClick = () => {
    import("@tauri-apps/plugin-shell").then(({ open }) => {
      open(`https://calendar.google.com/calendar/r/eventedit/${event.gcal_id}`);
    });
  };

  return (
    <div
      className="flex gap-2.5 px-3 py-2 cursor-pointer hover:bg-white/[0.04] transition-all"
      onClick={handleClick}
      style={
        isNext
          ? {
              background: `${event.color ?? COLORS.ELECTRIC_BLUE}08`,
              borderLeft: `2px solid ${event.color ?? COLORS.ELECTRIC_BLUE}`,
            }
          : { borderLeft: "2px solid transparent" }
      }
    >
      {/* Color dot */}
      <div className="flex flex-col items-center pt-0.5">
        <span
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{
            backgroundColor: event.color ?? COLORS.ELECTRIC_BLUE,
            boxShadow: isNext ? `0 0 6px ${event.color ?? COLORS.ELECTRIC_BLUE}` : "none",
          }}
        />
        {isNext && (
          <div
            className="w-px flex-1 mt-1 opacity-30"
            style={{ background: event.color ?? COLORS.ELECTRIC_BLUE, minHeight: 8 }}
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-1">
          <span
            className={`font-sans text-[11px] leading-tight ${
              isNext ? "text-ghost-white font-medium" : "text-ghost-white/80"
            }`}
          >
            {event.title}
          </span>
          {isNext && event.minutes_until !== null && (
            <span className="font-mono text-[9px] text-electric-blue flex-shrink-0 neon-text-blue">
              {formatCountdown(event.minutes_until)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="font-mono text-[9px] text-dim-gray">
            {formatEventTime(event.start_time, event.end_time)}
          </span>
          <span className="font-mono text-[9px] text-dim-gray opacity-60">
            {formatDuration(event.start_time, event.end_time, event.is_all_day)}
          </span>
          {event.attendees_count > 0 && (
            <span className="font-mono text-[9px] text-dim-gray opacity-60">
              👥 {event.attendees_count}
            </span>
          )}
        </div>
        {event.location && (
          <p className="font-mono text-[9px] text-dim-gray opacity-50 truncate mt-0.5">
            📍 {event.location}
          </p>
        )}
      </div>
    </div>
  );
};

// ---- Helper: group events by ISO date ----
function groupEventsByDay(events: CalendarEvent[]): Record<string, CalendarEvent[]> {
  const groups: Record<string, CalendarEvent[]> = {};
  for (const ev of events) {
    const day = ev.start_time.slice(0, 10);
    if (!groups[day]) groups[day] = [];
    groups[day].push(ev);
  }
  return groups;
}
