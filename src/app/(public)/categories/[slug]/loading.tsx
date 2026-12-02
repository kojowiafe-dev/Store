import {
  Bone,
  ChipRowSkeleton,
  FeedHeaderSkeleton,
  ListingGridSkeleton,
  SkeletonScreen,
} from '@/components/ui/Skeleton';

export default function CategoryLoading() {
  return (
    <SkeletonScreen label="Loading category" className="space-y-6 sm:space-y-8">
      <Bone className="h-4 w-28" />
      <div className="surface-card p-5 sm:p-7 flex items-center gap-4">
        <Bone className="w-14 h-14 rounded-2xl shrink-0" />
        <div className="space-y-2">
          <Bone className="h-3 w-32" />
          <Bone className="h-7 w-48 rounded-xl" />
          <Bone className="h-3 w-56" />
        </div>
      </div>
      <ChipRowSkeleton count={8} />
      <div className="space-y-5">
        <FeedHeaderSkeleton />
        <ListingGridSkeleton count={8} />
      </div>
    </SkeletonScreen>
  );
}
