import React from "react";

interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

/**
 * Shimmer loading skeleton — shown while panel data is loading.
 */
export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  lines = 4,
  className = "",
}) => {
  return (
    <div className={`space-y-3 p-3 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="flex gap-2 items-start">
          <div
            className="skeleton rounded-full flex-shrink-0"
            style={{ width: 28, height: 28 }}
          />
          <div className="flex-1 space-y-2">
            <div
              className="skeleton"
              style={{ height: 10, width: `${60 + (i % 3) * 15}%` }}
            />
            <div
              className="skeleton"
              style={{ height: 8, width: `${40 + (i % 4) * 12}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
