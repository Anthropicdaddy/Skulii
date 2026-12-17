import { WifiOff } from "lucide-react";
import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <WifiOff className="w-10 h-10 text-muted-foreground" />
      <h1 className="text-2xl font-bold">You are offline</h1>
      <p className="max-w-sm text-muted-foreground">
        Skulii needs an internet connection to load your school data. Reconnect
        and try again.
      </p>
      <Link
        href="/dashboard"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Try Again
      </Link>
    </main>
  );
}
