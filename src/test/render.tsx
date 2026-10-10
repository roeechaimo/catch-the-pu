import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

export interface Rendered {
  container: HTMLElement
  root: Root
  text: () => string
  unmount: () => void
}

export function render(ui: ReactNode): Rendered {
  const container = document.createElement('div')
  document.body.appendChild(container)

  const root = createRoot(container)
  act(() => {
    root.render(ui)
  })

  return {
    container,
    root,
    text: () => container.textContent ?? '',
    unmount: () => {
      act(() => {
        root.unmount()
      })
      container.remove()
    },
  }
}

export function click(element: Element | null | undefined): void {
  if (!element) throw new Error('click(): element is null or undefined')
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

export function flush(): void {
  act(() => {})
}
