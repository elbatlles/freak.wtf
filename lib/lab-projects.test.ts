import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getLabScreens } from './lab-projects'

const project = {
  name: 'some-project',
  since: '2026',
  field: 'Some field',
  description: { es: 'un texto', en: 'some text' },
  href: 'https://project.example'
}

test('a locked screen shows nothing but its clue', () => {
  assert.deepEqual(getLabScreens('es', [{ clue: 'coin', project: null }]), [
    { clue: 'coin', project: null }
  ])
})

test('an open screen shows the project in the language of the page', () => {
  const open = [{ clue: 'coin' as const, project }]
  assert.deepEqual(getLabScreens('en', open), [
    { clue: 'coin', project: { ...project, description: 'some text' } }
  ])
  for (const locale of ['es', undefined]) {
    const [screen] = getLabScreens(locale, open)
    assert.equal(screen.project?.description, 'un texto')
  }
})

test('a project without a website has a null link', () => {
  const { href, ...noSite } = project
  const [screen] = getLabScreens('es', [{ clue: 'coin', project: noSite }])
  assert.equal(screen.project?.href, null)
})

test('there is one screen for each clue of the video, in its order', () => {
  assert.deepEqual(
    getLabScreens('es').map(screen => screen.clue),
    ['shield', 'squat', 'coin']
  )
})
