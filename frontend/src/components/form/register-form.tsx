"use client";

import { useForm } from "@tanstack/react-form";
import type { ReactNode } from "react";
import {
  BuildingIcon,
  CalendarIcon,
  HashIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
  WeightIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthInput, {
  AUTH_BUTTON_CLASS,
  AUTH_LABEL_CLASS,
} from "@/components/common/auth-input";
import PasswordInput from "@/components/common/password-input";
import GoogleLoginComponent from "@/components/modules/google-login/GoogleLogin";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { BLOOD_GROUP_OPTIONS, REGISTRATION_ROLES } from "@/constants";
import { useRegistration } from "@/hooks";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/utils";
import { type RegistrationFormValues, registrationSchema } from "@/validation";

const defaultValues: RegistrationFormValues = {
  role: "DONOR",
  name: "",
  email: "",
  contactNumber: "",
  city: "",
  address: "",
  bloodGroup: "",
  dateOfBirth: "",
  weightKg: "",
  registrationNumber: "",
  password: "",
  confirmPassword: "",
};

export function RegisterForm() {
  const router = useRouter();
  const { mutate: register, isPending } = useRegistration();

  const form = useForm({
    defaultValues,
    validators: { onSubmit: registrationSchema },
    onSubmit: ({ value }) => {
      const email = value.email.trim();
      const profile: Record<string, string | number> = {};
      const put = (k: string, v: string | number) => {
        if (v !== "") profile[k] = v;
      };
      put("contactNumber", value.contactNumber.trim());
      put("city", value.city.trim());
      put("address", value.address.trim());
      if (value.role === "DONOR") {
        put("bloodGroup", value.bloodGroup);
        put("dateOfBirth", value.dateOfBirth);
        put("weightKg", Number(value.weightKg));
      }
      if (value.role === "HOSPITAL") {
        put("registrationNumber", value.registrationNumber.trim());
        put("hospitalName", value.name.trim());
      }

      register(
        {
          name: value.name.trim(),
          email,
          password: value.password,
          role: value.role,
          profile,
        },
        {
          onSuccess: () => {
            toast.add({
              title: "Registration successful",
              description: "We sent an OTP to your email. Please verify",
              type: "success",
            });
            router.push(
              `/register/verify-account?${new URLSearchParams({ email })}`,
            );
          },
          onError: (err) =>
            toast.add({
              title: "Registration failed",
              description: getErrorMessage(err),
              type: "error",
            }),
        },
      );
    },
  });

  const text = (
    name: keyof RegistrationFormValues,
    label: string,
    opts: {
      type?: string;
      placeholder?: string;
      autoComplete?: string;
      icon?: ReactNode;
    } = {},
  ) => (
    <form.Field name={name}>
      {(field) => {
        const isInvalid =
          field.state.meta.isTouched && !field.state.meta.isValid;
        return (
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name} className={AUTH_LABEL_CLASS}>
              {label}
            </FieldLabel>
            <AuthInput
              icon={opts.icon}
              id={field.name}
              name={field.name}
              type={opts.type}
              placeholder={opts.placeholder}
              autoComplete={opts.autoComplete}
              value={String(field.state.value)}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value as never)}
              aria-invalid={isInvalid}
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
          </Field>
        );
      }}
    </form.Field>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#0b2a6b]">
          Create your account
        </h1>
        <p className="text-base text-slate-700">
          Join as a donor, patient, hospital or volunteer.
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
          <form.Field name="role">
            {(field) => (
              <div className="grid grid-cols-2 gap-2">
                {REGISTRATION_ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => field.handleChange(r.value)}
                    className={cn(
                      "rounded-xl border bg-white p-3 text-left text-sm shadow-sm transition",
                      field.state.value === r.value
                        ? "border-[#0b4fc4] bg-[#0b4fc4]/5 ring-2 ring-[#0b4fc4]/20"
                        : "border-slate-200 hover:border-[#0b4fc4]/40 hover:shadow-md",
                    )}
                  >
                    <span className="block font-semibold text-[#0b2a6b]">
                      {r.label}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {r.description}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </form.Field>

          <form.Subscribe selector={(s) => s.values.role}>
            {(role) => (
              <>
                {text(
                  "name",
                  role === "HOSPITAL" ? "Hospital name" : "Full name",
                  {
                    autoComplete: "name",
                    placeholder:
                      role === "HOSPITAL"
                        ? "Enter hospital name"
                        : "Enter your full name",
                    icon: role === "HOSPITAL" ? <BuildingIcon /> : <UserIcon />,
                  },
                )}
                {text("email", "Email", {
                  type: "email",
                  autoComplete: "email",
                  placeholder: "you@example.com",
                  icon: <MailIcon />,
                })}
                {text("contactNumber", "Phone number (optional)", {
                  placeholder: "01XXXXXXXXX",
                  icon: <PhoneIcon />,
                })}

                {role === "DONOR" && (
                  <>
                    <form.Field name="bloodGroup">
                      {(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel
                              htmlFor="bloodGroup"
                              className={AUTH_LABEL_CLASS}
                            >
                              Blood group
                            </FieldLabel>
                            <Select
                              items={BLOOD_GROUP_OPTIONS}
                              value={field.state.value || null}
                              onValueChange={(v) => field.handleChange(v ?? "")}
                            >
                              <SelectTrigger
                                id="bloodGroup"
                                className="h-12 w-full rounded-xl border-slate-200 bg-white px-3.5 text-base shadow-sm"
                              >
                                <SelectValue placeholder="Select blood group" />
                              </SelectTrigger>
                              <SelectContent alignItemWithTrigger={false}>
                                {BLOOD_GROUP_OPTIONS.map((o) => (
                                  <SelectItem key={o.value} value={o.value}>
                                    {o.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    </form.Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {text("dateOfBirth", "Date of birth", {
                        type: "date",
                        icon: <CalendarIcon />,
                      })}
                      {text("weightKg", "Weight (kg)", {
                        placeholder: "e.g. 62",
                        icon: <WeightIcon />,
                      })}
                    </div>
                  </>
                )}

                {role === "HOSPITAL" &&
                  text("registrationNumber", "Hospital registration number", {
                    placeholder: "Registration number",
                    icon: <HashIcon />,
                  })}

                {(role === "DONOR" ||
                  role === "HOSPITAL" ||
                  role === "PATIENT" ||
                  role === "VOLUNTEER") &&
                  text(
                    "city",
                    role === "DONOR" || role === "HOSPITAL"
                      ? "City"
                      : "City (optional)",
                    {
                      placeholder: "Your city",
                      icon: <MapPinIcon />,
                    },
                  )}
                {role === "HOSPITAL" &&
                  text("address", "Address", {
                    placeholder: "Hospital address",
                    icon: <MapPinIcon />,
                  })}

                {role === "HOSPITAL" && (
                  <p className="rounded-xl bg-[#eef3fd] p-3 text-xs text-[#0b2a6b]">
                    Hospital accounts are reviewed by an administrator. You can
                    sign in right away, but you can post verified requests only
                    after approval.
                  </p>
                )}
              </>
            )}
          </form.Subscribe>

          <form.Field name="password">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor="password" className={AUTH_LABEL_CLASS}>
                    Password
                  </FieldLabel>
                  <PasswordInput
                    id="password"
                    name="password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    autoComplete="new-password"
                    placeholder="Create a password"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>

          <form.Field name="confirmPassword">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel
                    htmlFor="confirmPassword"
                    className={AUTH_LABEL_CLASS}
                  >
                    Confirm password
                  </FieldLabel>
                  <PasswordInput
                    id="confirmPassword"
                    name="confirmPassword"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>

          <Button
            type="submit"
            size="lg"
            disabled={isPending}
            className={AUTH_BUTTON_CLASS}
          >
            {isPending ? <Spinner /> : null}
            Create account
          </Button>
        </FieldGroup>
      </form>

      <GoogleLoginComponent />

      <div className="text-center text-base text-slate-700">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#0b4fc4] underline underline-offset-4 hover:text-[#0b2a6b]"
        >
          Login
        </Link>
      </div>
    </div>
  );
}

export default RegisterForm;
