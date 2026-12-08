"use client";

import { useForm } from "@tanstack/react-form";
import { LogInIcon, MailIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthInput, {
  AUTH_BUTTON_CLASS,
  AUTH_LABEL_CLASS,
} from "@/components/common/auth-input";
import PasswordInput from "@/components/common/password-input";
import DemoLogin from "@/components/form/demo-login";
import GoogleLoginComponent from "@/components/modules/google-login/GoogleLogin";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useLogin } from "@/hooks";
import { getDashboardPath } from "@/lib/auth-redirect";
import { getErrorMessage } from "@/utils";
import { loginSchema } from "@/validation";

export default function LoginForm() {
  const router = useRouter();
  const { mutate: login, isPending } = useLogin();

  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: { onSubmit: loginSchema },
    onSubmit: ({ value }) => {
      login(
        { email: value.email.trim(), password: value.password },
        {
          onSuccess: (res) => {
            toast.add({
              title: "Login successful",
              description: "Welcome back",
              type: "success",
            });

            router.replace(getDashboardPath(res.data.role));
          },
          onError: (err) => {
            toast.add({
              title: "Login failed",
              description: getErrorMessage(err),
              type: "error",
            });
          },
        },
      );
    },
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#0b2a6b]">
          Login your account
        </h1>
        <p className="text-base text-slate-700">
          Welcome back! Please login to continue
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        <FieldGroup className="gap-4">
          <form.Field name="email">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;

              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name} className={AUTH_LABEL_CLASS}>
                    Email
                  </FieldLabel>
                  <AuthInput
                    icon={<MailIcon />}
                    id={field.name}
                    name={field.name}
                    type="email"
                    placeholder="you@example.com"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={isInvalid}
                    autoComplete="email"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>

          <form.Field name="password">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;

              return (
                <Field data-invalid={isInvalid}>
                  <div className="flex items-center justify-between">
                    <FieldLabel
                      htmlFor={field.name}
                      className={AUTH_LABEL_CLASS}
                    >
                      Password
                    </FieldLabel>
                    <Link
                      href="/forgot-password"
                      className="text-sm font-medium text-[#0b4fc4] underline-offset-4 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <PasswordInput
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={isInvalid}
                    autoComplete="current-password"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>

          <Button
            disabled={isPending}
            type="submit"
            size="lg"
            className={AUTH_BUTTON_CLASS}
          >
            {isPending ? (
              <>
                <Spinner /> Logging in
              </>
            ) : (
              <>
                <LogInIcon className="size-5" /> Login
              </>
            )}
          </Button>
        </FieldGroup>
      </form>

      <GoogleLoginComponent />

      <FieldSeparator className="text-slate-700 [&_[data-slot=field-separator-content]]:bg-white [&_[data-slot=field-separator-content]]:text-slate-700">
        Or try a demo account
      </FieldSeparator>

      <DemoLogin />

      <div className="text-center text-base text-slate-700">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#0b4fc4] underline underline-offset-4 hover:text-[#0b2a6b]"
        >
          Register
        </Link>
      </div>
    </div>
  );
}
