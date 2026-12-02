import { describe, expect, test } from 'vite-plus/test'

import { browseStep } from './core.ts'

const ROWS = 20
const step = (key: string | undefined, pending = false) => browseStep(key, pending, ROWS)

describe('browseStep', () => {
  test.each([
    ['j', 1],
    ['down', 1],
    ['k', -1],
    ['up', -1],
    ['ctrl+d', 10],
    ['ctrl+u', -10],
    ['ctrl+f', 18],
    ['ctrl+b', -18],
  ])('%s scrolls by %i lines', (key, lines) => {
    expect(step(key)).toEqual({ action: { type: 'scroll', lines }, pending: false })
  })

  test('a screen of one row scrolls by one line at minimum', () => {
    expect(browseStep('ctrl+d', false, 1).action).toEqual({ type: 'scroll', lines: 1 })
    expect(browseStep('ctrl+b', false, 1).action).toEqual({ type: 'scroll', lines: -1 })
  })

  test('the first g waits, and the second g goes to the top', () => {
    expect(step('g')).toEqual({ action: { type: 'none' }, pending: true })
    expect(step('g', true)).toEqual({ action: { type: 'top' }, pending: false })
  })

  test('a different key after g does its own action', () => {
    expect(step('j', true)).toEqual({ action: { type: 'scroll', lines: 1 }, pending: false })
  })

  test.each(['G', 'shift+g'])('%s goes to the bottom', key => {
    expect(step(key).action).toEqual({ type: 'bottom' })
  })

  test('/ opens the search', () => {
    expect(step('/').action).toEqual({ type: 'search' })
  })

  test.each(['q', 'i', 'escape'])('%s stops the mode', key => {
    expect(step(key).action).toEqual({ type: 'exit' })
  })

  test.each(['ctrl+o', 'ctrl+c'])('%s goes to pi', key => {
    expect(step(key).action).toEqual({ type: 'pass' })
  })

  test('input that is not a key goes to pi', () => {
    expect(step(undefined).action).toEqual({ type: 'pass' })
  })

  test.each(['x', 'enter', 'backspace', 'tab'])('%s does nothing and does not go to pi', key => {
    expect(step(key).action).toEqual({ type: 'none' })
  })
})
