"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useVerifyAccount } from "@/hooks";
import { getErrorMessage } from "@/utils";

export default function VerifyAccountForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const email = searchParams.get("email") || "";

  const [otp, setOtp] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);

  const { mutate: verifyCustomer, isPending } = useVerifyAccount();

  // email ছাড়া এই page এর কোনো মানে নেই
  useEffect(() => {
    if (!email) {
      router.replace("/register");
    }
  }, [email, router]);

  const handleError = (err: unknown) => {
    toast.add({
      title: "Verification failed",
      description: getErrorMessage(err),
      type: "error",
    });
  };

  const handleSubmit = () => {
    if (otp.length !== 6) {
      setIsInvalid(true);
      return;
    }

    const payload = { email, otp };

    verifyCustomer(payload, {
      onSuccess: () => {
        toast.add({
          title: "Verification successful",
          description: "Please login to continue",
          type: "success",
        });
        router.replace("/login");
      },
      onError: handleError,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Verify Account</CardTitle>
        <CardDescription>
          Enter the 6 digit OTP we sent to {email}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="otp-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleSubmit();
          }}
        >
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor="otp">OTP</FieldLabel>
            <InputOTP
              maxLength={6}
              onChange={(value) => {
                setOtp(value);
                if (isInvalid) {
                  setIsInvalid(false);
                }
              }}
              value={otp}
              autoComplete="off"
              name="otp"
              id="otp"
              pattern={REGEXP_ONLY_DIGITS}
            >
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {isInvalid && (
              <FieldError
                errors={[{ message: "Please enter the 6 digit code" }]}
              />
            )}
            <FieldDescription>
              The OTP expires in 5 minutes. If it expired,{" "}
              <Link href="/register" className="underline">
                register again
              </Link>
              .
            </FieldDescription>
          </Field>
        </form>
      </CardContent>
      <CardFooter className="gap-2">
        <Button type="submit" form="otp-form" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner /> Verifying
            </>
          ) : (
            "Verify"
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
