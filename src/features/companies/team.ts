import { freeMailDomains } from "@/lib/constants";

// What someone types as a company domain, as it is stored: no scheme, no
// "www.", no path, lower case.
export function bareDomain(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
}

// Joining a company's team shows you every applicant it has, so only someone
// whose sign-in email is on that company's own domain may join it.
export function mayJoinTeam(email: string, teamDomain: string | null) {
  const emailDomain = email.split("@")[1]?.toLowerCase() ?? "";
  if (!teamDomain || !emailDomain || freeMailDomains.has(emailDomain)) return false;
  return emailDomain === teamDomain;
}
