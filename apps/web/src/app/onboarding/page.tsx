import { redirect } from "next/navigation";
import { getProvisioningStatus } from "@/lib/actions/onboarding";
import { OnboardingForm } from "./onboarding-form";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const { provisioned } = await getProvisioningStatus();

  if (provisioned) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold tracking-tight">Welcome to Skulii</h1>
          <p className="text-muted-foreground">
            Set up your school to get started. We&apos;ll create your workspace with
            the current academic year and terms.
          </p>
        </div>
        <OnboardingForm />
      </div>
    </div>
  );
}
