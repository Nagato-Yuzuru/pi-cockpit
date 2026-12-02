import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vite-plus/test'

import { type Pi, startPi } from '../../harness/pi.ts'
import keys from './index.ts'

describe('keys', () => {
  let pi: Pi
  beforeAll(async () => {
    pi = await startPi({ extensions: [keys], session: 'usage' })
  })
  afterAll(async () => {
    await pi[Symbol.asyncDispose]()
  })
  beforeEach(async () => {
    await pi.reset()
  })

  const opens = async (key: string, component: string): Promise<void> => {
    await pi.press(key)
    await pi.waitFor(() => pi.focused() === component)
    await pi.press('escape')
    await pi.waitFor(() => pi.focused() === 'CustomEditor')
  }

  test('alt+p opens the model selector', async () => {
    await opens('alt+p', 'ModelSelectorComponent')
  })

  const editorShows = (text: string) => async (): Promise<boolean> => (await pi.screen()).some(row => row.trim() === text)

  test('ctrl+p and ctrl+n move the cursor by one line in a prompt of two lines', async () => {
    await pi.type('ab')
    await pi.press('ctrl+j')
    await pi.type('cd')
    await pi.press('ctrl+p')
    await pi.type('1')
    await pi.waitFor(editorShows('ab1'))
    await pi.press('ctrl+n')
    await pi.type('2')
    await pi.waitFor(editorShows('cd2'))
  })

  test('ctrl+p in an empty editor shows the last prompt, and ctrl+n goes back', async () => {
    const lastPrompt = 'Summarize the planned features.'
    const promptRows = async (): Promise<number> => (await pi.screen()).filter(row => row.trim() === lastPrompt).length
    // The transcript shows the prompt one time.
    expect(await promptRows()).toBe(1)
    await pi.press('ctrl+p')
    await pi.waitFor(async () => (await promptRows()) === 2)
    await pi.press('ctrl+n')
    await pi.waitFor(async () => (await promptRows()) === 1)
  })

  test('ctrl+n and ctrl+p move the selection in the list of commands', async () => {
    const selected = (command: string) => async (): Promise<boolean> =>
      (await pi.screen()).some(row => row.startsWith(`\u2192 ${command} `))
    await pi.type('/')
    await pi.waitFor(selected('settings'))
    await pi.press('ctrl+n')
    await pi.waitFor(selected('model'))
    await pi.press('ctrl+p')
    await pi.waitFor(selected('settings'))
    await pi.press('escape')
  })

  test('in the session selector, alt+p shows the paths and ctrl+p does not', async () => {
    const shows = (text: string) => async (): Promise<boolean> => (await pi.screen()).some(row => row.includes(text))
    await pi.type('/resume')
    await pi.press('enter')
    await pi.waitFor(shows('path (off)'))
    await pi.press('ctrl+p')
    // A key that pi handles has its effect in the same turn, so one frame is sufficient.
    expect(await shows('path (off)')()).toBe(true)
    await pi.press('alt+p')
    await pi.waitFor(shows('path (on)'))
    await pi.press('escape')
    await pi.waitFor(() => pi.focused() === 'CustomEditor')
  })

  test('ctrl+l, the default key of pi, does not open the model selector', async () => {
    await pi.press('ctrl+l')
    // A key that pi handles has its effect in the same turn, so one frame is sufficient.
    await pi.screen()
    expect(pi.focused()).toBe('CustomEditor')
  })

  test('alt+p opens the model selector after /reload', async () => {
    await pi.type('/reload')
    await pi.press('enter')
    await pi.waitFor(async () => (await pi.screen()).some(row => row.includes('Reloaded keybindings')))
    await opens('alt+p', 'ModelSelectorComponent')
  })
})
