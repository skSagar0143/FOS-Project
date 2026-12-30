"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { TextInput } from "@/components/form";
import { authApi } from "@/services/auth-api";
import { useToast } from "@/providers/toast-provider";

const identifierSchema = z.string().trim().min(1, "Enter your email or mobile number.").refine(
  (value) => z.email().safeParse(value).success || /^[6-9]\d{9}$/.test(value),
  "Enter a valid email address or 10-digit Indian mobile number.",
);
const forgotSchema = z.object({ identifier: identifierSchema });
const resetSchema = z.object({
  identifier: identifierSchema,
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit OTP."),
  newPassword: z.string().min(8, "Password must contain at least 8 characters."),
  confirmPassword: z.string().min(1, "Please confirm your password."),
}).refine((values) => values.newPassword === values.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});
type ForgotValues = z.infer<typeof forgotSchema>;
type ResetValues = z.infer<typeof resetSchema>;
const fieldClass = "mt-2 h-12 w-full rounded-xl border border-border bg-background/90 px-4 text-sm font-medium text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-sm font-bold text-foreground";
const errorClass = "mt-1.5 text-xs font-semibold text-red-700 dark:text-red-300";
const submitClass = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-extrabold text-[#24110d] shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60";

function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; detail?: string; error?: string } | undefined;
    return data?.message || data?.detail || data?.error || error.message || "Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function ForgotPasswordForm() {
  const [notice, setNotice] = useState("");
  const { toast } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
  });

  async function onSubmit(values: ForgotValues) {
    try {
      const response = await authApi.forgotPassword<{ message?: string }>({ identifier: values.identifier.trim() });
      setNotice(response.message || "If the account exists, password reset instructions have been sent.");
    } catch (error) {
      toast("error", "Could not request password reset", errorMessage(error));
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className={labelClass} htmlFor="forgot-identifier">Email or mobile number</label>
        <div className="relative"><Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><TextInput id="forgot-identifier" autoComplete="username" placeholder="you@example.com or 9876543210" className={fieldClass + " mt-0 pl-11"} {...register("identifier")} /></div>
        {errors.identifier && <p className={errorClass}>{errors.identifier.message}</p>}
      </div>
      {notice && <p role="status" className="rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm font-semibold text-foreground">{notice}</p>}
      <button type="submit" className={submitClass} disabled={isSubmitting}>{isSubmitting ? "Sending..." : "Send reset instructions"} <span aria-hidden="true">→</span></button>
      <Link href="/auth/login" className="flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Back to sign in</Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const { toast } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
  });

  async function onSubmit(values: ResetValues) {
    try {
      const response = await authApi.resetPassword<{ message?: string }>({
        identifier: values.identifier.trim(),
        otp: values.otp.trim(),
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      toast("success", "Password reset", response.message || "Your password has been reset. Please sign in.");
      router.replace("/auth/login?passwordReset=1");
    } catch (error) {
      toast("error", "Could not reset password", errorMessage(error));
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className={labelClass} htmlFor="reset-identifier">Email or mobile number</label>
        <TextInput id="reset-identifier" autoComplete="username" placeholder="you@example.com or 9876543210" className={fieldClass + " mt-0"} {...register("identifier")} />
        {errors.identifier && <p className={errorClass}>{errors.identifier.message}</p>}
      </div>
      <div>
        <label className={labelClass} htmlFor="reset-otp">6-digit OTP</label>
        <div className="relative"><KeyRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><TextInput id="reset-otp" inputMode="numeric" maxLength={6} placeholder="Enter OTP" className={fieldClass + " mt-0 pl-11"} {...register("otp")} /></div>
        {errors.otp && <p className={errorClass}>{errors.otp.message}</p>}
      </div>
      <div>
        <label className={labelClass} htmlFor="reset-password">New password</label>
        <TextInput id="reset-password" type="password" autoComplete="new-password" placeholder="At least 8 characters" className={fieldClass + " mt-0"} {...register("newPassword")} />
        {errors.newPassword && <p className={errorClass}>{errors.newPassword.message}</p>}
      </div>
      <div>
        <label className={labelClass} htmlFor="reset-confirm">Confirm new password</label>
        <TextInput id="reset-confirm" type="password" autoComplete="new-password" placeholder="Repeat new password" className={fieldClass + " mt-0"} {...register("confirmPassword")} />
        {errors.confirmPassword && <p className={errorClass}>{errors.confirmPassword.message}</p>}
      </div>
      <button type="submit" className={submitClass} disabled={isSubmitting}>{isSubmitting ? "Updating..." : "Update password"} <span aria-hidden="true">→</span></button>
      <Link href="/auth/login" className="flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Back to sign in</Link>
    </form>
  );
}
