import { APICallError, RetryError } from 'ai'

/**
 * What OpenAI answers when there is no money left, whether the balance ran out
 * or a spending limit was reached. Trying again does not help.
 *
 * @see https://developers.openai.com/api/docs/guides/error-codes.md
 */
const NO_CREDIT =
  /insufficient_quota|credit_balance_exhausted|(?:spend|usage)_limit_exceeded/

const REST_MS = 10 * 60_000

// Lives in the memory of each server instance, like the visitors' limits
let restingUntil = 0

/** Nobody but the owner can fix it: no credit left, or a key that is not valid */
export const needsOwner = (error: unknown): boolean => {
  if (RetryError.isInstance(error)) return needsOwner(error.lastError)
  if (APICallError.isInstance(error)) {
    return (
      error.statusCode === 401 ||
      NO_CREDIT.test(`${error.responseBody} ${JSON.stringify(error.data)}`)
    )
  }
  // Once the answer has started, the provider sends the plain error it got
  return NO_CREDIT.test(JSON.stringify(error) ?? '')
}

/** Stops calling the model for a while, so visitors get a quick answer */
export const letModelRest = (now = Date.now()) => {
  restingUntil = now + REST_MS
}

export const isModelResting = (now = Date.now()) => now < restingUntil
