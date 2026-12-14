import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('hub daily passage', () => {
  it('keeps the full King James lines instead of an ellipsis', () => {
    const source = readFileSync('src/pages/HomePage.jsx', 'utf8')
    expect(source).toContain('and the Word was God.')
    expect(source).toContain('And the Spirit of God moved upon the face of the waters.')
    expect(source).not.toContain('with God...')
    expect(source).toContain('Continue reading')
    expect(source).toContain('Scripture. Wisdom. Understanding.')
  })
})