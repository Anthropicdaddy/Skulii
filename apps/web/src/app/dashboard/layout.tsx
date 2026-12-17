import { AuthWrapper } from "@/components/auth-wrapper";
import Sidebar from "@/components/sidebar";
import { getProvisioningStatus } from "@/lib/actions/onboarding";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { provisioned } = await getProvisioningStatus();

  if (!provisioned) {
    redirect("/onboarding");
  }

  return (
    <AuthWrapper>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-y-auto bg-background">
          <main className="p-6">{children}</main>
        </div>
      </div>
    </AuthWrapper>
  );
}
