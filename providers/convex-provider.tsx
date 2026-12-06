import { ConvexProvider } from "convex/react";
import { type ReactNode } from "react";

import { convex } from "@/lib/convex-client";

export function AppConvexProvider({ children }: { children: ReactNode }) {
  return <ConvexProvider client={convex}>{children}</ConvexProvider>;
}
