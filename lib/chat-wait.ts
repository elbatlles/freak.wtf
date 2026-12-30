/**
 * Hours until the chat takes another message, out of a 429 answer.
 *
 * @returns 0 when it is a matter of seconds
 */
export const hoursToWait = (headers: Headers): number => {
  const seconds = Number(headers.get('Retry-After'))
  return seconds > 60 ? Math.ceil(seconds / 3600) : 0
}
