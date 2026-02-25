import React, { useEffect, useRef } from "react";
import { HUDPanel } from "@components/hud/HUDPanel";
import { NeonBadge } from "@components/ui/NeonBadge";
import { LoadingSkeleton } from "@components/ui/LoadingSkeleton";
import { useEmailStore, type Email } from "@stores/emailStore";
import { useGmail } from "@hooks/useGmail";
import { formatRelativeTime, getInitials } from "@lib/formatters";
import { getAvatarColor, EMAIL_LABEL_COLORS, COLORS } from "@lib/constants";
import { staggerList } from "@lib/animations";

/**
 * Gmail Panel — displays latest 10-15 emails with real-time updates.
 * P0 feature: must have for MVP.
 */
export const GmailPanel: React.FC = () => {
  const { emails, unreadCount, isLoading, isOffline, hasNewEmails, markNewEmailsRead } = useEmailStore();
  const { refresh } = useGmail();
  const listRef = useRef<HTMLDivElement>(null);
  const prevEmailCount = useRef(0);

  // Stagger animation on new emails
  useEffect(() => {
    if (emails.length > 0 && listRef.current) {
      const items = listRef.current.querySelectorAll(".email-item");
      if (emails.length !== prevEmailCount.current) {
        staggerList(items);
        markNewEmailsRead();
      }
      prevEmailCount.current = emails.length;
    }
  }, [emails.length, markNewEmailsRead]);

  const headerRight = (
    <div className="flex items-center gap-2">
      {isOffline && (
        <span className="offline-badge">CACHED</span>
      )}
      <button
        onClick={refresh}
        className="text-dim-gray hover:text-electric-blue transition-colors font-mono text-[9px]"
        onMouseDown={(e) => e.stopPropagation()}
        title="Refresh"
      >
        ↻
      </button>
    </div>
  );

  return (
    <HUDPanel
      id="gmail"
      title="GMAIL"
      titleColor={COLORS.ELECTRIC_BLUE}
      badge={<NeonBadge count={unreadCount} color="blue" />}
      headerRight={headerRight}
      defaultWidth={340}
      defaultHeight={440}
    >
      {isLoading && emails.length === 0 ? (
        <LoadingSkeleton lines={5} />
      ) : emails.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 gap-2">
          <span className="text-dim-gray text-[11px] font-mono">No emails to display</span>
          <span className="text-dim-gray text-[9px]">Connect Google account in Settings</span>
        </div>
      ) : (
        <div ref={listRef} className="py-1">
          {emails.map((email) => (
            <EmailRow key={email.gmail_id} email={email} />
          ))}
        </div>
      )}
    </HUDPanel>
  );
};

// ---- Email row ----

interface EmailRowProps {
  email: Email;
}

const EmailRow: React.FC<EmailRowProps> = ({ email }) => {
  const labelColor = EMAIL_LABEL_COLORS[email.label.toUpperCase()] ??
    EMAIL_LABEL_COLORS["INBOX"];
  const avatarColor = getAvatarColor(email.sender_name || email.sender_email);
  const initials = getInitials(email.sender_name || email.sender_email);

  const handleClick = () => {
    // Open Gmail in browser — use Tauri shell open
    import("@tauri-apps/plugin-shell").then(({ open }) => {
      open(`https://mail.google.com/mail/u/0/#inbox/${email.gmail_id}`);
    });
  };

  return (
    <div
      className={`email-item flex gap-2 px-3 py-2.5 cursor-pointer transition-all hover:bg-white/[0.04] border-b border-white/[0.03] ${
        !email.is_read ? "unread-glow" : ""
      }`}
      onClick={handleClick}
      style={
        !email.is_read
          ? {
              borderLeft: `2px solid ${COLORS.ELECTRIC_BLUE}`,
              background: "rgba(10, 132, 255, 0.04)",
            }
          : { borderLeft: "2px solid transparent" }
      }
    >
      {/* Avatar */}
      <div
        className="avatar-circle font-mono text-[9px] font-bold flex-shrink-0"
        style={{
          background: `${avatarColor}22`,
          color: avatarColor,
          border: `1px solid ${avatarColor}44`,
        }}
      >
        {initials}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <span
            className={`font-sans text-[11px] truncate ${
              email.is_read ? "text-dim-gray" : "text-ghost-white font-medium"
            }`}
          >
            {email.sender_name || email.sender_email}
          </span>
          <span className="font-mono text-[9px] text-dim-gray flex-shrink-0">
            {formatRelativeTime(email.timestamp)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Label dot */}
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{
              backgroundColor: labelColor,
              boxShadow: `0 0 3px ${labelColor}`,
            }}
            title={email.label}
          />
          <span
            className={`font-sans text-[10px] truncate ${
              email.is_read ? "text-dim-gray" : "text-ghost-white"
            }`}
          >
            {email.subject}
          </span>
        </div>
        {email.snippet && (
          <p className="font-sans text-[9px] text-dim-gray truncate mt-0.5 opacity-70">
            {email.snippet}
          </p>
        )}
      </div>
    </div>
  );
};
