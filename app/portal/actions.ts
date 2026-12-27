"use server";

import { signOut } from "@/app/login/actions";

export async function portalSignOut() {
  await signOut();
}
