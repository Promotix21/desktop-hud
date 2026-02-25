import { create } from "zustand";

export interface Email {
  gmail_id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  snippet: string;
  timestamp: string;
  is_read: boolean;
  label: string;
}

interface EmailStore {
  emails: Email[];
  unreadCount: number;
  lastSync: Date | null;
  isLoading: boolean;
  isOffline: boolean;
  hasNewEmails: boolean;
  setEmails: (emails: Email[]) => void;
  setUnreadCount: (count: number) => void;
  setLastSync: (date: Date) => void;
  setLoading: (loading: boolean) => void;
  setOffline: (offline: boolean) => void;
  markNewEmailsRead: () => void;
}

export const useEmailStore = create<EmailStore>((set) => ({
  emails: [],
  unreadCount: 0,
  lastSync: null,
  isLoading: false,
  isOffline: false,
  hasNewEmails: false,

  setEmails: (emails) =>
    set((state) => ({
      emails,
      hasNewEmails: emails.length > 0 && state.emails.length > 0 &&
        emails[0]?.gmail_id !== state.emails[0]?.gmail_id,
      isOffline: false,
    })),

  setUnreadCount: (count) => set({ unreadCount: count }),
  setLastSync: (date) => set({ lastSync: date }),
  setLoading: (loading) => set({ isLoading: loading }),
  setOffline: (offline) => set({ isOffline: offline }),
  markNewEmailsRead: () => set({ hasNewEmails: false }),
}));
