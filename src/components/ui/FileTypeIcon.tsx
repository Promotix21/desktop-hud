import React from "react";

interface FileTypeIconProps {
  fileType: string;
  size?: number;
}

const FILE_TYPE_CONFIG: Record<string, { icon: string; color: string }> = {
  code: { icon: "⌨", color: "#0A84FF" },
  pdf: { icon: "📄", color: "#FF3B30" },
  document: { icon: "📝", color: "#007AFF" },
  spreadsheet: { icon: "📊", color: "#34C759" },
  image: { icon: "🖼", color: "#FF9F0A" },
  video: { icon: "🎬", color: "#BF5AF2" },
  archive: { icon: "📦", color: "#8E8E93" },
  file: { icon: "📁", color: "#636366" },
};

/**
 * File type icon with color — used in the Recent Files panel.
 */
export const FileTypeIcon: React.FC<FileTypeIconProps> = ({ fileType, size = 18 }) => {
  const config = FILE_TYPE_CONFIG[fileType] ?? FILE_TYPE_CONFIG["file"];

  return (
    <div
      className="flex items-center justify-center rounded flex-shrink-0"
      style={{
        width: size + 8,
        height: size + 8,
        fontSize: size,
        background: `${config.color}1A`,
        border: `1px solid ${config.color}33`,
      }}
      title={fileType}
    >
      {config.icon}
    </div>
  );
};
