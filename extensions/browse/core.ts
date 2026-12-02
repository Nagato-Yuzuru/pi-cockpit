export type BrowseAction =
  | { type: 'scroll'; lines: number }
  | { type: 'top' }
  | { type: 'bottom' }
  | { type: 'search' }
  | { type: 'exit' }
  /** pi gets the input. */
  | { type: 'pass' }
  /** The input has no effect, and pi does not get it. */
  | { type: 'none' }

export interface BrowseStep {
  action: BrowseAction
  /** True after the first `g` of `g g`. */
  pending: boolean
}

// A page keeps two rows of the last page in view.
const PAGE_OVERLAP = 2

const done = (action: BrowseAction): BrowseStep => ({ action, pending: false })

/**
 * Gives the action of one input in the browse mode. `key` is the result of
 * `parseKey` from pi-tui: it is `undefined` for input that is not a key, for
 * example a reply of the terminal. `rows` is the height of the terminal.
 */
export function browseStep(key: string | undefined, pending: boolean, rows: number): BrowseStep {
  const half = Math.max(1, Math.floor(rows / 2))
  const page = Math.max(1, rows - PAGE_OVERLAP)
  switch (key) {
    case undefined:
    // These keys keep their function in pi.
    case 'ctrl+o':
    case 'ctrl+c':
      return done({ type: 'pass' })
    case 'j':
    case 'down':
      return done({ type: 'scroll', lines: 1 })
    case 'k':
    case 'up':
      return done({ type: 'scroll', lines: -1 })
    case 'ctrl+d':
      return done({ type: 'scroll', lines: half })
    case 'ctrl+u':
      return done({ type: 'scroll', lines: -half })
    case 'ctrl+f':
      return done({ type: 'scroll', lines: page })
    case 'ctrl+b':
      return done({ type: 'scroll', lines: -page })
    case 'g':
      return pending ? done({ type: 'top' }) : { action: { type: 'none' }, pending: true }
    // A terminal with the Kitty keyboard protocol sends `shift+g`.
    case 'G':
    case 'shift+g':
      return done({ type: 'bottom' })
    case '/':
      return done({ type: 'search' })
    case 'q':
    case 'i':
    case 'escape':
      return done({ type: 'exit' })
    default:
      return done({ type: 'none' })
  }
}
