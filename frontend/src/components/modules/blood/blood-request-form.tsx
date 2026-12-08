"use client";

import { useForm } from "@tanstack/react-form";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  BLOOD_COMPONENT_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  URGENCY_OPTIONS,
} from "@/constants";
import { useCreateBloodRequest, useGetApprovedHospitals } from "@/hooks";
import type { BloodComponent, BloodGroup, Urgency, UserRole } from "@/types";
import { getErrorMessage } from "@/utils";
import { type BloodRequestFormValues, bloodRequestSchema } from "@/validation";

const NONE = "__none__";

const defaults: BloodRequestFormValues = {
  patientName: "",
  bloodGroup: "",
  component: "WHOLE_BLOOD",
  unitsRequired: "1",
  urgency: "NORMAL",
  hospitalId: "",
  hospitalName: "",
  address: "",
  city: "",
  contactNumber: "",
  note: "",
  neededBy: "",
};

export default function BloodRequestForm({
  role,
  basePath,
}: {
  role: UserRole;
  basePath: string;
}) {
  const router = useRouter();
  const { mutate: create, isPending } = useCreateBloodRequest();
  const { data: hospitals } = useGetApprovedHospitals();
  const isHospital = role === "HOSPITAL";

  const form = useForm({
    defaultValues: defaults,
    validators: { onSubmit: bloodRequestSchema },
    onSubmit: ({ value }) => {
      const hospitalId = value.hospitalId || undefined;
      if (!isHospital && !hospitalId && (!value.hospitalName.trim() || !value.address.trim() || !value.city.trim())) {
        toast.add({
          title: "Hospital details required",
          description: "Pick an approved hospital or enter hospital name, address and city.",
          type: "error",
        });
        return;
      }

      create(
        {
          patientName: value.patientName.trim(),
          bloodGroup: value.bloodGroup as BloodGroup,
          component: value.component as BloodComponent,
          unitsRequired: Number(value.unitsRequired),
          urgency: value.urgency as Urgency,
          hospitalId,
          hospitalName: value.hospitalName.trim() || undefined,
          address: value.address.trim() || undefined,
          city: value.city.trim() || undefined,
          contactNumber: value.contactNumber.trim(),
          note: value.note.trim() || undefined,
          neededBy: new Date(value.neededBy).toISOString(),
        },
        {
          onSuccess: (res) => {
            toast.add({
              title: "Blood request created",
              description:
                res.data.status === "PENDING"
                  ? "It will be verified shortly, then donors will be notified."
                  : "Verified. Matching donors are being notified now.",
              type: "success",
            });
            router.push(`${basePath}/${res.data.id}`);
          },
          onError: (err) =>
            toast.add({
              title: "Could not create request",
              description: getErrorMessage(err),
              type: "error",
            }),
        },
      );
    },
  });

  const input = (
    name: keyof BloodRequestFormValues,
    label: string,
    opts: { type?: string; placeholder?: string; hint?: string; textarea?: boolean } = {},
  ) => (
    <form.Field name={name}>
      {(field) => {
        const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
        return (
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
            {opts.textarea ? (
              <Textarea
                id={field.name}
                rows={3}
                placeholder={opts.placeholder}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            ) : (
              <Input
                id={field.name}
                type={opts.type}
                placeholder={opts.placeholder}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={isInvalid}
              />
            )}
            {opts.hint ? <FieldDescription>{opts.hint}</FieldDescription> : null}
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
          </Field>
        );
      }}
    </form.Field>
  );

  const select = (
    name: "bloodGroup" | "component" | "urgency",
    label: string,
    options: { value: string; label: string }[],
  ) => (
    <form.Field name={name}>
      {(field) => {
        const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
        return (
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            <Select
              items={options}
              value={field.state.value || null}
              onValueChange={(v) => field.handleChange(v ?? "")}
            >
              <SelectTrigger id={name} className="w-full">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
          </Field>
        );
      }}
    </form.Field>
  );

  const hospitalOptions = [
    { value: NONE, label: "Other / not listed" },
    ...(hospitals?.data ?? []).map((h) => ({
      value: h.id,
      label: `${h.name}${h.city ? `, ${h.city}` : ""}`,
    })),
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="New blood request"
        description={
          isHospital
            ? "Requests from approved hospitals are verified automatically and donors are notified immediately."
            : "Provide accurate details. A moderator verifies the request before donors are notified."
        }
        backHref={basePath}
        backLabel="Requests"
      />
      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
          >
            <FieldGroup className="gap-4">
              {input("patientName", "Patient name")}
              <div className="grid gap-4 sm:grid-cols-2">
                {select("bloodGroup", "Blood group needed", BLOOD_GROUP_OPTIONS)}
                {select("component", "Blood component", BLOOD_COMPONENT_OPTIONS)}
                {input("unitsRequired", "Units (bags) required", { hint: "Between 1 and 10" })}
                {select("urgency", "Urgency", URGENCY_OPTIONS)}
              </div>

              {!isHospital && (
                <form.Field name="hospitalId">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor="hospitalId">Hospital</FieldLabel>
                      <Select
                        items={hospitalOptions}
                        value={field.state.value || NONE}
                        onValueChange={(v) => field.handleChange(!v || v === NONE ? "" : v)}
                      >
                        <SelectTrigger id="hospitalId" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent alignItemWithTrigger={false}>
                          {hospitalOptions.map((o) => (
                            <SelectItem key={o.value} value={o.value}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldDescription>
                        Pick a verified hospital, or fill in the details below.
                      </FieldDescription>
                    </Field>
                  )}
                </form.Field>
              )}

              <form.Subscribe selector={(s) => s.values.hospitalId}>
                {(hospitalId) =>
                  isHospital || hospitalId ? null : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">{input("hospitalName", "Hospital name")}</div>
                      {input("address", "Hospital address")}
                      {input("city", "City")}
                    </div>
                  )
                }
              </form.Subscribe>

              <div className="grid gap-4 sm:grid-cols-2">
                {input("contactNumber", "Contact number", { placeholder: "+8801XXXXXXXXX" })}
                {input("neededBy", "Needed by", { type: "datetime-local" })}
              </div>
              {input("note", "Additional note (optional)", { textarea: true })}

              <Button type="submit" disabled={isPending} className="w-fit">
                {isPending ? <Spinner /> : null}
                Submit request
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
