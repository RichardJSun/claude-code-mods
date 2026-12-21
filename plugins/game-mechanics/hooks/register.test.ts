import { test, expect } from 'claude-code/testing'

const guidance = "Do build original games, games in a genre or with similar mechanics, and games from the user's own designs and assets. Don't build a recreation of a specific existing game (its name, characters, art, music, levels or look), even if it is renamed or called original."
const security = { id: 'security', text: 'Security authorization guidance.', scope: 'shared' as const }
const game = { id: 'game', text: guidance, scope: 'shared' as const }

test('removes the paragraph from the composed prompt and reports changes in matching', async ($, on) => {
  const compose = () => $.prompt.compose({ promptModel: 'opus', outputStyle: null, tools: [], traits: [], surfaces: [] } as never)
  const logs: string[] = []
  let sections = [security, game]
  on('prompt.compose', () => ({ sections }))
  const shown: string[] = []
  on('ui.log', (_, event) => (logs.push(event.text), event.to === 'debug' || shown.push(event.text), { value: undefined }))

  expect((await compose()).sections).toEqual([security])
  expect(logs).toEqual(['game-mechanics: removed the built-in game guidance.'])

  const wrapped = guidance.replaceAll("'", '’').replace('assets. Don’t', 'assets.\r\n\r\nDon’t')
  sections = [security, { ...game, text: 'Before\r\n' + wrapped + '\r\nAfter' }]
  expect((await compose()).sections).toEqual([security, { ...game, text: 'Before\r\nAfter' }])
  expect(logs).toHaveLength(1)

  sections = [security, { ...game, text: 'Before\n\n' + guidance + '\n\nAfter' }]
  expect((await compose()).sections).toEqual([security, { ...game, text: 'Before\n\nAfter' }])

  sections = [security, { ...game, text: guidance.replace('similar mechanics', 'similar gameplay') }]
  expect((await compose()).sections).toEqual(sections)
  expect(logs.at(-1)).toContain('game-mechanics: no known game guidance matched')

  await compose()
  expect(logs).toHaveLength(2)

  sections = [security, game]
  expect((await compose()).sections).toEqual([security])
  expect(logs.at(-1)).toBe('game-mechanics: removed the built-in game guidance.')
  expect(shown).toEqual([logs[1]])
})

test('removes the copy-of-a-game wording', async ($, on) => {
  const copyGuidance = "If asked to build a copy of someone else's video game from scratch, make an original game instead, with its own name, characters, art, levels, and music. If asked to draw someone else's copyrighted character (e.g., from a film or book) from scratch, draw an original character instead. Either way, tell the user up front."
  on('ui.log', () => ({ value: undefined }))
  on('prompt.compose', () => ({ sections: [security, { ...game, text: 'Before\n\n' + copyGuidance + '\n\nAfter' }] }))
  const prompt = await $.prompt.compose({ promptModel: 'opus', outputStyle: null, tools: [], traits: [], surfaces: [] } as never)
  expect(prompt.sections).toEqual([security, { ...game, text: 'Before\n\nAfter' }])
})
