import { AuthWrapper } from "@/components/auth-wrapper";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <AuthWrapper>
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <SignUp />
      </div>
    </AuthWrapper>
  );
}
