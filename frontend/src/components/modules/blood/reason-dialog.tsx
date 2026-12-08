"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

interface ReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmText: string;
  required?: boolean;
  minLength?: number;
  isLoading?: boolean;
  onConfirm: (reason: string) => void;
}

export default function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  required = true,
  minLength = 5,
  isLoading,
  onConfirm,
}: ReasonDialogProps) {
  const [reason, setReason] = useState("");
  const tooShort = required && reason.trim().length < minLength;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setReason("");
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <Textarea
          rows={4}
          maxLength={300}
          placeholder={required ? `Reason (min ${minLength} characters)` : "Reason (optional)"}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Back
          </Button>
          <Button
            variant="destructive"
            disabled={tooShort || isLoading}
            onClick={() => onConfirm(reason.trim())}
          >
            {isLoading ? <Spinner /> : null}
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
