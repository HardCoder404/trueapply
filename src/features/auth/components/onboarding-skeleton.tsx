import { Bone, Line, Loading } from "@/components/ui/skeleton";

// A form field: its label, the box, and a line of hint when it has one.
function FieldSkeleton({
  label,
  box,
  hint,
}: {
  label: string;
  box: string;
  hint?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Line box="h-[19.25px]" className={label} />
      <Bone className={box} />
      {hint && <Line size="xs" className="w-72 max-w-full" />}
    </div>
  );
}

// The set-up form inside its card: the two role choices, then the fields a
// job seeker fills in, which is where most people land.
export function OnboardingSkeleton() {
  return (
    <Loading className="space-y-8">
      <div>
        <Line box="h-5" className="w-44" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Bone className="h-[3.625rem] rounded-2xl" />
          <Bone className="h-[3.625rem] rounded-2xl" />
        </div>
      </div>
      <div className="space-y-6">
        <FieldSkeleton label="w-20" box="h-11" />
        <FieldSkeleton label="w-40" box="h-11" hint />
        <FieldSkeleton label="w-12" box="h-11" hint />
        <div>
          <Line box="h-5" className="w-24" />
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[0, 1, 2, 3, 4].map((level) => (
              <Bone key={level} className="h-11 rounded-2xl" />
            ))}
          </div>
        </div>
        <FieldSkeleton label="w-24" box="h-11" />
        <FieldSkeleton label="w-24" box="h-20 rounded-2xl" />
        <Bone className="h-12 w-full sm:w-40" />
      </div>
    </Loading>
  );
}
