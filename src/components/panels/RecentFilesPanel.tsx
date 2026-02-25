import React from "react";
import { HUDPanel } from "@components/hud/HUDPanel";
import { FileTypeIcon } from "@components/ui/FileTypeIcon";
import { LoadingSkeleton } from "@components/ui/LoadingSkeleton";
import { useFilesStore, type RecentFile } from "@stores/filesStore";
import { useRecentFiles } from "@hooks/useRecentFiles";
import { tauriTogglePinFile } from "@lib/tauri";
import { formatRelativeTime, truncatePath } from "@lib/formatters";
import { COLORS } from "@lib/constants";

/**
 * Recent Files Panel — shows 10 most recent files + pinned files.
 * P1 feature.
 */
export const RecentFilesPanel: React.FC = () => {
  const { recentFiles, isLoading, togglePin } = useFilesStore();
  const { refresh } = useRecentFiles();

  const handlePin = async (file: RecentFile) => {
    togglePin(file.file_path);
    await tauriTogglePinFile(file.file_path).catch(console.error);
  };

  const handleOpenFile = (file: RecentFile) => {
    import("@tauri-apps/plugin-shell").then(({ open }) => {
      open(file.file_path);
    });
  };

  const headerRight = (
    <button
      onClick={refresh}
      className="text-dim-gray hover:text-warm-orange transition-colors font-mono text-[9px]"
      onMouseDown={(e) => e.stopPropagation()}
      title="Refresh"
    >
      ↻
    </button>
  );

  return (
    <HUDPanel
      id="recent-files"
      title="RECENT FILES"
      titleColor={COLORS.WARM_ORANGE}
      headerRight={headerRight}
      defaultWidth={340}
      defaultHeight={240}
    >
      {isLoading && recentFiles.length === 0 ? (
        <LoadingSkeleton lines={4} />
      ) : recentFiles.length === 0 ? (
        <div className="flex items-center justify-center h-20">
          <span className="text-dim-gray text-[10px] font-mono">No recent files</span>
        </div>
      ) : (
        <div className="py-1">
          {recentFiles.map((file) => (
            <FileRow
              key={file.file_path}
              file={file}
              onOpen={() => handleOpenFile(file)}
              onPin={() => handlePin(file)}
            />
          ))}
        </div>
      )}
    </HUDPanel>
  );
};

interface FileRowProps {
  file: RecentFile;
  onOpen: () => void;
  onPin: () => void;
}

const FileRow: React.FC<FileRowProps> = ({ file, onOpen, onPin }) => {
  const [showTooltip, setShowTooltip] = React.useState(false);

  return (
    <div
      className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-white/[0.04] transition-all group border-b border-white/[0.02]"
      style={file.is_pinned ? { background: "rgba(255, 107, 53, 0.04)" } : {}}
    >
      <FileTypeIcon fileType={file.file_type} size={16} />

      <div
        className="flex-1 min-w-0"
        onClick={onOpen}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        style={{ position: "relative" }}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="font-sans text-[11px] text-ghost-white truncate leading-tight">
            {file.file_name}
          </span>
          <span className="font-mono text-[9px] text-dim-gray flex-shrink-0">
            {formatRelativeTime(file.last_accessed)}
          </span>
        </div>
        <span className="font-mono text-[9px] text-dim-gray truncate block opacity-50">
          {truncatePath(file.file_path)}
        </span>

        {/* Tooltip — full path */}
        {showTooltip && (
          <div className="hud-tooltip" style={{ whiteSpace: "normal", maxWidth: 280 }}>
            {file.file_path}
          </div>
        )}
      </div>

      {/* Pin button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onPin();
        }}
        className={`opacity-0 group-hover:opacity-100 transition-opacity text-[12px] ${
          file.is_pinned ? "text-warm-orange opacity-100" : "text-dim-gray"
        }`}
        title={file.is_pinned ? "Unpin" : "Pin to top"}
      >
        {file.is_pinned ? "📌" : "📍"}
      </button>
    </div>
  );
};
