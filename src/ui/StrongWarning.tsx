export const STRONG_WARNING_ID = "strong-warning"

export function StrongWarning({ text }: { text: string }) {
  return (
    <p className="warning" id={STRONG_WARNING_ID}>
      <strong>Warning.</strong> {text}
    </p>
  )
}
