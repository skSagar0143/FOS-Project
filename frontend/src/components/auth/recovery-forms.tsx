"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { TextInput } from "@/components/form";

const forgotSchema = z.object({ email: z.email("Enter a valid email address.") });
const resetSchema = z.object({
  token: z.string().trim().min(1, "Reset token is required."),
  password: z.string().min(8, "Password must contain at least 8 characters."),
  confirmPassword: z.string().min(1, "Please confirm your password."),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});
type ForgotValues = z.infer<typeof forgotSchema>;
type ResetValues = z.infer<typeof resetSchema>;
const fieldClass = "mt-2 h-12 w-full rounded-xl border border-border bg-background/90 px-4 text-sm font-medium text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-sm font-bold text-foreground";
const errorClass = "mt-1.5 text-xs font-semibold text-red-700 dark:text-red-300";
const submitClass = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-extrabold text-[#24110d] shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60";

export function ForgotPasswordForm() {
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) });
  function onSubmit(_values: ForgotValues) {
    setNotice("Email is valid. Password recovery API connection is the next integration step.");
  }
  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className={labelClass} htmlFor="forgot-email">Email address</label>
        <div className="relative"><Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><TextInput id="forgot-email" type="email" autoComplete="email" placeholder="you@example.com" className={fieldClass + " mt-0 pl-11"} {...register("email")} /></div>
        {errors.email && <p className={errorClass}>{errors.email.message}</p>}
      </div>
      {notice && <p role="status" className="rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm font-semibold text-foreground">{notice}</p>}
      <button type="submit" className={submitClass} disabled={isSubmitting}>Send reset instructions <span aria-hidden="true">→</span></button>
      <Link href="/auth/login" className="flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Back to sign in</Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetValues>({ resolver: zodResolver(resetSchema) });
  function onSubmit(_values: ResetValues) {
    setNotice("Your new password is valid. Reset password API connection is the next integration step.");
  }
  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className={labelClass} htmlFor="reset-token">Reset token</label>
        <div className="relative"><KeyRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><TextInput id="reset-token" placeholder="Paste the token from your email" className={fieldClass + " mt-0 pl-11"} {...register("token")} /></div>
        {errors.token && <p className={errorClass}>{errors.token.message}</p>}
      </div>
      <div>
        <label className={labelClass} htmlFor="reset-password">New password</label>
        <TextInput id="reset-password" type="password" autoComplete="new-password" placeholder="At least 8 characters" className={fieldClass + " mt-0"} {...register("password")} />
        {errors.password && <p className={errorClass}>{errors.password.message}</p>}
      </div>
      <div>
        <label className={labelClass} htmlFor="reset-confirm">Confirm new password</label>
        <input id="reset-confirm" type="password" autoComplete="new-password" placeholder="Repeat new password" className={fieldClass} {...register("confirmPassword")} />
        {errors.confirmPassword && <p className={errorClass}>{errors.confirmPassword.message}</p>}
      </div>
      {notice && <p role="status" className="rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm font-semibold text-foreground">{notice}</p>}
      <button type="submit" className={submitClass} disabled={isSubmitting}>Update password <span aria-hidden="true">→</span></button>
      <Link href="/auth/login" className="flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Back to sign in</Link>
    </form>
  );
}
