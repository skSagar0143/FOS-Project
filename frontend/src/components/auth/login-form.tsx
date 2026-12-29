"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, LockKeyhole, Mail, LoaderCircle } from "lucide-react";
import { authApi } from "@/services/auth-api";
import { useAuthStore } from "@/stores/auth-store";

const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});
type LoginValues = z.infer<typeof loginSchema>;
const fieldClass = "mt-2 h-12 w-full rounded-xl border border-border bg-background/90 px-4 text-sm font-medium text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-sm font-bold text-foreground";
const errorClass = "mt-1.5 text-xs font-semibold text-red-700 dark:text-red-300";
const submitClass = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-extrabold text-[#24110d] shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60";

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseData: unknown = error.response?.data;
    if (responseData && typeof responseData === "object") {
      const data = responseData as { message?: unknown; error?: unknown; detail?: unknown };
      for (const candidate of [data.message, data.detail, data.error]) {
        if (typeof candidate === "string" && candidate.trim()) return candidate;
      }
    }
    if (error.response?.status === 401) return "Invalid email or password.";
    if (error.code === "ERR_NETWORK") {
      return "Cannot connect to the server. Check that the backend is running and the API URL is correct.";
    }
  }
  return "Unable to sign in right now. Please try again.";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const [requestError, setRequestError] = useState("");
  const setSession = useAuthStore((state) => state.setSession);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setNotice("");
    setRequestError("");
    try {
      const response = await authApi.login({
        email: values.email.trim(),
        password: values.password,
      });
      if (!response.accessToken || !response.refreshToken || !response.user) {
        setRequestError("The server returned an incomplete login response. Please contact support.");
        return;
      }
      setSession(response);
      const requestedPath = searchParams.get("next");
      if (requestedPath?.startsWith("/") && !requestedPath.startsWith("//")) {
        router.replace(requestedPath);
      } else if (response.user.role === "SUPER_ADMIN") {
        router.replace("/admin");
      } else {
        router.replace("/");
      }
      router.refresh();
    } catch (error: unknown) {
      setRequestError(getErrorMessage(error));
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className={labelClass} htmlFor="login-email">Email address</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" className={fieldClass + " pl-11"} {...register("email")} />
        </div>
        {errors.email && <p className={errorClass}>{errors.email.message}</p>}
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <label className={labelClass} htmlFor="login-password">Password</label>
          <Link href="/auth/forgot-password" className="text-xs font-bold text-primary hover:underline">Forgot password?</Link>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" className={fieldClass + " pl-11 pr-12"} {...register("password")} />
          <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.password && <p className={errorClass}>{errors.password.message}</p>}
      </div>

      {requestError && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">{requestError}</p>}
      {notice && <p role="status" className="rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm font-semibold text-foreground">{notice}</p>}
      <button className={submitClass} type="submit" disabled={isSubmitting}>
        {isSubmitting ? <><LoaderCircle className="size-4 animate-spin" /> Signing in...</> : <>Sign in <span aria-hidden="true">→</span></>}
      </button>
      <p className="text-center text-sm font-medium text-muted-foreground">
        New to FoodOrderSystem? <Link href="/auth/register" className="font-extrabold text-primary hover:underline">Create an account</Link>
      </p>
    </form>
  );
}
