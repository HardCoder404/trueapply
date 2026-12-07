import type { ReactNode } from "react";

import { Ambient } from "@/components/decor/ambient";
import { AppHeader } from "@/components/layout/app-header";

export default function SeekerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Ambient />
      <AppHeader
        area="Seeker"
        notifications="Stage changes, interview invitations, live rounds and your scores show up here as they happen."
        links={[
          { href: "/seeker/dashboard", label: "Overview" },
          { href: "/jobs", label: "Jobs" },
          { href: "/seeker/applications", label: "Applications" },
          { href: "/seeker/invites", label: "Invites" },
          { href: "/seeker/coach", label: "Coach" },
          { href: "/seeker/insights", label: "Insights" },
          { href: "/seeker/profile", label: "Profile" },
        ]}
        menu={[
          { href: "/seeker/profile", label: "Profile", icon: "profile" },
          { href: "/seeker/settings", label: "Settings", icon: "settings" },
        ]}
      />
      <main
        id="main"
        className="relative z-10 mx-auto flex w-full max-w-[90rem] flex-1 flex-col px-5 py-10 sm:px-8"
      >
        {children}
      </main>
    </>
  );
}
