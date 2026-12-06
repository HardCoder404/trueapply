import { Bone, Line, Loading } from "@/components/ui/skeleton";

// A section heading of the CV: small capitals, then the section's lines.
function SectionSkeleton({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-8">
      <Line size="xs" className={title} />
      <div className="mt-3">{children}</div>
    </div>
  );
}

// The printable CV while it loads: the buttons, the name block, the table of
// verified skills, then the plain sections that follow.
export function CvSkeleton() {
  return (
    <Loading className="mx-auto w-full max-w-3xl">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div className="w-full max-w-md">
          <Line className="w-full" />
          <Line className="w-1/2" />
        </div>
        <div className="flex gap-2">
          <Bone className="h-11 w-24" />
          <Bone className="h-11 w-48" />
        </div>
      </div>

      <div className="border-b border-border pb-6">
        <Line size="3xl" box="sm:h-10" className="w-64" />
        <Line size="lg" box="mt-1" className="w-56" />
        <Line box="mt-3" className="w-full max-w-xl" />
      </div>

      <SectionSkeleton title="w-28">
        <ul className="divide-y divide-border">
          {[0, 1, 2, 3, 4].map((row) => (
            <li key={row} className="flex items-center justify-between gap-4 py-2.5">
              <Line className="w-24" />
              <span className="flex gap-16">
                <Line className="w-14" />
                <Line className="w-20" />
              </span>
            </li>
          ))}
        </ul>
        <Line size="xs" box="mt-3 h-[19.5px]" className="w-full" />
        <Line size="xs" box="h-[19.5px]" className="w-1/3" />
      </SectionSkeleton>

      <SectionSkeleton title="w-24">
        <Line box="h-[22.75px]" className="w-64" />
      </SectionSkeleton>

      <SectionSkeleton title="w-16">
        <Line box="h-[24.375px]" className="w-full" />
        <Line box="h-[24.375px]" className="w-1/3" />
      </SectionSkeleton>

      <SectionSkeleton title="w-44">
        <ul className="space-y-4">
          {[0, 1].map((job) => (
            <li key={job}>
              <span className="flex justify-between gap-4">
                <Line className="w-72" />
                <Line className="w-36" />
              </span>
              <Line className="w-56" />
              <Line box="mt-1 h-[22.75px]" className="w-full" />
              <Line box="h-[22.75px]" className="w-1/4" />
            </li>
          ))}
        </ul>
      </SectionSkeleton>
    </Loading>
  );
}
