import { Bone, Line, Loading } from "@/components/ui/skeleton";

// The workspace's outline while it loads, so nothing jumps when it lands:
// past chats and questions on the left, the chat with its welcome, starter
// cards and message box on the right.
export function CoachSkeleton() {
  return (
    <Loading>
      {/* On a phone the conversations fold into a bar above the chat. */}
      <Bone className="mb-4 h-12 w-full rounded-3xl lg:hidden" />

      <div className="grid h-[calc(100dvh-13rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-border bg-card shadow-soft lg:h-[calc(100dvh-17rem)] lg:min-h-[38rem] lg:grid-cols-[17.5rem_minmax(0,1fr)]">
        <div className="hidden min-h-0 flex-col border-r border-border bg-muted/30 lg:flex">
          <div className="flex-1 space-y-3 p-3">
            <Bone className="h-10 w-full" />
            <div>
              <Line size="xs" box="px-2 pb-1" className="w-12" />
              {/* One row per past chat, as tight as the real list. */}
              <ul className="space-y-0.5">
                {[0, 1, 2].map((chat) => (
                  <li key={chat} className="flex items-center gap-2.5 py-2 pl-2.5">
                    <Bone className="size-3.5 shrink-0 rounded-sm" />
                    <Line className="w-40" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="space-y-1 border-t border-border p-3">
            <Line size="xs" box="px-2" className="w-24" />
            <Line size="xs" box="px-2 pb-2" className="w-40" />
            {[0, 1, 2].map((question) => (
              <Bone key={question} className="h-9 w-full rounded-xl" />
            ))}
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4 sm:px-5">
            <Bone className="size-9 shrink-0" />
            <div>
              <Line className="w-20" />
              <Line size="xs" className="w-48" />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            <div className="mx-auto flex max-w-3xl flex-col items-center px-4 pt-10 pb-6 sm:px-6 sm:pt-16">
              <Bone className="size-16" />
              <Line size="2xl" box="mt-4" className="w-80 max-w-full" />
              <div className="mt-2 flex w-full max-w-md flex-col items-center">
                <Line className="w-full" />
                <Line className="w-4/5" />
              </div>
              <ul className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3].map((starter) => (
                  <li
                    key={starter}
                    className="flex gap-3 rounded-2xl border border-border p-4"
                  >
                    <Bone className="size-9 shrink-0 rounded-xl" />
                    <div className="flex-1">
                      <Line className="w-32" />
                      <Line box="mt-0.5" className="w-full" />
                      <Line className="w-1/3" />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="shrink-0 border-t border-border px-4 pt-3 pb-3 sm:px-5">
            <div className="mx-auto max-w-3xl">
              <Bone className="h-[3.75rem] w-full rounded-2xl" />
              <div className="mt-2 flex justify-between px-1">
                <Line size="xs" className="w-48" />
                <Line size="xs" className="w-40" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Loading>
  );
}
