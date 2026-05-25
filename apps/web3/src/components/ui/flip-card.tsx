"use client"

import * as React from "react"
import { type HTMLMotionProps, motion } from "motion/react"

import { cn } from "@/lib/utils"

const TRANSITION_CONFIG = {
  duration: 0.7,
  ease: [0.4, 0.2, 0.2, 1],
} as const

const TRANSFORM_STYLES: React.CSSProperties = {
  transformStyle: "preserve-3d",
  perspective: "1200px",
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
}

type FlipDirection = "horizontal" | "vertical"

export interface FlipCardProps extends React.HTMLAttributes<HTMLDivElement> {
  flipDirection?: FlipDirection
  initialFlipped?: boolean
  isFlipped?: boolean
  onFlip?: (isFlipped: boolean) => void
  disabled?: boolean
  trigger?: "hover" | "click" | "manual"
}

interface FlipCardContextValue {
  isFlipped: boolean
  flipDirection: FlipDirection
  disabled?: boolean
  toggleFlip: () => void
}

const FlipCardContext = React.createContext<FlipCardContextValue | undefined>(
  undefined
)

export function useFlipCardContext() {
  const context = React.useContext(FlipCardContext)
  if (!context) {
    throw new Error("useFlipCardContext must be used within a FlipCard")
  }
  return context
}

const FlipCard = React.memo(
  React.forwardRef<HTMLDivElement, FlipCardProps>(
    (
      {
        className,
        flipDirection = "horizontal",
        initialFlipped = false,
        isFlipped: controlledIsFlipped,
        onFlip,
        disabled,
        trigger = "manual",
        onClick,
        onMouseEnter,
        onMouseLeave,
        ...props
      },
      ref
    ) => {
      const [internalFlipped, setInternalFlipped] = React.useState(initialFlipped)
      const isControlled = controlledIsFlipped !== undefined
      const isFlipped = isControlled ? controlledIsFlipped : internalFlipped

      const toggleFlip = React.useCallback(() => {
        if (!disabled) {
          const next = !isFlipped
          if (!isControlled) setInternalFlipped(next)
          onFlip?.(next)
        }
      }, [disabled, isFlipped, isControlled, onFlip])

      const handleMouseEnter = React.useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
          onMouseEnter?.(e)
          if (!disabled && trigger === "hover") {
            if (!isControlled) setInternalFlipped(true)
            onFlip?.(true)
          }
        },
        [disabled, trigger, isControlled, onFlip, onMouseEnter]
      )

      const handleMouseLeave = React.useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
          onMouseLeave?.(e)
          if (!disabled && trigger === "hover") {
            if (!isControlled) setInternalFlipped(false)
            onFlip?.(false)
          }
        },
        [disabled, trigger, isControlled, onFlip, onMouseLeave]
      )

      const handleClick = React.useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
          onClick?.(e)
          if (!disabled && trigger === "click") {
            toggleFlip()
          }
        },
        [disabled, trigger, toggleFlip, onClick]
      )

      const contextValue = React.useMemo(
        () => ({ isFlipped, flipDirection, disabled, toggleFlip }),
        [isFlipped, flipDirection, disabled, toggleFlip]
      )

      return (
        <FlipCardContext.Provider value={contextValue}>
          <div
            ref={ref}
            className={cn(
              "relative border-none bg-none shadow-none",
              disabled && "pointer-events-none",
              className
            )}
            style={{
              ...TRANSFORM_STYLES,
              ...props.style,
            }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={handleClick}
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-pressed={isFlipped}
            {...props}
          />
        </FlipCardContext.Provider>
      )
    }
  )
)
FlipCard.displayName = "FlipCard"

const FlipCardFront = React.memo(
  React.forwardRef<HTMLDivElement, HTMLMotionProps<"div">>(
    ({ className, ...props }, ref) => {
      const { isFlipped, flipDirection } = useFlipCardContext()

      const rotation = React.useMemo(() => {
        if (!isFlipped) return { rotateX: 0, rotateY: 0 }
        return flipDirection === "horizontal"
          ? { rotateY: -180, rotateX: 0 }
          : { rotateX: -180, rotateY: 0 }
      }, [isFlipped, flipDirection])

      return (
        <motion.div
          ref={ref}
          className={cn(
            "absolute inset-0 z-20 size-full overflow-hidden",
            className
          )}
          initial={false}
          animate={rotation}
          transition={TRANSITION_CONFIG}
          style={{
            ...TRANSFORM_STYLES,
            ...props.style,
          }}
          {...props}
        />
      )
    }
  )
)
FlipCardFront.displayName = "FlipCardFront"

const FlipCardBack = React.memo(
  React.forwardRef<HTMLDivElement, HTMLMotionProps<"div">>(
    ({ className, ...props }, ref) => {
      const { isFlipped, flipDirection } = useFlipCardContext()

      const rotation = React.useMemo(() => {
        if (isFlipped) return { rotateX: 0, rotateY: 0 }
        return flipDirection === "horizontal"
          ? { rotateY: 180, rotateX: 0 }
          : { rotateX: 180, rotateY: 0 }
      }, [isFlipped, flipDirection])

      return (
        <motion.div
          ref={ref}
          className={cn("absolute inset-0 z-10 size-full overflow-hidden", className)}
          initial={false}
          animate={rotation}
          transition={TRANSITION_CONFIG}
          style={{
            ...TRANSFORM_STYLES,
            ...props.style,
          }}
          {...props}
        />
      )
    }
  )
)
FlipCardBack.displayName = "FlipCardBack"

export { FlipCard, FlipCardFront, FlipCardBack }
