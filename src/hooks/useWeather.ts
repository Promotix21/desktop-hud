import { useEffect, useRef } from "react";
import { useSystemStore } from "@stores/systemStore";
import { tauriGetWeather } from "@lib/tauri";
import { REFRESH_INTERVALS } from "@lib/constants";

export function useWeather() {
  const { setWeather } = useSystemStore();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const weather = await tauriGetWeather();
        setWeather(weather);
      } catch (error) {
        console.error("Weather fetch failed:", error);
      }
    };

    fetch();
    timerRef.current = setInterval(fetch, REFRESH_INTERVALS.WEATHER);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [setWeather]);
}
