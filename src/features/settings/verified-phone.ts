import "server-only";

import { currentUser } from "@clerk/nextjs/server";

import type { SeekerProfile } from "@/features/auth/types";
import { phoneDigits } from "@/lib/phone";

// The numbers on the signed-in account that a code texted to them came back
// from. Clerk sends and checks the codes, so this asks Clerk, never the
// browser.
export async function verifiedPhones() {
  const user = await currentUser();
  return (user?.phoneNumbers ?? []).filter(
    (number) => number.verification?.status === "verified",
  );
}

// When the number being saved was proved: kept from the stored profile when
// it is the same number, otherwise looked up in Clerk. Null means nobody has
// checked it yet.
export async function phoneVerifiedAt(
  phone: string,
  stored: Pick<SeekerProfile, "phone" | "phoneVerifiedAt"> | null,
) {
  const digits = phoneDigits(phone);
  if (stored?.phone && stored.phoneVerifiedAt && phoneDigits(stored.phone) === digits)
    return stored.phoneVerifiedAt;
  const proved = (await verifiedPhones()).some((number) => number.phoneNumber === digits);
  return proved ? new Date() : null;
}
