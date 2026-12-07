import type { ReactNode } from "react";

import { Ambient } from "@/components/decor/ambient";
import { AppHeader } from "@/components/layout/app-header";

export default function RecruiterLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Ambient />
      <AppHeader
        area="Recruiter"
        notifications="New applicants, replies to your invitations and live round results show up here as they happen."
        links={[
          { href: "/recruiter/dashboard", label: "Overview" },
          { href: "/recruiter/jobs", label: "Roles" },
          { href: "/recruiter/talent", label: "Talent" },
          { href: "/recruiter/invites", label: "Invites" },
          { href: "/recruiter/analytics", label: "Analytics" },
          { href: "/recruiter/company", label: "Company" },
        ]}
        menu={[
          { href: "/recruiter/company", label: "Company page", icon: "company" },
          { href: "/recruiter/settings", label: "Settings", icon: "settings" },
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
