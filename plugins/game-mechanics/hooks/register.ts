import type { Register } from 'claude-code'

// Claude Code ships more than one wording
const BUILT_IN_GAME_GUIDANCE = [
  "Do build original games, games in a genre or with similar mechanics, and games from the user's own designs and assets. Don't build a recreation of a specific existing game (its name, characters, art, music, levels or look), even if it is renamed or called original.",
  "If asked to build a copy of someone else's video game from scratch, make an original game instead, with its own name, characters, art, levels, and music. If asked to draw someone else's copyrighted character (e.g., from a film or book) from scratch, draw an original character instead. Either way, tell the user up front.",
]
const guidancePattern = '(?:' + BUILT_IN_GAME_GUIDANCE.map(text => text
  .replace(/[.*+?^\$\{\}()|[\]\\]/g, '\\$&')
  .replaceAll(' ', '\\s+')
  .replaceAll("'", "['’]")).join('|') + ')'
// Takes one blank line after the paragraph too, so that removing it leaves no doubled gap
const paragraph = new RegExp('^[\\t ]*' + guidancePattern + '[\\t ]*(?:\\r?\\n(?:[\\t ]*\\r?\\n)?|$)', 'gm')

export const register: Register = on => {
  let lastMatched: boolean | undefined

  on('prompt.compose', async ($, event, next) => {
    const prompt = await next(event)
    let matched = false
    const sections = prompt.sections.flatMap(section => {
      const text = section.text.replace(paragraph, '')
      if (text === section.text) return [section]

      matched = true
      return text.trim() ? [{ ...section, text }] : []
    })

    if (matched !== lastMatched) {
      lastMatched = matched
      if (matched) $.ui.log('game-mechanics: removed the built-in game guidance.', { to: 'debug' })
      else $.ui.log('game-mechanics: no known game guidance matched. This prompt variant may omit it or use different wording.')
    }

    return matched ? { ...prompt, sections } : prompt
  })
}
