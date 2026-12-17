import { getAcademicContextAction } from "@/lib/actions/academics";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AcademicYearPage() {
  const { academicYear, terms } = await getAcademicContextAction();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Academic Year</h1>
        <p className="text-muted-foreground">
          Current academic year and terms for your school
        </p>
      </div>

      {!academicYear ? (
        <div className="rounded-md border bg-card p-6 text-muted-foreground">
          No academic year found. Contact support to complete setup.
        </div>
      ) : (
        <>
          <div className="rounded-md border bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">
                  {academicYear.name}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {formatDate(academicYear.start_date)} –{" "}
                  {formatDate(academicYear.end_date)}
                </p>
              </div>
              <Badge>Current</Badge>
            </div>
          </div>

          <div className="rounded-md border bg-card p-6">
            <h2 className="text-lg font-semibold mb-4">Terms</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {terms.map((term) => (
                <div
                  key={term.id}
                  className="rounded-md border p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{term.name}</span>
                    {term.is_current && <Badge>Active</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(term.start_date)} –{" "}
                    {formatDate(term.end_date)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
