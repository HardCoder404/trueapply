import { redirect } from "next/navigation";
import { connection } from "next/server";

import { dashboardPath, requireAccount } from "@/features/auth/queries";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const account = await requireAccount();
  redirect(dashboardPath(account.role));
}
