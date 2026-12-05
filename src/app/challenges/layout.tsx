import type { ReactNode } from "react";

import { Ambient } from "@/components/decor/ambient";
import { AppHeader } from "@/components/layout/app-header";

export default function ChallengeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Ambient />
      <AppHeader
        area="Challenge"
        wide
        links={[
          { href: "/seeker/dashboard", label: "Overview" },
          { href: "/jobs", label: "Jobs" },
        ]}
        menu={[
          { href: "/seeker/profile", label: "Profile", icon: "profile" },
          { href: "/seeker/settings", label: "Settings", icon: "settings" },
        ]}
      />
      <main
        id="main"
        // Full width: the challenge itself is a workspace that uses the whole
        // window. Pages that read rather than work centre their own column.
        className="relative z-10 flex w-full flex-1 flex-col px-4 py-4 sm:px-6"
      >
        {children}
      </main>
    </>
  );
}
