import { useCallback, useEffect, useRef, useState } from 'react'

export interface PlayFieldMetrics {
  width: number
  height: number
}

export function getPixelRect(
  normalized: { x: number; y: number },
  metrics: PlayFieldMetrics,
): { left: number; top: number } {
  return {
    left: normalized.x * metrics.width,
    top: normalized.y * metrics.height,
  }
}

export function usePlayFieldMetrics(): {
  ref: React.RefObject<HTMLDivElement | null>
  metrics: PlayFieldMetrics
} {
  const ref = useRef<HTMLDivElement | null>(null)
  const [metrics, setMetrics] = useState<PlayFieldMetrics>({ width: 0, height: 0 })

  const measure = useCallback(() => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect()
      setMetrics({ width: rect.width, height: rect.height })
    }
  }, [])

  useEffect(() => {
    measure()
    const observer = new ResizeObserver(measure)
    if (ref.current) {
      observer.observe(ref.current)
    }
    return () => observer.disconnect()
  }, [measure])

  return { ref, metrics }
}

type PlayFieldChildren = React.ReactNode | ((metrics: PlayFieldMetrics) => React.ReactNode)

export function PlayField({
  children,
  className = '',
}: {
  children: PlayFieldChildren
  className?: string
}) {
  const { ref, metrics } = usePlayFieldMetrics()

  return (
    <div
      ref={ref}
      data-testid="play-field"
      className={`relative w-full ${className}`}
      style={{ aspectRatio: '16 / 10' }}
    >
      {typeof children === 'function' ? children(metrics) : children}
    </div>
  )
}
