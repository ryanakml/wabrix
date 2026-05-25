import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
}

export function Progress({
  className,
  value = 0,
  max = 100,
  children,
  ...props
}: ProgressProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div
      className={cn("flex w-full flex-col gap-1.5", className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      {...props}
    >
      {children ? (
        React.Children.map(children, (child) => {
          if (React.isValidElement<ProgressTrackProps>(child) && child.type === ProgressTrack) {
            return React.cloneElement(child, { percentage: child.props.percentage ?? percentage });
          }
          return child;
        })
      ) : (
        <ProgressTrack percentage={percentage}>
          <ProgressIndicator />
        </ProgressTrack>
      )}
    </div>
  );
}

export function ProgressLabel({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn("font-medium text-xs text-[var(--fg-primary-90)]", className)}
      data-slot="progress-label"
      {...props}
    />
  );
}

export function ProgressValue({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn("text-xs tabular-nums text-[var(--fg-muted)] font-mono", className)}
      data-slot="progress-value"
      {...props}
    />
  );
}

export interface ProgressTrackProps extends React.HTMLAttributes<HTMLDivElement> {
  percentage?: number;
}

export function ProgressTrack({
  className,
  percentage = 0,
  children,
  ...props
}: ProgressTrackProps) {
  return (
    <div
      className={cn(
        "block h-1.5 w-full overflow-hidden rounded-full bg-[var(--app-progress-bg)]",
        className
      )}
      data-slot="progress-track"
      {...props}
    >
      {children ? (
        React.Children.map(children, (child) => {
          if (React.isValidElement<ProgressIndicatorProps>(child) && child.type === ProgressIndicator) {
            return React.cloneElement(child, { percentage: child.props.percentage ?? percentage });
          }
          return child;
        })
      ) : (
        <ProgressIndicator percentage={percentage} />
      )}
    </div>
  );
}

export interface ProgressIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  percentage?: number;
}

export function ProgressIndicator({
  className,
  percentage = 0,
  style,
  ...props
}: ProgressIndicatorProps) {
  return (
    <div
      className={cn(
        "h-full rounded-full bg-primary transition-all duration-500 ease-out",
        className
      )}
      style={{ width: `${percentage}%`, ...style }}
      data-slot="progress-indicator"
      {...props}
    />
  );
}
