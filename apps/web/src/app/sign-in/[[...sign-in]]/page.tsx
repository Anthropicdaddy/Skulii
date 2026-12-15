import { AuthWrapper } from "@/components/auth-wrapper";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <AuthWrapper>
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <SignIn />
      </div>
    </AuthWrapper>
  );
}
