import { LEVELS_MARKER } from '../copy'

export function YouAreHereMarker() {
  return (
    <span
      data-testid="you-are-here"
      className="mb-1 w-fit whitespace-nowrap rounded-full bg-amber-500 px-2.5 py-1 text-xs font-bold text-white shadow-sm"
    >
      {LEVELS_MARKER}
    </span>
  )
}
