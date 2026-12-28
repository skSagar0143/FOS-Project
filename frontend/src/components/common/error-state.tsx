import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { GlassCard } from "@/components/common/glass-card";

interface ErrorStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't complete your request. Please try again.",
  action,
}: ErrorStateProps) {
  return (
    <GlassCard className="flex flex-col items-center px-6 py-10 text-center" padding="lg">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangle className="size-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </GlassCard>
  );
}
