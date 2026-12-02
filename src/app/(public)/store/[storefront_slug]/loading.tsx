import { Bone, ListingGridSkeleton, SkeletonScreen } from '@/components/ui/Skeleton';

export default function StorefrontLoading() {
  return (
    <SkeletonScreen label="Loading storefront" className="space-y-7">
      <Bone className="h-4 w-36" />

      {/* Cover + identity */}
      <div className="surface-card overflow-hidden">
        <div className="h-24 sm:h-32 hero-mesh opacity-90" />
        <div className="px-5 pb-6 sm:px-8 sm:pb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="-mt-10 sm:-mt-12 w-20 h-20 sm:w-24 sm:h-24 rounded-2xl ring-4 ring-white overflow-hidden shrink-0 bg-white">
              <Bone className="w-full h-full rounded-none" />
            </div>
            <div className="space-y-2.5 pt-1">
              <Bone className="h-7 w-52 rounded-xl" />
              <Bone className="h-3.5 w-64" />
              <Bone className="h-3.5 w-48" />
            </div>
          </div>
          <div className="flex gap-2">
            <Bone className="h-10 flex-1 sm:w-24" />
            <Bone className="h-10 flex-1 sm:w-40" />
          </div>
        </div>
      </div>

      {/* Catalog */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
          <Bone className="h-6 w-44" />
          <Bone className="h-3.5 w-28" />
        </div>
        <ListingGridSkeleton count={8} />
      </div>
    </SkeletonScreen>
  );
}
