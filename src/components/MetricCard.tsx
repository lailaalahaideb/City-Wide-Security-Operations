import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: string;
    positive: boolean;
  };
  variant?: "default" | "critical" | "warning" | "success";
}

export default function MetricCard({ title, value, icon: Icon, trend, variant = "default" }: MetricCardProps) {
  const variantStyles = {
    default: "border-border",
    critical: "border-destructive/50 bg-destructive/5",
    warning: "border-warning/50 bg-warning/5",
    success: "border-success/50 bg-success/5",
  };

  return (
    <div className={cn("rounded-lg border bg-card p-6 transition-all hover:shadow-lg", variantStyles[variant])}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 text-3xl font-bold text-card-foreground">{value}</p>
          {trend && (
            <p className={cn("mt-2 text-sm", trend.positive ? "text-success" : "text-destructive")}>
              {trend.value}
            </p>
          )}
        </div>
        <div className={cn("rounded-lg p-3", variant === "default" ? "bg-primary/10" : "bg-background/50")}>
          <Icon className={cn("h-6 w-6", {
            "text-primary": variant === "default",
            "text-destructive": variant === "critical",
            "text-warning": variant === "warning",
            "text-success": variant === "success",
          })} />
        </div>
      </div>
    </div>
  );
}
