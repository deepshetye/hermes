import { useSession } from "@/contexts/session-context";

export function useAuth() {
  return useSession();
}
