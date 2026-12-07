import { CompanyMark } from "@/features/jobs/components/company-mark";
import { OrgLogo } from "@/features/settings/components/background/org-logo";
import { cn } from "@/lib/utils";

import { companyImageUrl } from "../images";

type LogoCompany = {
  id: string;
  name: string;
  domain: string | null;
  logoUpdatedAt: Date | null;
  // A logo shipped with the site, used by the landing page's example roles.
  logoSrc?: string;
};

// The logo the company uploaded; failing that, its website's icon; failing
// that, its initial on a coloured tile. Size it with className.
export function CompanyLogo({
  company,
  className,
}: {
  company: LogoCompany;
  className?: string;
}) {
  const uploaded =
    company.logoSrc ?? companyImageUrl(company.id, "logo", company.logoUpdatedAt);
  const box = cn("size-12 shrink-0 rounded-2xl", className);

  if (uploaded)
    return (
      <span
        aria-hidden
        className={cn("block overflow-hidden border border-border bg-white", box)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a same-origin image, already sized */}
        <img src={uploaded} alt="" className="size-full object-cover" />
      </span>
    );

  return (
    <OrgLogo domain={company.domain} className={box}>
      <CompanyMark name={company.name} shape="tile" className={box} />
    </OrgLogo>
  );
}
