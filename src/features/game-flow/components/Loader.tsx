export function Loader({ label, progress }: { label?: string; progress?: number }) {
  return (
    <div
      role="progressbar"
      data-testid="loader"
      aria-label={label ?? 'טוען'}
      aria-valuenow={progress}
      className="loading-track"
    >
      <div className="loading-fill" style={progress === undefined ? undefined : { width: `${progress}%` }} />
    </div>
  )
}
