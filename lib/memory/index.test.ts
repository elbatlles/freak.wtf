import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { EMAIL, LINKEDIN_URL } from '../contact'

const repo = process.cwd()
let root: string

// The real notes are encrypted, so these run on one of their own
before(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-'))
  const projects = path.join(root, 'content', 'memory', 'projects')
  fs.mkdirSync(projects, { recursive: true })
  fs.writeFileSync(
    path.join(projects, 'setup.md'),
    [
      '---',
      'id: setup',
      'title: Setup',
      '---',
      '- **Config**: https://github.com/someone/my-nixos_config#readme',
      '- [Dots](https://github.com/some-org/Hyprland-Dots)'
    ].join('\n')
  )
  process.chdir(root)
})

after(() => {
  process.chdir(repo)
  fs.rmSync(root, { recursive: true })
})

test('links reach the model exactly as they are written', async () => {
  const { loadMemoryDocuments } = await import('./index')
  const [doc] = loadMemoryDocuments()
  assert.equal(doc.id, 'setup')
  assert.match(
    doc.body,
    /https:\/\/github\.com\/someone\/my-nixos_config#readme/
  )
  assert.match(doc.body, /https:\/\/github\.com\/some-org\/Hyprland-Dots/)
})

for (const locale of ['es', 'en']) {
  test(`the ${locale} instructions know how to reach Angel`, () => {
    const prompt = fs.readFileSync(
      path.join(repo, 'content/memory/core', `system-prompt.${locale}.md`),
      'utf8'
    )
    assert.ok(prompt.includes(EMAIL))
    assert.ok(prompt.includes(LINKEDIN_URL))
  })
}
