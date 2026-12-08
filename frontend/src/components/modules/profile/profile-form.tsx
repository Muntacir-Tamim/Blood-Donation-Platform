"use client";

import { useForm } from "@tanstack/react-form";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { BLOOD_GROUP_OPTIONS, GENDER_OPTIONS } from "@/constants";
import { useUpdateMyProfile } from "@/hooks";
import type { UpdateMyProfilePayload, User, UserRole } from "@/types";
import { getErrorMessage } from "@/utils";
import { type MyProfileFormValues, myProfileSchema } from "@/validation";

type FormValues = MyProfileFormValues;
type FieldName = keyof FormValues;

const NUMERIC: FieldName[] = ["weightKg", "latitude", "longitude"];

const FIELDS_BY_ROLE: Record<UserRole, FieldName[]> = {
  DONOR: [
    "name",
    "contactNumber",
    "gender",
    "bloodGroup",
    "dateOfBirth",
    "weightKg",
    "address",
    "city",
    "area",
    "latitude",
    "longitude",
  ],
  PATIENT: ["name", "contactNumber", "gender", "bloodGroup", "address", "city"],
  HOSPITAL: [
    "name",
    "contactNumber",
    "registrationNumber",
    "address",
    "city",
    "latitude",
    "longitude",
  ],
  VOLUNTEER: [
    "name",
    "contactNumber",
    "gender",
    "address",
    "city",
    "latitude",
    "longitude",
    "bio",
  ],
  ADMIN: ["name", "contactNumber", "department"],
};

const LABELS: Record<FieldName, string> = {
  name: "Full name",
  contactNumber: "Contact number",
  gender: "Gender",
  address: "Address",
  city: "City",
  area: "Area / locality",
  bloodGroup: "Blood group",
  dateOfBirth: "Date of birth",
  weightKg: "Weight (kg)",
  latitude: "Latitude",
  longitude: "Longitude",
  registrationNumber: "Registration number",
  bio: "Short bio",
  department: "Department",
};

const HINTS: Partial<Record<FieldName, string>> = {
  latitude: "Used for nearby matching. Example: 22.3569",
  longitude: "Used for nearby matching. Example: 91.8317",
  weightKg: "Donors must weigh at least 50 kg",
};

const EMPTY: FormValues = {
  name: "",
  contactNumber: "",
  gender: "",
  address: "",
  city: "",
  area: "",
  bloodGroup: "",
  dateOfBirth: "",
  weightKg: "",
  latitude: "",
  longitude: "",
  registrationNumber: "",
  bio: "",
  department: "",
};

const str = (v: unknown) => (v == null ? "" : String(v));

function initialValues(user: User): FormValues {
  const p = (user.donor ??
    user.patient ??
    user.hospital ??
    user.volunteer ??
    user.admin ??
    {}) as Record<string, unknown>;

  const values: Record<string, string> = { ...EMPTY };
  for (const key of Object.keys(EMPTY)) {
    values[key] = key === "name" ? user.name : str(p[key]);
  }
  values.dateOfBirth = str(p.dateOfBirth).slice(0, 10);
  return values as FormValues;
}

function buildPayload(
  role: UserRole,
  initial: FormValues,
  current: FormValues,
): UpdateMyProfilePayload {
  const payload: Record<string, string | number> = {};
  for (const key of FIELDS_BY_ROLE[role]) {
    const next = current[key].trim();
    if (next === "" || next === initial[key].trim()) continue;
    payload[key] = NUMERIC.includes(key) ? Number(next) : next;
  }
  return payload;
}

function ProfileFormInner({
  user,
  initial,
}: {
  user: User;
  initial: FormValues;
}) {
  const role = user.role;
  const visible = FIELDS_BY_ROLE[role];
  const { mutate: update, isPending } = useUpdateMyProfile();

  const form = useForm({
    defaultValues: initial,
    validators: { onSubmit: myProfileSchema },
    onSubmit: ({ value }) => {
      const payload = buildPayload(role, initial, value);
      if (Object.keys(payload).length === 0) {
        toast.add({ title: "Nothing to update", type: "info" });
        return;
      }
      update(payload, {
        onSuccess: () => toast.add({ title: "Profile updated", type: "success" }),
        onError: (err) =>
          toast.add({
            title: "Could not update profile",
            description: getErrorMessage(err),
            type: "error",
          }),
      });
    },
  });

  const renderField = (name: FieldName) => (
    <form.Field key={name} name={name}>
      {(field) => {
        const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
        const label = name === "name" && role === "HOSPITAL" ? "Contact person" : LABELS[name];
        return (
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
            {name === "gender" || name === "bloodGroup" ? (
              <Select
                items={name === "gender" ? GENDER_OPTIONS : BLOOD_GROUP_OPTIONS}
                value={field.state.value || null}
                onValueChange={(v) => field.handleChange(v ?? "")}
              >
                <SelectTrigger id={field.name} className="w-full">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {(name === "gender" ? GENDER_OPTIONS : BLOOD_GROUP_OPTIONS).map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : name === "bio" ? (
              <Textarea
                id={field.name}
                rows={4}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            ) : (
              <Input
                id={field.name}
                name={field.name}
                type={name === "dateOfBirth" ? "date" : "text"}
                inputMode={NUMERIC.includes(name) ? "decimal" : undefined}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={isInvalid}
              />
            )}
            {HINTS[name] ? <FieldDescription>{HINTS[name]}</FieldDescription> : null}
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
          </Field>
        );
      }}
    </form.Field>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">{visible.map(renderField)}</div>
        <Button type="submit" disabled={isPending} className="w-fit">
          {isPending ? <Spinner /> : null}
          Save changes
        </Button>
      </FieldGroup>
    </form>
  );
}

export default function ProfileForm({ user }: { user: User }) {
  // remount when the server profile changes so the form re-initialises
  return <ProfileFormInner key={user.updatedAt} user={user} initial={initialValues(user)} />;
}
