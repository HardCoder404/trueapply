import type { ReactNode } from "react";

import { Ambient } from "@/components/decor/ambient";
import { AppHeader } from "@/components/layout/app-header";

export default function ChallengeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Ambient />
      <AppHeader
        area="Challenge"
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
        className="relative z-10 mx-auto flex w-full max-w-[90rem] flex-1 flex-col px-5 py-8 sm:px-8 sm:py-10"
      >
        {children}
      </main>
    </>
  );
}
