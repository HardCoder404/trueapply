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

// An address counts only once its owner confirmed it. Clerk's development
// instance accepts any "+clerk_test" address with a fixed code, so in
// production those never count.
export function confirmedEmail(email: string, status: string | undefined | null) {
  if (status !== "verified") return false;
  return process.env.NODE_ENV !== "production" || !email.includes("+clerk_test");
}

// Joining a company's team shows you every applicant it has, so only someone
// with a confirmed sign-in email on that company's own domain may join it.
export function mayJoinTeam(email: string, teamDomain: string | null, confirmed = true) {
  if (!confirmed) return false;
  const emailDomain = email.split("@")[1]?.toLowerCase() ?? "";
  if (!teamDomain || !emailDomain || freeMailDomains.has(emailDomain)) return false;
  return emailDomain === teamDomain;
}
