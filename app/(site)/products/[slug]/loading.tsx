import { Skeleton, SkeletonText } from "@/components/ui";

export default function StoreProductLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading product details">
      <Skeleton className="mb-6 h-4 w-56" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7"><Skeleton shape="card" className="aspect-square w-full" /></div>
        <div className="flex flex-col gap-5 lg:col-span-5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <SkeletonText lines={4} />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
