import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { askAngel, type ChatError, explain } from './chat-client'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const answerWith = (respond: () => Response) => {
  globalThis.fetch = async () => respond()
}
const ask = (extra = {}) =>
  askAngel({
    messages: [{ role: 'user', content: 'Hi' }],
    locale: 'en',
    ...extra
  })
const problem = async () => {
  const error = await ask().then(
    () => assert.fail('It should not answer'),
    (reason: ChatError) => reason
  )
  return [error.problem, error.hours]
}

test('hands over the answer as it arrives', async () => {
  answerWith(
    () => new Response('Hello there', { headers: { 'X-Memory-Notes': '4' } })
  )
  const heard: unknown[] = []
  const answer = await ask({
    onStart: (notes: number) => heard.push(notes),
    onText: (text: string) => heard.push(text)
  })
  assert.equal(answer, 'Hello there')
  assert.deepEqual(heard, [4, 'Hello there'])
})

test('tells apart running out of credit from a passing failure', async () => {
  answerWith(() => Response.json({ code: 'resting' }, { status: 503 }))
  assert.deepEqual(await problem(), ['resting', 0])
  answerWith(() => Response.json({ code: 'failed' }, { status: 500 }))
  assert.deepEqual(await problem(), ['connect', 0])
  answerWith(() => new Response('<html>Bad gateway</html>', { status: 502 }))
  assert.deepEqual(await problem(), ['connect', 0])
})

test('tells a short wait from one of hours', async () => {
  const wait = (seconds: string) => () =>
    new Response('{}', { status: 429, headers: { 'Retry-After': seconds } })
  answerWith(wait('20'))
  assert.deepEqual(await problem(), ['tooMany', 0])
  answerWith(wait('7300'))
  assert.deepEqual(await problem(), ['dailyLimit', 3])
})

test('an empty or broken answer is a failure', async () => {
  answerWith(() => new Response(''))
  assert.deepEqual(await problem(), ['connect', 0])
  answerWith(
    () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('Half an ans'))
          },
          pull(controller) {
            controller.error(new Error('Cut'))
          }
        })
      )
  )
  assert.deepEqual(await problem(), ['disconnect', 0])
  answerWith(() => {
    throw new TypeError('Failed to fetch')
  })
  assert.deepEqual(await problem(), ['disconnect', 0])
})

test('every problem has words in both languages', async () => {
  for (const locale of ['es', 'en']) {
    const { default: messages } = await import(`../messages/${locale}.json`)
    for (const name of [
      'resting',
      'tooMany',
      'dailyLimit',
      'connect',
      'disconnect'
    ] as const) {
      const words = explain(
        { problem: name, hours: 0 } as ChatError,
        key => messages.chat[key]
      )
      assert.ok(words, `${locale} ${name}`)
    }
  }
})
