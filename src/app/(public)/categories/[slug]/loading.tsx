import { Bone, ChipRowSkeleton, ListingGridSkeleton, SkeletonScreen } from '@/components/ui/Skeleton';

export default function CategoryLoading() {
  return (
    <SkeletonScreen label="Loading category" className="space-y-6 sm:space-y-7">
      <Bone className="h-4 w-32" />
      <div className="surface-card p-5 sm:p-6 flex items-center gap-3.5">
        <Bone className="w-11 h-11 rounded-xl shrink-0" />
        <div className="space-y-2">
          <Bone className="h-5 w-40" />
          <Bone className="h-3 w-56" />
        </div>
      </div>
      <ChipRowSkeleton count={8} />
      <div className="space-y-4">
        <div className="border-b border-[#E7E3DA] pb-3">
          <Bone className="h-5 w-36" />
        </div>
        <ListingGridSkeleton count={8} />
      </div>
    </SkeletonScreen>
  );
}
