import type { EmailCompany } from "@/lib/email/templates";

import { companyImageUrl } from "./images";

// What an email needs to show a company: its name, the verified tick and,
// when one was uploaded, its logo.
export function emailCompany(company: {
  id: string;
  name: string;
  verified: boolean;
  logoUpdatedAt: Date | string | null;
}): EmailCompany {
  return {
    name: company.name,
    verified: company.verified,
    logoPath: companyImageUrl(
      company.id,
      "logo",
      company.logoUpdatedAt ? new Date(company.logoUpdatedAt) : null,
    ),
  };
}
