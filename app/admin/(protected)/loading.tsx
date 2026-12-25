import { Skeleton, SkeletonText } from "@/components/ui";

export default function AdminLoading() {
  return (
    <div
      className="max-w-2xl rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-soft)]"
      aria-busy="true"
      aria-label="Loading admin page"
    >
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-6 w-16" />
      </div>
      <Skeleton className="mt-4 h-7 w-2/3" />
      <SkeletonText lines={3} className="mt-4" />
    </div>
  );
}
