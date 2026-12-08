import AuthSplitLayout from "@/components/auth/auth-split-layout";
import RegisterForm from "@/components/form/register-form";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "Register",
  description: "Join as a donor, patient, hospital or volunteer.",
  path: "/register",
  noIndex: true,
});

export default function RegisterPage() {
  return (
    <AuthSplitLayout image="/auth-hero.png">
      <RegisterForm />
    </AuthSplitLayout>
  );
}
