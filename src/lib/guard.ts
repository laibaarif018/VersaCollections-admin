import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser } from "./session";
import type { User } from "@/types/api";

/**
 * The authorisation check for every dashboard page.
 *
 * Middleware only confirms a cookie exists; this asks the API who the caller
 * actually is. A signed-in customer who wanders to /products is sent back to
 * the login screen rather than shown the panel — the API would refuse their
 * writes anyway, but they should never see the surface.
 */
export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/login?error=forbidden");
  return user;
}
