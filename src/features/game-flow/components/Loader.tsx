export function Loader({ label }: { label?: string }) {
  return (
    <div
      role="progressbar"
      data-testid="loader"
      aria-label={label ?? 'טוען'}
      aria-busy="true"
      className="h-3 w-56 max-w-[70vw] overflow-hidden rounded-full bg-amber-200"
    >
      <div className="h-full w-1/4 animate-progress-indeterminate rounded-full bg-amber-600" />
    </div>
  )
}
