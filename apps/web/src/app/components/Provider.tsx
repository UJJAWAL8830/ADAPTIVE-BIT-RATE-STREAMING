"use client";

import { SessionProvider } from "next-auth/react";

// We need this wrapper to provide the session context to the entire application. This is necessary for the useSession hook to work properly in any component.
export default function Providers({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
