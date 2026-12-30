import assert from 'node:assert/strict'
import { test } from 'node:test'
import { APICallError, RetryError } from 'ai'
import { isModelResting, letModelRest, needsOwner } from './model-rest'

const apiError = (statusCode: number, code: string, type?: string) => {
  const data = { error: { message: 'Whatever', type, code } }
  return new APICallError({
    message: 'Whatever',
    url: 'https://api.openai.com/v1/responses',
    requestBodyValues: {},
    statusCode,
    responseBody: JSON.stringify(data),
    data
  })
}

test('recognises every way of running out of credit', () => {
  for (const code of [
    'credit_balance_exhausted',
    'organization_spend_limit_exceeded',
    'project_spend_limit_exceeded',
    'api_key_spend_limit_exceeded',
    'organization_usage_limit_exceeded',
    'insufficient_quota'
  ]) {
    assert.equal(needsOwner(apiError(429, code)), true, code)
  }
  assert.equal(
    needsOwner(apiError(429, 'new_code', 'insufficient_quota')),
    true
  )
})

test('recognises it after the retries and in the middle of an answer', () => {
  const error = apiError(429, 'credit_balance_exhausted')
  const retried = new RetryError({
    message: 'Failed after 2 attempts',
    reason: 'maxRetriesExceeded',
    errors: [error, error]
  })
  assert.equal(needsOwner(retried), true)
  assert.equal(
    needsOwner({ type: 'error', error: { code: 'insufficient_quota' } }),
    true
  )
})

test('a wrong key is also for the owner to fix', () => {
  assert.equal(needsOwner(apiError(401, 'invalid_api_key')), true)
})

test('passing problems are not taken for a lack of credit', () => {
  assert.equal(needsOwner(apiError(429, 'rate_limit_exceeded')), false)
  assert.equal(
    needsOwner(apiError(429, 'slow_down', 'rate_limit_error')),
    false
  )
  assert.equal(needsOwner(apiError(503, 'server_is_overloaded')), false)
  assert.equal(needsOwner(new Error('Timeout')), false)
  assert.equal(needsOwner(undefined), false)
})

test('the model rests for ten minutes and then gets another chance', () => {
  assert.equal(isModelResting(0), false)
  letModelRest(1_000)
  assert.equal(isModelResting(1_000 + 599_999), true)
  assert.equal(isModelResting(1_000 + 600_000), false)
})
