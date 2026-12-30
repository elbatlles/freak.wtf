import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getChatModel } from './chat-model'

test('answers with a model that is not about to be shut down', () => {
  const { id, providerOptions } = getChatModel(undefined)
  assert.equal(id, 'gpt-6-luna')
  // It thinks by default, and visitors would wait and pay for it
  assert.equal(providerOptions?.openai.reasoningEffort, 'none')
})

test('another model can be chosen, without the settings of this one', () => {
  assert.deepEqual(getChatModel('gpt-4.1-mini'), { id: 'gpt-4.1-mini' })
})
