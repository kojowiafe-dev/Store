import { Bone, SkeletonScreen } from '@/components/ui/Skeleton';

export default function ListingLoading() {
  return (
    <SkeletonScreen label="Loading item" className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between">
        <Bone className="h-4 w-32" />
        <Bone className="h-8 w-20" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <Bone className="aspect-[4/5] sm:aspect-square w-full rounded-[28px]" />
          <div className="flex gap-2.5">
            {Array.from({ length: 3 }, (_, i) => (
              <Bone key={i} className="w-16 h-16 rounded-2xl" />
            ))}
          </div>
        </div>

        {/* Details card */}
        <div className="lg:col-span-5 surface-card p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3.5">
            <div className="flex gap-2">
              <Bone className="h-5 w-20" />
              <Bone className="h-5 w-24" />
            </div>
            <Bone className="h-3 w-16" />
          </div>

          <div className="space-y-3">
            <Bone className="h-7 w-11/12 rounded-xl" />
            <Bone className="h-7 w-2/3 rounded-xl" />
            <Bone className="h-9 w-32 rounded-xl" />
          </div>

          <div className="space-y-2">
            <Bone className="h-3 w-24" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-3/5" />
          </div>

          <Bone className="h-12 w-full" />

          <div className="pt-2 border-t border-[#E7E3DA]">
            <Bone className="h-[70px] w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
