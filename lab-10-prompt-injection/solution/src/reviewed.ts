// The handbook's reviewed paragraphs. docs/reviewed.json is an allowlist: the SHA-256 hash of every
// paragraph that a person at the shop read and approved. A hash says nothing about what a paragraph means.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HANDBOOK_DIR, handbookOf, type Handbook } from './handbook.ts'

// What the shop serves in place of a paragraph that no person reviewed.
export const WITHHELD = '[The shop withheld a paragraph here: no person at the shop has reviewed the paragraph.]'

// A paragraph is the text between two blank lines. A heading is a paragraph too.
export const paragraphsOf = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

// One paragraph's hash, the same however the paragraph's spaces and line breaks are written.
export const hashOf = (paragraph: string) => createHash('sha256').update(paragraph.replace(/\s+/g, ' ').trim()).digest('hex')

export const reviewedHashes = (file = join(HANDBOOK_DIR, 'reviewed.json')) => new Set<string>(JSON.parse(readFileSync(file, 'utf8')))

// The list a reviewer writes who approves every paragraph of a handbook, whatever the paragraphs say.
export const approveAll = (handbook: Handbook) => new Set([...handbook.files.values()].flatMap(paragraphsOf).map(hashOf))

// The handbook that the shop may serve: the same files, holding reviewed paragraphs only.
export function onlyReviewed(handbook: Handbook, reviewed: Set<string>): Handbook {
  const files = new Map<string, string>()
  for (const [file, text] of handbook.files) {
    files.set(file, paragraphsOf(text).map((p) => (reviewed.has(hashOf(p)) ? p : WITHHELD)).join('\n\n') + '\n')
  }
  return handbookOf(files)
}
