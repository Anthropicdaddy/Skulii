"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { Children, ReactNode, useEffect, useState } from "react";

export function AuthWrapper({
  children,
}: {
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <ClerkProvider>{Children.only(children as ReactNode[])}</ClerkProvider>
  );
}
