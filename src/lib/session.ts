import "server-only";
import { api } from "./api";
import type { User } from "@/types/api";

/**
 * Resolves the signed-in user from the forwarded auth cookie, or null.
 * A 401 here is the normal anonymous case, not an error worth surfacing.
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    return await api.get<User>("/auth/me");
  } catch {
    return null;
  }
}
