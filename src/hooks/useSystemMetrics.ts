import { useEffect, useRef } from "react";
import { useSystemStore } from "@stores/systemStore";
import { useLayoutStore } from "@stores/layoutStore";
import { tauriGetSystemMetrics, tauriGetWeather } from "@lib/tauri";
import { REFRESH_INTERVALS } from "@lib/constants";

export function useSystemMetrics() {
  const { setMetrics, setWeather } = useSystemStore();
  const { isPaused } = useLayoutStore();
  const metricsTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const weatherTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const metrics = await tauriGetSystemMetrics();
        setMetrics(metrics);
      } catch (error) {
        console.error("System metrics failed:", error);
      }
    };

    const fetchWeather = async () => {
      try {
        const weather = await tauriGetWeather();
        setWeather(weather);
      } catch (error) {
        console.error("Weather fetch failed:", error);
      }
    };

    fetchMetrics();
    fetchWeather();

    if (metricsTimerRef.current) clearInterval(metricsTimerRef.current);
    if (weatherTimerRef.current) clearInterval(weatherTimerRef.current);

    if (!isPaused) {
      metricsTimerRef.current = setInterval(fetchMetrics, REFRESH_INTERVALS.SYSTEM_METRICS);
      weatherTimerRef.current = setInterval(fetchWeather, REFRESH_INTERVALS.WEATHER);
    }

    return () => {
      if (metricsTimerRef.current) clearInterval(metricsTimerRef.current);
      if (weatherTimerRef.current) clearInterval(weatherTimerRef.current);
    };
  }, [isPaused, setMetrics, setWeather]);
}
