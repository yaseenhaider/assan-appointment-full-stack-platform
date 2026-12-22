import { Suspense } from "react";
import { Logo } from "@/frontend/components/ui/Logo";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { ThemeToggle } from "@/frontend/components/ui/ThemeToggle";
import { ResetPasswordForm } from "@/frontend/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <div className="auth-bg relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div className="mb-8">
        <Logo />
      </div>
      <Suspense
        fallback={
          <div className="card flex w-full max-w-md justify-center p-12">
            <Spinner className="h-5 w-5 text-blue-600" />
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
