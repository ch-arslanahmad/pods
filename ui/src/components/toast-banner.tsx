export function ToastBanner({ message }: { message: string | null }) {
  if (!message) return null

  return (
    <div
      style={{
        backgroundColor: "var(--surface-card)",
        color: "var(--text-default)",
        borderColor: "var(--action-primary)",
        boxShadow: "var(--elevation-3)",
        borderRadius: "var(--r-md)",
      }}
      role="status"
      aria-live="polite"
      className="fixed right-5 bottom-5 z-50 flex items-center gap-2 border px-3.5 py-2 text-xs font-medium"
    >
      <span
        style={{ backgroundColor: "var(--action-primary)" }}
        className="size-2 rounded-full"
      />
      <span>{message}</span>
    </div>
  )
}
