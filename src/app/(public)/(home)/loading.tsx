import {
  Bone,
  ChipRowSkeleton,
  FeedHeaderSkeleton,
  ListingGridSkeleton,
  SkeletonScreen,
} from '@/components/ui/Skeleton';

export default function HomeLoading() {
  return (
    <SkeletonScreen label="Loading campus finds" className="space-y-7 sm:space-y-9 min-w-0">
      {/* Bento hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-7 surface-card p-5 sm:p-8 lg:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <Bone className="h-6 w-44" />
            <div className="space-y-2.5">
              <Bone className="h-8 sm:h-10 w-11/12 rounded-xl" />
              <Bone className="h-8 sm:h-10 w-3/4 rounded-xl" />
            </div>
            <Bone className="h-4 w-2/3" />
          </div>
          <div className="space-y-4">
            <Bone className="h-12 w-full" />
            <div className="flex items-center gap-2">
              <Bone className="h-8 w-36" />
              <Bone className="h-8 w-32" />
            </div>
          </div>
        </div>

        <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-3.5">
          <Bone className="row-span-2 rounded-[28px] min-h-[340px]" />
          <Bone className="rounded-[24px] min-h-[155px]" />
          <Bone className="rounded-[24px] min-h-[155px]" />
        </div>
      </section>

      <ChipRowSkeleton count={8} />

      {/* Storefront strip */}
      <section className="space-y-3">
        <Bone className="h-5 w-40" />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <Bone key={i} className="w-40 sm:w-44 h-[118px] shrink-0 rounded-2xl" />
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <FeedHeaderSkeleton />
        <ListingGridSkeleton count={8} />
      </section>
    </SkeletonScreen>
  );
}
