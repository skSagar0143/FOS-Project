"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, LockKeyhole, Mail, LoaderCircle } from "lucide-react";
import { authApi } from "@/services/auth-api";
import { useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";
import { TextInput } from "@/components/form";

const loginSchema = z.object({
  identifier: z.string().trim()
    .min(1, "Enter your email address or mobile number.")
    .refine(
      (value) => z.email().safeParse(value).success || /^[6-9]\d{9}$/.test(value),
      "Enter a valid email address or 10-digit Indian mobile number.",
    ),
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
    if (error.response?.status === 401) return "Invalid email/mobile number or password.";
    if (error.code === "ERR_NETWORK") {
      return "Cannot connect to the server. Check that the backend is running and the API URL is correct.";
    }
  }
  return "Unable to sign in right now. Please try again.";
}

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const setSession = useAuthStore((state) => state.setSession);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    try {
      const response = await authApi.login({
        identifier: values.identifier.trim(),
        password: values.password,
      });
      if (!response.accessToken || !response.refreshToken || !response.user) {
        toast("error", "Login failed", "The server returned an incomplete login response.");
        return;
      }
      setSession(response);
      toast("success", "Welcome back", "You have signed in successfully.");
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      if (requestedPath?.startsWith("/") && !requestedPath.startsWith("//")) {
        router.replace(requestedPath);
      } else if (response.user.role === "SUPER_ADMIN") {
        router.replace("/admin");
      } else if (["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"].includes(response.user.role)) {
        router.replace("/kitchen");
      } else if (response.user.role === "DELIVERY_PERSON") {
        router.replace("/delivery");
      } else {
        router.replace("/");
      }
      router.refresh();
    } catch (error: unknown) {
      toast("error", "Login failed", getErrorMessage(error));
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div>
        <label className={labelClass} htmlFor="login-identifier">Email or mobile number</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <TextInput id="login-identifier" type="text" autoComplete="username" placeholder="you@example.com or 9876543210" className={fieldClass + " mt-0 pl-11"} {...register("identifier")} />
        </div>
        {errors.identifier && <p className={errorClass}>{errors.identifier.message}</p>}
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <label className={labelClass} htmlFor="login-password">Password</label>
          <Link href="/auth/forgot-password" className="text-xs font-bold text-primary hover:underline">Forgot password?</Link>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <TextInput id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" className={fieldClass + " mt-0 pl-11 pr-12"} {...register("password")} />
          <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.password && <p className={errorClass}>{errors.password.message}</p>}
      </div>

      <button className={submitClass} type="submit" disabled={isSubmitting}>
        {isSubmitting ? <><LoaderCircle className="size-4 animate-spin" /> Signing in...</> : <>Sign in <span aria-hidden="true">→</span></>}
      </button>
      <p className="text-center text-sm font-medium text-muted-foreground">
        New to FoodOrderSystem? <Link href="/auth/register" className="font-extrabold text-primary hover:underline">Create an account</Link>
      </p>
    </form>
  );
}
