import type { ExtensionAPI } from '@earendil-works/pi-coding-agent'
import { getKeybindings } from '@earendil-works/pi-tui'

import { BINDINGS, layerBindings } from './core.ts'

export default function keys(pi: ExtensionAPI): void {
  let remove: (() => void) | undefined
  pi.on('session_start', () => {
    remove?.()
    remove = layerBindings(getKeybindings(), BINDINGS)
  })
  // pi makes a new instance of the extension for each session and on
  // `/reload`. Without the removal, each instance adds one more layer.
  pi.on('session_shutdown', () => {
    remove?.()
    remove = undefined
  })
}
