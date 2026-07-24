interface SkeletonProps {
  count?: number;
  height?: number;
  width?: string;
}

export function Skeleton({ count = 1, height = 20, width = "100%" }: SkeletonProps) {
  return (
    <div className="skeleton-list">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="skeleton"
          style={{ height: `${height}px`, width }}
        />
      ))}
    </div>
  );
}
