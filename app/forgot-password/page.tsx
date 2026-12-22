import { Logo } from "@/frontend/components/ui/Logo";
import { ThemeToggle } from "@/frontend/components/ui/ThemeToggle";
import { ForgotPasswordForm } from "@/frontend/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <div className="auth-bg relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div className="mb-8">
        <Logo />
      </div>
      <ForgotPasswordForm />
    </div>
  );
}
