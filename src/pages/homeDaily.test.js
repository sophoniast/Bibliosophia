import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('hub daily passage', () => {
  it('keeps the original subtitle face and a full floating King James verse', () => {
    const source = readFileSync('src/pages/HomePage.jsx', 'utf8')
    expect(source).toContain('Scripture. Wisdom. Understanding.')
    expect(source).not.toContain('Sacred Glass Architecture')
    expect(source).toContain('and the Word was God.')
    expect(source).toContain('And the Spirit of God moved upon the face of the waters.')
    expect(source).toContain('For with thee is the fountain of life: in thy light shall we see light.')
    expect(source).toContain('hub-floating-verse')
    expect(source).toContain('prefers-reduced-motion: reduce')
  })
})