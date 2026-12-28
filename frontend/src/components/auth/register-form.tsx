"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, UserRound, Mail, Phone, LockKeyhole } from "lucide-react";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  email: z.email("Enter a valid email address."),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  password: z.string().min(8, "Password must contain at least 8 characters."),
  confirmPassword: z.string().min(1, "Please confirm your password."),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});
type RegisterValues = z.infer<typeof registerSchema>;
const fieldClass = "mt-2 h-12 w-full rounded-xl border border-border bg-background/90 px-4 text-sm font-medium text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-sm font-bold text-foreground";
const errorClass = "mt-1.5 text-xs font-semibold text-red-700 dark:text-red-300";
const submitClass = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-extrabold text-[#24110d] shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60";

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", phone: "", password: "", confirmPassword: "" },
  });

  function onSubmit(_values: RegisterValues) {
    setNotice("Your details are valid. Registration API connection is the next integration step.");
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className={labelClass} htmlFor="register-name">Full name</label>
        <div className="relative"><UserRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input id="register-name" autoComplete="name" placeholder="Your full name" className={fieldClass + " pl-11"} {...register("fullName")} /></div>
        {errors.fullName && <p className={errorClass}>{errors.fullName.message}</p>}
      </div>
      <div>
        <label className={labelClass} htmlFor="register-email">Email address</label>
        <div className="relative"><Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" className={fieldClass + " pl-11"} {...register("email")} /></div>
        {errors.email && <p className={errorClass}>{errors.email.message}</p>}
      </div>
      <div>
        <label className={labelClass} htmlFor="register-phone">Mobile number</label>
        <div className="relative"><Phone className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input id="register-phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" className={fieldClass + " pl-11"} {...register("phone")} /></div>
        {errors.phone && <p className={errorClass}>{errors.phone.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="register-password">Password</label>
          <div className="relative"><LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="At least 8 characters" className={fieldClass + " pl-11"} {...register("password")} /></div>
          {errors.password && <p className={errorClass}>{errors.password.message}</p>}
        </div>
        <div>
          <label className={labelClass} htmlFor="register-confirm">Confirm password</label>
          <div className="relative"><LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input id="register-confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Repeat password" className={fieldClass + " pl-11"} {...register("confirmPassword")} /></div>
          {errors.confirmPassword && <p className={errorClass}>{errors.confirmPassword.message}</p>}
        </div>
      </div>
      <button type="button" onClick={() => setShowPassword((value) => !value)} className="text-xs font-bold text-primary hover:underline">{showPassword ? "Hide passwords" : "Show passwords"}</button>
      {notice && <p role="status" className="rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm font-semibold text-foreground">{notice}</p>}
      <button className={submitClass} type="submit" disabled={isSubmitting}>Create account <span aria-hidden="true">→</span></button>
      <p className="text-center text-sm font-medium text-muted-foreground">Already have an account? <Link href="/auth/login" className="font-extrabold text-primary hover:underline">Sign in</Link></p>
      <p className="text-center text-xs leading-5 text-muted-foreground">By creating an account, you agree to our <Link href="/terms" className="font-bold text-foreground underline underline-offset-2">Terms</Link> and <Link href="/privacy" className="font-bold text-foreground underline underline-offset-2">Privacy Policy</Link>.</p>
    </form>
  );
}
