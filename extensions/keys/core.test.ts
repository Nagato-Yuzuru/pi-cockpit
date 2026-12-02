import type { KeybindingsConfig } from '@earendil-works/pi-tui'
import { describe, expect, test } from 'vite-plus/test'

import { type BindingStore, layerBindings } from './core.ts'

class Store implements BindingStore {
  bindings: KeybindingsConfig
  constructor(bindings: KeybindingsConfig = {}) {
    this.bindings = bindings
  }
  getUserBindings(): KeybindingsConfig {
    return { ...this.bindings }
  }
  setUserBindings(bindings: KeybindingsConfig): void {
    this.bindings = bindings
  }
}

const base: KeybindingsConfig = { 'app.model.select': 'alt+p', 'app.session.new': 'alt+n' }

describe('layerBindings', () => {
  test('adds the base bindings to a store with no user bindings', () => {
    const store = new Store()
    layerBindings(store, base)
    expect(store.bindings).toEqual(base)
  })

  test('keeps the keys of an action that the user binds', () => {
    const store = new Store({ 'app.model.select': 'ctrl+y', 'app.exit': 'ctrl+q' })
    layerBindings(store, base)
    expect(store.bindings).toEqual({ 'app.model.select': 'ctrl+y', 'app.session.new': 'alt+n', 'app.exit': 'ctrl+q' })
  })

  test('keeps an action that the user disables with an empty list', () => {
    const store = new Store({ 'app.session.new': [] })
    layerBindings(store, base)
    expect(store.bindings).toEqual({ 'app.model.select': 'alt+p', 'app.session.new': [] })
  })

  test('applies the base again when pi sets the user bindings', () => {
    const store = new Store()
    layerBindings(store, base)
    store.setUserBindings({ 'app.exit': 'ctrl+q' })
    expect(store.bindings).toEqual({ ...base, 'app.exit': 'ctrl+q' })
  })

  test('the removal gives back the last user bindings and the method of the store', () => {
    const store = new Store({ 'app.exit': 'ctrl+d' })
    const remove = layerBindings(store, base)
    store.setUserBindings({ 'app.exit': 'ctrl+q' })
    remove()
    expect(store.bindings).toEqual({ 'app.exit': 'ctrl+q' })
    store.setUserBindings({})
    expect(store.bindings).toEqual({})
  })

  test('a layer added after a removal does not put the base in the user bindings twice', () => {
    const store = new Store({ 'app.model.select': 'ctrl+y' })
    layerBindings(store, base)()
    const remove = layerBindings(store, { 'app.session.new': 'alt+m' })
    expect(store.bindings).toEqual({ 'app.model.select': 'ctrl+y', 'app.session.new': 'alt+m' })
    remove()
    expect(store.bindings).toEqual({ 'app.model.select': 'ctrl+y' })
  })
})
