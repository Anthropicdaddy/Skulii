import { getSettingsAction } from "@/lib/actions/settings";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettingsAction();

  if (!settings) {
    return (
      <div className="rounded-md border bg-card p-6 text-muted-foreground">
        School settings could not be loaded.
      </div>
    );
  }

  const { organization, stats } = settings;

  const details = [
    { label: "School code", value: organization.code },
    { label: "Email", value: organization.email ?? "—" },
    { label: "Phone", value: organization.phone ?? "—" },
    { label: "Address", value: organization.address ?? "—" },
    { label: "City", value: organization.city ?? "—" },
    { label: "Country", value: organization.country ?? "Kenya" },
    { label: "Website", value: organization.website ?? "—" },
    { label: "Created", value: formatDate(organization.created_at) },
  ];

  const usage = [
    { label: "Users", value: stats.users },
    { label: "Students", value: stats.students },
    { label: "Teachers", value: stats.teachers },
    { label: "Classes", value: stats.classes },
    { label: "Subjects", value: stats.subjects },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          School profile and workspace overview
        </p>
      </div>

      <div className="rounded-md border bg-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
          <div>
            <h2 className="text-xl font-semibold">{organization.name}</h2>
            <p className="text-sm text-muted-foreground">
              School management workspace
            </p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline">{organization.subscription_plan} plan</Badge>
            <Badge variant={organization.is_active ? "secondary" : "destructive"}>
              {organization.is_active ? "Active" : "Inactive"}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {details.map((detail) => (
            <div key={detail.label}>
              <p className="text-sm text-muted-foreground">{detail.label}</p>
              <p className="font-medium">{detail.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-md border bg-card p-6 space-y-4">
        <h2 className="text-lg font-semibold">Workspace usage</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {usage.map((item) => (
            <div key={item.label} className="rounded-md border p-4">
              <p className="text-sm text-muted-foreground">{item.label}</p>
              <p className="text-2xl font-bold">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-md border bg-card p-6 space-y-3">
        <h2 className="text-lg font-semibold">Academic setup</h2>
        <p className="text-sm text-muted-foreground">
          Manage classes, streams, subjects and the academic calendar.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/setup/classes"
            className="rounded-md border px-3 py-2 text-sm hover:bg-accent"
          >
            Classes &amp; Streams
          </Link>
          <Link
            href="/setup/subjects"
            className="rounded-md border px-3 py-2 text-sm hover:bg-accent"
          >
            Subjects
          </Link>
          <Link
            href="/setup/year"
            className="rounded-md border px-3 py-2 text-sm hover:bg-accent"
          >
            Academic Year
          </Link>
        </div>
      </div>
    </div>
  );
}
