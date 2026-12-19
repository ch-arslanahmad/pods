import { useEffect, useState, type CSSProperties } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { CheckIcon, TriangleAlertIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Spinner } from "@/showcase/spinner"

/* Visuals live in the design system's .btn sheet in components.css. The
   shadcn wrapper owns the element, the API and the variant names, so every
   specimen on the spec page uses the same component as the proof pages. */
const buttonVariants = cva("", {
  variants: {
    variant: {
      default: "btn btn-primary",
      primary: "btn btn-primary",
      secondary: "btn btn-secondary",
      quiet: "btn btn-quiet",
      ghost: "btn btn-ghost",
      destructive: "btn btn-destructive",
      destructiveOutline: "btn btn-destructive-outline",
      destructiveGhost: "btn btn-destructive-ghost",
      icon: "btn btn-icon",
      iconPrimary: "btn btn-icon btn-icon-primary",
      iconSecondary: "btn btn-icon btn-icon-secondary",
      iconGhost: "btn btn-icon btn-icon-ghost",
      iconDestructive: "btn btn-icon btn-icon-destructive",
      chip: "chip",
      swatch: "swatch",
      card: "card",
      switch: "switch",
      code: "code-copy",
    },
    size: {
      default: "",
      sm: "btn-sm",
      lg: "btn-lg",
      icon: "btn-square",
      none: "",
    },
    motion: {
      push: "",
      still: "btn-still",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
})

const UNSIZED_VARIANTS = new Set(["chip", "swatch", "card", "switch", "code"])

type BasePointerEvent = Parameters<
  NonNullable<ButtonPrimitive.Props["onPointerDown"]>
>[0]
type BaseKeyboardEvent = Parameters<
  NonNullable<ButtonPrimitive.Props["onKeyDown"]>
>[0]
type BaseFocusEvent = Parameters<
  NonNullable<ButtonPrimitive.Props["onBlur"]>
>[0]

/* Opt-in button states. Expanded and selected are owned by shadcn's
   DropdownMenu and Toggle triggers, not by fake states on this Button. */
export type ButtonState =
  | "default"
  | "hover"
  | "focus"
  | "pressed"
  | "disabled"
  | "loading"
  | "success"
  | "error"
  | "progress"
  | "cooldown"
  | "confirm"
  | "hold"

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    "data-ghost-mode"?: "press" | "still"
    "data-loading"?: "true" | boolean
    "data-preview"?: string
    state?: ButtonState
    stateLabel?: string
    stateNote?: string
    progress?: number
    cooldown?: number
  }

function Button({
  className,
  variant = "default",
  size,
  motion,
  state = "default",
  stateLabel,
  stateNote,
  progress,
  cooldown,
  children,
  disabled,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  onKeyDown,
  onKeyUp,
  onBlur,
  style,
  "data-loading": dataLoading,
  ...props
}: ButtonProps) {
  const [confirmArmed, setConfirmArmed] = useState(false)
  const [remaining, setRemaining] = useState(() =>
    state === "cooldown" ? Math.max(0, cooldown ?? 0) : 0
  )
  const [holding, setHolding] = useState(false)
  const isHold = state === "hold"

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- copied ds state machine
    setRemaining(state === "cooldown" ? Math.max(0, cooldown ?? 0) : 0)
  }, [state, cooldown])

  useEffect(() => {
    if (state !== "cooldown" || remaining <= 0) return
    const timer = window.setTimeout(
      () => setRemaining((value) => value - 1),
      1000
    )
    return () => window.clearTimeout(timer)
  }, [state, remaining])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- copied ds state machine
    if (!isHold) setHolding(false)
  }, [isHold])

  const cooling = state === "cooldown" && remaining > 0
  const isDisabled =
    Boolean(disabled) || state === "disabled" || state === "loading" || cooling
  const dataState = state === "cooldown" && !cooling ? "default" : state
  const progressValue = Math.max(0, Math.min(100, progress ?? 0))
  const cooldownSeconds = Math.max(0, cooldown ?? 0)

  const effectiveSize =
    size ?? (UNSIZED_VARIANTS.has(variant ?? "") ? "none" : "default")
  const effectiveMotion =
    motion ??
    (variant === "ghost" || UNSIZED_VARIANTS.has(variant ?? "")
      ? "still"
      : "push")

  let content = children
  if (state === "loading") {
    /* The original children stay in the grid as an invisible sizing cell, so
       the spinner and verb can never change the button's width. */
    content = (
      <>
        <span className="btn-loading">
          <Spinner />
          <span className="btn-loading-label">{stateLabel ?? "Working"}</span>
        </span>
        <span className="btn-size-hold" aria-hidden="true">
          {children}
        </span>
      </>
    )
  } else if (state === "success") {
    content = (
      <>
        <CheckIcon aria-hidden="true" />
        {stateLabel ?? "Saved"}
      </>
    )
  } else if (state === "error") {
    content = (
      <>
        <TriangleAlertIcon aria-hidden="true" />
        {stateLabel ?? "Try again"}
      </>
    )
  } else if (state === "progress") {
    content = (
      <span className="btn-progress-label">{stateLabel ?? children}</span>
    )
  } else if (isHold) {
    content = stateLabel ?? children ?? "Hold to act"
  } else if (state === "cooldown") {
    content = cooling ? (
      <>Resend in 0:{String(remaining).padStart(2, "0")}</>
    ) : (
      (stateLabel ?? "Resend code")
    )
  } else if (state === "confirm" && confirmArmed) {
    content = stateLabel ?? "Tap again to confirm"
  }

  const stateStyle = {
    ...(state === "progress"
      ? {
          "--btn-progress": `${progressValue}%`,
          "--progress": `${progressValue}%`,
        }
      : {}),
    ...style,
  } as CSSProperties

  const startHold = (event: BasePointerEvent) => {
    onPointerDown?.(event)
    if (
      !isHold ||
      isDisabled ||
      (event.pointerType === "mouse" && event.button !== 0)
    )
      return
    setHolding(true)
  }
  const endHold = (event: BasePointerEvent) => {
    onPointerUp?.(event)
    setHolding(false)
  }
  const cancelHold = (event: BasePointerEvent) => {
    onPointerCancel?.(event)
    setHolding(false)
  }
  const leaveHold = (event: BasePointerEvent) => {
    onPointerLeave?.(event)
    setHolding(false)
  }
  const holdKeyDown = (event: BaseKeyboardEvent) => {
    onKeyDown?.(event)
    if (isHold && !isDisabled && (event.key === " " || event.key === "Enter"))
      setHolding(true)
  }
  const holdKeyUp = (event: BaseKeyboardEvent) => {
    onKeyUp?.(event)
    setHolding(false)
  }
  const blurHold = (event: BaseFocusEvent) => {
    onBlur?.(event)
    setHolding(false)
  }

  const button = (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      data-size={effectiveSize}
      data-motion={effectiveMotion}
      data-state={dataState === "default" ? undefined : dataState}
      data-holding={holding ? "true" : undefined}
      data-progress={state === "progress" ? progressValue : undefined}
      data-cooldown={state === "cooldown" ? cooldownSeconds : undefined}
      data-confirm={
        state === "confirm" ? (confirmArmed ? "armed" : "idle") : undefined
      }
      data-hold={isHold ? "true" : undefined}
      data-loading={state === "loading" ? "true" : dataLoading}
      aria-busy={state === "loading" || undefined}
      aria-disabled={isDisabled || undefined}
      disabled={isDisabled}
      className={cn(
        buttonVariants({
          variant,
          size: effectiveSize,
          motion: effectiveMotion,
        }),
        className
      )}
      style={stateStyle}
      onClick={(event) => {
        if (isDisabled) {
          event.preventDefault()
          return
        }
        if (state === "confirm" && !confirmArmed) {
          setConfirmArmed(true)
          return
        }
        if (state === "cooldown" && !cooling) {
          setRemaining(cooldownSeconds)
        }
        onClick?.(event)
        if (state === "confirm") setConfirmArmed(false)
      }}
      onPointerDown={startHold}
      onPointerUp={endHold}
      onPointerCancel={cancelHold}
      onPointerLeave={leaveHold}
      onKeyDown={holdKeyDown}
      onKeyUp={holdKeyUp}
      onBlur={blurHold}
      {...props}
    >
      {content}
    </ButtonPrimitive>
  )

  if (!stateNote) return button

  return (
    <span className="btn-field">
      {button}
      <span
        className={cn("btn-note", state === "error" && "btn-note-error")}
        role={state === "error" ? "alert" : undefined}
      >
        {stateNote}
      </span>
    </span>
  )
}

export { Button, buttonVariants }
