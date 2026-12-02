import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vite-plus/test'

import { type Pi, startPi } from '../../harness/pi.ts'
import browse from './index.ts'

describe('browse', () => {
  let pi: Pi
  beforeAll(async () => {
    // The transcript of the session is longer than this screen, so it can scroll.
    pi = await startPi({ extensions: [browse], session: 'usage', rows: 12 })
  })
  afterAll(async () => {
    await pi[Symbol.asyncDispose]()
  })
  beforeEach(async () => {
    await pi.reset()
  })

  const LAST_PROMPT = 'Summarize the planned features.'
  const LAST_REPLY = 'The plan has context, key, interface, and tooling features.'
  const shows = (text: string) => async (): Promise<boolean> => (await pi.screen()).some(row => row.includes(text))
  const rowOf = async (text: string): Promise<number> => (await pi.screen()).findIndex(row => row.includes(text))

  const enter = async (): Promise<void> => {
    await pi.press('ctrl+o')
    await pi.waitFor(shows('BROWSE'))
  }
  const leave = async (): Promise<void> => {
    await pi.press('G', 'q')
    await pi.waitFor(async () => !(await shows('BROWSE')()))
  }

  test('ctrl+o starts the browse mode, and q, escape, and i each stop it', async () => {
    for (const key of ['q', 'escape', 'i']) {
      // oxlint-disable-next-line eslint/no-await-in-loop -- The keys are tried in sequence on one pi.
      await enter()
      // oxlint-disable-next-line eslint/no-await-in-loop
      await pi.press(key)
      // oxlint-disable-next-line eslint/no-await-in-loop
      await pi.waitFor(async () => !(await shows('BROWSE')()))
    }
  })

  test('k and j move the transcript by one line', async () => {
    await enter()
    const start = await rowOf(LAST_PROMPT)
    await pi.press('k')
    await pi.waitFor(async () => (await rowOf(LAST_PROMPT)) === start + 1)
    await pi.press('j')
    await pi.waitFor(async () => (await rowOf(LAST_PROMPT)) === start)
    await leave()
  })

  test('ctrl+u and ctrl+d move the transcript by half of the screen', async () => {
    await enter()
    const start = await rowOf(LAST_PROMPT)
    await pi.press('ctrl+u')
    // The half of 12 rows moves this row below the transcript area.
    await pi.waitFor(async () => (await rowOf(LAST_PROMPT)) !== start)
    await pi.press('ctrl+d')
    await pi.waitFor(async () => (await rowOf(LAST_PROMPT)) === start)
    await leave()
  })

  test('g g shows the start of the transcript, and G shows the end', async () => {
    await enter()
    expect(await shows(LAST_REPLY)()).toBe(true)
    await pi.press('g')
    // One `g` does nothing.
    expect(await shows(LAST_REPLY)()).toBe(true)
    await pi.press('g')
    await pi.waitFor(async () => !(await shows(LAST_REPLY)()))
    await pi.press('G')
    await pi.waitFor(shows(LAST_REPLY))
    await leave()
  })

  test('a key of the browse mode does not go into the editor', async () => {
    await enter()
    await pi.press('x', 'j', 'enter')
    await leave()
    await pi.type('ok')
    await pi.waitFor(async () => (await pi.screen()).some(row => row.trim() === 'ok'))
  })

  test('/ opens the search of pi, and the search gets the letters', async () => {
    await enter()
    await pi.press('/')
    await pi.waitFor(() => pi.hasOverlay())
    await pi.type('jq')
    await pi.waitFor(shows('jq'))
    await pi.press('escape')
    await pi.waitFor(() => !pi.hasOverlay())
    // The browse mode continues after the search.
    expect(await shows('BROWSE')()).toBe(true)
    await leave()
  })

  test('ctrl+o in the browse mode does not stop it', async () => {
    await enter()
    await pi.press('ctrl+o')
    expect(await shows('BROWSE')()).toBe(true)
    await leave()
  })
})
