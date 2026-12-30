import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { NextApiRequest, NextApiResponse } from 'next'
import { hoursToWait } from './chat-wait'
import { rejectIfTooMany, takeTurn } from './rate-limit'

const NOW = 1_700_000_000_000
const SECOND = 1_000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// Every test uses its own visitors: the count is shared by the whole module
const send = (visitor: string, times: number, from: number, gap: number) =>
  Array.from({ length: times }, (_, i) => takeTurn(visitor, from + i * gap))

test('lets 10 messages a minute through and says when the next one fits', () => {
  assert.deepEqual(send('minute', 10, NOW, SECOND), Array(10).fill(0))
  assert.equal(takeTurn('minute', NOW + 10 * SECOND), 50)
  assert.equal(takeTurn('minute', NOW + MINUTE), 0)
})

test('lets 30 messages a day through', () => {
  assert.deepEqual(send('day', 30, NOW, 10 * MINUTE), Array(30).fill(0))
  const later = NOW + 5 * HOUR
  assert.equal(takeTurn('day', later), (19 * HOUR) / SECOND)
  assert.equal(takeTurn('day', NOW + DAY), 0)
})

test('gives the longest wait when both limits are reached', () => {
  send('both', 20, NOW, 10 * MINUTE)
  const burst = NOW + 5 * HOUR
  assert.deepEqual(send('both', 10, burst, SECOND), Array(10).fill(0))
  assert.equal(takeTurn('both', burst + 10 * SECOND), (19 * HOUR) / SECOND - 10)
})

test('does not count the messages it turns down', () => {
  send('eager', 10, NOW, 0)
  send('eager', 50, NOW + SECOND, SECOND)
  assert.equal(takeTurn('eager', NOW + MINUTE), 0)
})

test('counts each visitor apart', () => {
  send('one', 10, NOW, 0)
  assert.ok(takeTurn('one', NOW) > 0)
  assert.equal(takeTurn('another', NOW), 0)
})

test('forgets the visitor unseen for longest when there are too many', () => {
  send('first', 10, NOW, 0)
  assert.ok(takeTurn('first', NOW) > 0)
  for (let i = 0; i < 5_000; i++) takeTurn(`crowd-${i}`, NOW)
  assert.equal(takeTurn('first', NOW), 0)
})

test('answers with a 429 and the seconds to wait', () => {
  const req = {
    headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1' },
    socket: {},
    body: { locale: 'es' }
  } as unknown as NextApiRequest
  const sent: { status?: number; body?: unknown; wait?: number } = {}
  const res = {
    setHeader: (name: string, value: string) => {
      if (name === 'Retry-After') sent.wait = Number(value)
    },
    status: (status: number) => {
      sent.status = status
      return res
    },
    json: (body: unknown) => {
      sent.body = body
    }
  } as unknown as NextApiResponse

  for (let i = 0; i < 10; i++) assert.equal(rejectIfTooMany(req, res), false)
  assert.deepEqual(sent, {})
  assert.equal(rejectIfTooMany(req, res), true)
  assert.equal(sent.status, 429)
  assert.deepEqual(sent.body, { message: 'Demasiados mensajes.' })
  assert.ok(sent.wait !== undefined && sent.wait > 0 && sent.wait <= 60)
})

test('tells a short wait from one of hours', () => {
  const hours = (wait?: string) =>
    hoursToWait(new Headers(wait ? { 'Retry-After': wait } : {}))
  assert.equal(hours('50'), 0)
  assert.equal(hours('60'), 0)
  assert.equal(hours('61'), 1)
  assert.equal(hours('3601'), 2)
  assert.equal(hours(), 0)
  assert.equal(hours('soon'), 0)
})
