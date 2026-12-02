import type { Keybinding, KeybindingsConfig, KeyId } from '@earendil-works/pi-tui'

// The keys of this package. The format is that of `keybindings.json`: a value
// replaces the default keys of the action.
export const BINDINGS = {
  // `ctrl+l`, the default, becomes free.
  'app.model.select': 'alt+p',
  // As in a shell: `ctrl+p` and `ctrl+n` do the same as `up` and `down`. They
  // move the cursor by one line, and browse the prompt history at the first
  // and the last line.
  'tui.editor.cursorUp': ['up', 'ctrl+p'],
  'tui.editor.cursorDown': ['down', 'ctrl+n'],
  // The same keys move the selection in a list: the list of commands, and
  // each selector.
  'tui.select.up': ['up', 'ctrl+p'],
  'tui.select.down': ['down', 'ctrl+n'],
  // These actions of the session selector and of the scoped models selector
  // have `ctrl+p` or `ctrl+n` as the default. They move to `alt` with the
  // same letter, or the list navigation and the action get the same key.
  'app.session.togglePath': 'alt+p',
  'app.session.toggleNamedFilter': 'alt+n',
  'app.models.toggleProvider': 'alt+p',
  // A terminal with the Kitty keyboard protocol sends `ctrl+h` as its own
  // key. Without the protocol, `ctrl+h` and `backspace` are the same byte.
  'tui.editor.deleteCharBackward': ['backspace', 'ctrl+h'],
  // The default is `ctrl+p`, and an application action gets its key before
  // the editor does. `shift+ctrl+p` still cycles to the previous model.
  'app.model.cycleForward': [],
} satisfies Partial<Record<Keybinding, KeyId | KeyId[]>>

/** The part of the keybindings manager of pi that `layerBindings` uses. */
export interface BindingStore {
  getUserBindings(): KeybindingsConfig
  setUserBindings(bindings: KeybindingsConfig): void
}

/**
 * Puts `base` below the user bindings of `store`: an action that the user binds
 * keeps the user's keys. The layer stays when pi sets the user bindings again.
 * Returns a function that removes the layer.
 */
export function layerBindings(store: BindingStore, base: KeybindingsConfig): () => void {
  const setUserBindings = store.setUserBindings.bind(store)
  let user = store.getUserBindings()
  // pi reads `keybindings.json` again on `/reload`, after the extensions start,
  // and it sends no event then. The replaced method is the only hook.
  store.setUserBindings = bindings => {
    user = bindings
    setUserBindings({ ...base, ...bindings })
  }
  store.setUserBindings(user)
  return () => {
    // The method of the class is below the replacement.
    Reflect.deleteProperty(store, 'setUserBindings')
    store.setUserBindings(user)
  }
}
