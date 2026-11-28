import { LEVELS_MARKER } from '../copy'

export function YouAreHereMarker() {
  return (
    <span
      data-testid="you-are-here"
      className="map-marker"
    >
      {LEVELS_MARKER}
    </span>
  )
}
