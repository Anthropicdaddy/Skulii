import { AuthWrapper } from "@/components/auth-wrapper";
import Sidebar from "@/components/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
