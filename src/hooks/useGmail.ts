import { useEffect, useRef, useCallback } from "react";
import { useEmailStore } from "@stores/emailStore";
import { useAuthStore } from "@stores/authStore";
import { useLayoutStore } from "@stores/layoutStore";
import { tauriFetchEmails, tauriGetUnreadCount, tauriGetCachedEmails } from "@lib/tauri";
import { triggerParticleScatter } from "@lib/animations";
import { REFRESH_INTERVALS } from "@lib/constants";

export function useGmail() {
  const { setEmails, setUnreadCount, setLastSync, setLoading, setOffline } = useEmailStore();
  const { isAuthenticated } = useAuthStore();
  const { isPaused } = useLayoutStore();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevCountRef = useRef(0);

  const fetchEmails = useCallback(async () => {
    if (!isAuthenticated) {
      // Load from cache for display
      try {
        const cached = await tauriGetCachedEmails();
        setEmails(cached);
        setOffline(true);
      } catch {
        // Ignore
      }
      return;
    }

    setLoading(true);
    try {
      const [emails, count] = await Promise.all([
        tauriFetchEmails(),
        tauriGetUnreadCount(),
      ]);
      setEmails(emails);
      setUnreadCount(count);
      setLastSync(new Date());
      setOffline(false);

      // Trigger particle scatter on new data
      if (count > prevCountRef.current) {
        triggerParticleScatter();
      }
      prevCountRef.current = count;
    } catch (error) {
      console.error("Gmail fetch failed:", error);
      // Fallback to cache
      try {
        const cached = await tauriGetCachedEmails();
        setEmails(cached);
        setOffline(true);
      } catch {
        // Ignore
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, setEmails, setUnreadCount, setLastSync, setLoading, setOffline]);

  useEffect(() => {
    fetchEmails();

    if (timerRef.current) clearInterval(timerRef.current);

    if (!isPaused) {
      timerRef.current = setInterval(fetchEmails, REFRESH_INTERVALS.GMAIL);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchEmails, isPaused]);

  return { refresh: fetchEmails };
}
