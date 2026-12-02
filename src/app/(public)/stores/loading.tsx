import { Bone, ChipRowSkeleton, SkeletonScreen } from '@/components/ui/Skeleton';

export default function StoresLoading() {
  return (
    <SkeletonScreen label="Loading storefronts" className="space-y-6 sm:space-y-8 min-w-0">
      {/* Header & search */}
      <section className="surface-card p-5 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <Bone className="h-4 w-28" />
          <Bone className="h-8 w-40" />
        </div>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <Bone className="h-6 w-40" />
            <Bone className="h-8 w-64 rounded-xl" />
            <Bone className="h-3.5 w-80 max-w-full" />
          </div>
          <Bone className="h-10 w-full lg:w-80" />
        </div>
        <div className="pt-2 border-t border-[#E7E3DA]">
          <ChipRowSkeleton count={5} />
        </div>
      </section>

      {/* Store cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="surface-card p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              <Bone className="w-12 h-12 rounded-2xl shrink-0" />
              <div className="flex-1 space-y-2">
                <Bone className="h-4 w-32" />
                <Bone className="h-5 w-40" />
              </div>
            </div>
            <div className="space-y-2">
              <Bone className="h-3 w-full" />
              <Bone className="h-3 w-4/5" />
            </div>
            <div className="space-y-2">
              <Bone className="h-3 w-44" />
              <Bone className="h-3 w-24" />
            </div>
            <div className="pt-3 border-t border-[#E7E3DA] flex gap-2">
              <Bone className="h-9 flex-1" />
              <Bone className="h-9 w-28" />
            </div>
          </div>
        ))}
      </section>
    </SkeletonScreen>
  );
}
