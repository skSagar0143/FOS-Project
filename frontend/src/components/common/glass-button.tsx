import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type GlassButtonProps = ComponentProps<typeof Button>;

export function GlassButton({
  className,
  variant = "outline",
  ...props
}: GlassButtonProps) {
  return (
    <Button
      variant={variant}
      className={cn(
        "border-white/60 bg-white/45 shadow-sm backdrop-blur-xl hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10",
        className,
      )}
      {...props}
    />
  );
}
