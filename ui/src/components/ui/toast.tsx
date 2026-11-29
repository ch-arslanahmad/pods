"use client"

import * as React from "react"
import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { XIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon, CopyIcon } from "lucide-react"

const toast = ToastPrimitive.createToastManager()

export type ToastStyle = "minimal" | "pill" | "accent" | "card"

export const TOAST_STYLES: { id: ToastStyle; label: string; note: string }[] = [
  { id: "minimal", label: "Minimal", note: "Clean surface, unboxed icon" },
  { id: "pill", label: "Pill", note: "Compact rounded-full bar" },
  { id: "accent", label: "Accent bar", note: "Left status stripe" },
  { id: "card", label: "Card", note: "Elevated card with close" },
]

let currentToastStyle: ToastStyle = "minimal"
const styleListeners = new Set<() => void>()

function setToastStyle(style: ToastStyle) {
  currentToastStyle = style
  styleListeners.forEach((listener) => listener())
}

function subscribeToastStyle(listener: () => void) {
  styleListeners.add(listener)
  return () => {
    styleListeners.delete(listener)
  }
}

function useToastStyle() {
  return React.useSyncExternalStore(
    subscribeToastStyle,
    () => currentToastStyle,
    () => currentToastStyle
  )
}

function ToastProvider({ ...props }: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider {...props} />
}

function ToastPortal({ ...props }: ToastPrimitive.Portal.Props) {
  return <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
}

function ToastViewport({ className, ...props }: ToastPrimitive.Viewport.Props) {
  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      className={cn(
        "pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto w-auto max-w-sm outline-none sm:right-4 sm:left-auto sm:mx-0 sm:w-full",
        className
      )}
      {...props}
    />
  )
}

function Toast({ className, styleVariant = "minimal", toastType, ...props }: ToastPrimitive.Root.Props & { styleVariant?: ToastStyle; toastType?: string }) {
  const accentBorder =
    styleVariant === "accent"
      ? toastType === "error"
        ? "border-l-4 border-l-[var(--state-error)]"
        : toastType === "warning"
          ? "border-l-4 border-l-[var(--state-warning)]"
          : toastType === "success"
            ? "border-l-4 border-l-[var(--state-success)]"
            : "border-l-4 border-l-[var(--state-info)]"
      : ""

  const variantClasses =
    styleVariant === "pill"
      ? "rounded-full border border-border bg-card text-card-foreground shadow-lg"
      : styleVariant === "card"
        ? "rounded-xl border border-border bg-card text-card-foreground shadow-2xl shadow-black/15"
        : styleVariant === "accent"
          ? cn("rounded-lg border border-border bg-card text-card-foreground shadow-lg", accentBorder)
          : "rounded-xl border border-border/80 bg-card/95 backdrop-blur-md text-card-foreground shadow-lg"

  return (
    <ToastPrimitive.Root
      data-slot="toast"
      data-style={styleVariant}
      className={cn(
        "group/toast pointer-events-auto absolute right-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom will-change-transform outline-none select-none",
        variantClasses,
        "[--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.08)))] [--shrink:calc(1-var(--scale))]",
        "h-(--height) [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_450ms_cubic-bezier(0.16,1,0.3,1),opacity_300ms,height_200ms]",
        "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
        "data-limited:opacity-0 data-starting-style:[transform:translateY(110%)_scale(0.92)] data-starting-style:opacity-0",
        "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(110%)] [&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:opacity-0",
        "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+110%))]",
        "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-110%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+110%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-110%))]",
        className
      )}
      {...props}
    />
  )
}

function ToastContent({ className, ...props }: ToastPrimitive.Content.Props) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      className={cn(
        "flex h-full items-center gap-3 overflow-hidden px-3.5 py-3 transition-opacity duration-200 data-behind:opacity-0 data-expanded:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function ToastTitle({ className, ...props }: ToastPrimitive.Title.Props) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      className={cn("text-xs font-semibold tracking-tight text-foreground", className)}
      {...props}
    />
  )
}

function ToastDescription({
  className,
  ...props
}: ToastPrimitive.Description.Props) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn("text-[11px] text-muted-foreground leading-snug", className)}
      {...props}
    />
  )
}

function ToastAction({
  className,
  render = <Button variant="secondary" size="sm" />,
  ...props
}: ToastPrimitive.Action.Props) {
  return (
    <ToastPrimitive.Action
      data-slot="toast-action"
      render={render}
      className={cn("shrink-0", className)}
      {...props}
    />
  )
}

function ToastClose({
  className,
  children,
  render = <Button variant="ghost" size="icon" motion="still" />,
  ...props
}: ToastPrimitive.Close.Props) {
  return (
    <ToastPrimitive.Close
      data-slot="toast-close"
      aria-label="Close toast"
      render={render}
      className={cn(
        "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground",
        className
      )}
      {...props}
    >
      {children ?? (
        <XIcon aria-hidden="true" />
      )}
    </ToastPrimitive.Close>
  )
}

function ToastIcon({ type }: { type: string | undefined }) {
  if (type === "copy") {
    return (
      <span data-slot="toast-icon" className="flex shrink-0 items-center justify-center text-foreground">
        <CopyIcon className="size-4" aria-hidden="true" />
      </span>
    )
  }

  let icon: React.ReactNode = null

  if (type === "success") {
    icon = <CircleCheckIcon className="size-4 text-[var(--state-success-soft)]" aria-hidden="true" />
  } else if (type === "info") {
    icon = <InfoIcon className="size-4 text-[var(--state-info-soft)]" aria-hidden="true" />
  } else if (type === "warning") {
    icon = <TriangleAlertIcon className="size-4 text-[var(--state-warning-soft)]" aria-hidden="true" />
  } else if (type === "error") {
    icon = <OctagonXIcon className="size-4 text-[var(--state-error-soft)]" aria-hidden="true" />
  } else if (type === "loading") {
    icon = <Loader2Icon className="size-4 animate-spin text-[var(--state-info-soft)]" aria-hidden="true" />
  }

  if (!icon) {
    return null
  }

  return (
    <span
      data-slot="toast-icon"
      className="flex shrink-0 items-center justify-center"
    >
      {icon}
    </span>
  )
}

function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager()
  const styleVariant = useToastStyle()

  return toasts.map((toastItem) => (
    <Toast key={toastItem.id} toast={toastItem} styleVariant={styleVariant} toastType={toastItem.type}>
      <ToastContent className={styleVariant === "pill" ? "px-4 py-2.5" : undefined}>
        <ToastIcon type={toastItem.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <ToastTitle />
          {styleVariant !== "pill" && <ToastDescription />}
        </div>
        <ToastAction />
        {styleVariant === "card" && <ToastClose />}
      </ToastContent>
    </Toast>
  ))
}

function Toaster({
  children,
  toastManager = toast,
  ...props
}: ToastPrimitive.Provider.Props) {
  return (
    <ToastProvider toastManager={toastManager} {...props}>
      {children}
      <ToastPortal>
        <ToastViewport>
          <ToastList />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

const createToastManager = ToastPrimitive.createToastManager
const useToastManager = ToastPrimitive.useToastManager

export {
  Toaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  createToastManager,
  toast,
  useToastManager,
  setToastStyle,
  useToastStyle,
}
