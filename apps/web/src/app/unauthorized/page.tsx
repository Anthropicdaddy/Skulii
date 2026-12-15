export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center px-4">
        <h1 className="text-3xl font-bold">Unauthorized</h1>
        <p className="mt-4 text-muted-foreground">
          You don't have permission to access this page.
        </p>
        <a
          href="/dashboard"
          className="mt-6 inline-flex items-center rounded-md border border-input bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
        >
          Back to dashboard
        </a>
      </div>
    </div>
  );
}
