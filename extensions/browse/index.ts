import type { ExtensionAPI } from '@earendil-works/pi-coding-agent'
import { isKeyRelease, parseKey, type TUI, TuiAltScreen, truncateToWidth } from '@earendil-works/pi-tui'

import { browseStep } from './core.ts'

const WIDGET = 'browse'
const START_KEY = 'ctrl+o'
const HINT = 'j/k  ctrl+d/u  ctrl+f/b  gg/G  / search  q quit'

// `toggleSearch` is not in the public API of pi-tui. This is the only access.
function openSearch(screen: TuiAltScreen): boolean {
  const toggleSearch: unknown = Reflect.get(screen, 'toggleSearch')
  if (typeof toggleSearch !== 'function') return false
  Reflect.apply(toggleSearch, screen, [])
  return true
}

export default function browse(pi: ExtensionAPI): void {
  let unsubscribe: (() => void) | undefined

  pi.on('session_start', (_event, ctx) => {
    // The mode is on when `screen` has a value.
    let screen: TuiAltScreen | undefined
    let pending = false

    const stop = (): void => {
      screen = undefined
      pending = false
      ctx.ui.setWidget(WIDGET, undefined)
    }

    const start = (): void => {
      // pi gives the TUI only to a component factory.
      let tui: TUI | undefined
      ctx.ui.setWidget(WIDGET, (instance, theme) => {
        tui = instance
        return {
          render: width => [truncateToWidth(` ${theme.fg('accent', '-- BROWSE --')}  ${theme.fg('muted', HINT)}`, width)],
          invalidate: () => {},
        }
      })
      if (tui instanceof TuiAltScreen) {
        screen = tui
      } else {
        // Only the fullscreen mode can scroll the transcript.
        ctx.ui.setWidget(WIDGET, undefined)
        ctx.ui.notify('The browse mode needs the fullscreen mode of pi.', 'warning')
      }
    }

    unsubscribe?.()
    unsubscribe = ctx.ui.onTerminalInput(data => {
      // pi drops a key release before the focused component gets it.
      if (isKeyRelease(data)) return undefined
      const key = parseKey(data)
      if (screen === undefined) {
        if (key !== START_KEY) return undefined
        start()
        return { consume: true }
      }
      // An overlay, for example the search, gets its input.
      if (screen.hasOverlay()) return undefined

      // The mode calls the scroll methods directly. It cannot change a key
      // into a key of a `tui.altScreen` action: pi adds its viewport listener
      // before the listeners of the extensions, so that listener does not get
      // the changed input.
      const step = browseStep(key, pending, screen.terminal.rows)
      pending = step.pending
      switch (step.action.type) {
        case 'pass':
          return undefined
        case 'scroll':
          screen.scrollBy(step.action.lines)
          break
        case 'top':
          screen.scrollToTop()
          break
        case 'bottom':
          screen.scrollToBottom()
          break
        case 'search':
          if (!openSearch(screen)) ctx.ui.notify('This version of pi has no search that the browse mode can open.', 'warning')
          break
        case 'exit':
          stop()
          break
        case 'none':
          break
      }
      return { consume: true }
    })
  })

  pi.on('session_shutdown', () => {
    unsubscribe?.()
    unsubscribe = undefined
  })
}
