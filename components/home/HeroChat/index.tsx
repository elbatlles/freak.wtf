import { Box, chakra, Flex, Input, Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import {
  type FormEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import { hoursToWait } from '../../../lib/chat-wait'
import { ChatBubble, Face, TypingDots } from './ChatBubble'
import { renderWithLinks } from './RichText'
import type { HeroChatProps, Message } from './types'
import { useGhostTyping } from './useGhostTyping'

const SUGGESTIONS = 3
// What the model gets to remember of the conversation
const HISTORY_LIMIT = 20

/** Ask Angel's notes. The avatar next to it acts out what happens here. */
export const HeroChat = ({
  locale = 'en',
  isInviting = false,
  onEvent
}: HeroChatProps) => {
  const t = useTranslations('chat')
  const examples = t.raw('examples') as string[]

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const historyRef = useRef<Pick<Message, 'role' | 'content'>[]>([])

  const isFresh = messages.length === 0
  const ghost = useGhostTyping(isInviting && isFresh, examples)

  const reset = useCallback(() => {
    setMessages([])
    historyRef.current = []
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  // Keeps the newest words in view
  useLayoutEffect(() => {
    const list = scrollRef.current
    if (list && messages.length > 0) list.scrollTop = list.scrollHeight
  }, [messages])

  const sendMessage = useCallback(
    async (text: string) => {
      const content = text.trim()
      if (!content || busy) return

      const answerId = crypto.randomUUID()
      const updateAnswer = (patch: Partial<Message>) =>
        setMessages(prev =>
          prev.map(m => (m.id === answerId ? { ...m, ...patch } : m))
        )
      const fail = (reason: string) => {
        onEvent?.({ type: 'failed' })
        updateAnswer({ content: reason, streaming: false })
      }

      setInput('')
      setMessages(prev => [
        ...prev,
        { id: crypto.randomUUID(), role: 'user', content },
        { id: answerId, role: 'assistant', content: '', streaming: true }
      ])
      setBusy(true)
      onEvent?.({ type: 'asked' })

      const turn = [...historyRef.current, { role: 'user' as const, content }]
      try {
        const res = await fetch('/api/terminal/invoke', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: turn, locale })
        })

        if (!res.ok || !res.body) {
          const hours = hoursToWait(res.headers)
          if (res.status !== 429) fail(t('errorConnect'))
          else if (hours > 0) fail(t('errorDailyLimit', { hours }))
          else fail(t('errorTooMany'))
          return
        }

        const hasNotes = Number(res.headers.get('X-Memory-Notes')) > 0
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let answer = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          if (!answer) onEvent?.({ type: 'answering', hasNotes })
          answer += decoder.decode(value, { stream: true })
          updateAnswer({ content: answer })
        }
        answer += decoder.decode()

        // The connection can close before a single word gets here
        if (!answer.trim()) {
          fail(t('errorConnect'))
          return
        }
        updateAnswer({ content: answer, streaming: false })
        onEvent?.({ type: 'answered', length: answer.length })
        historyRef.current = [
          ...turn,
          { role: 'assistant' as const, content: answer }
        ].slice(-HISTORY_LIMIT)
      } catch {
        fail(t('errorDisconnect'))
      } finally {
        setBusy(false)
        inputRef.current?.focus({ preventScroll: true })
      }
    },
    [busy, locale, onEvent, t]
  )

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    sendMessage(input)
  }

  return (
    <Flex
      direction="column"
      w="full"
      // Phones have little room: there it opens up once there is a conversation
      h={{ base: isFresh ? '320px' : '400px', md: '320px' }}
      css={{
        // Next to the largest version of the office
        '@media (min-width: 1280px) and (min-height: 860px)': {
          height: '430px'
        }
      }}
      transition="height 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)"
      bg="rgba(12, 18, 14, 0.92)"
      border="1px solid"
      borderColor="rgba(96, 224, 128, 0.28)"
      borderRadius="xl"
      overflow="hidden"
      boxShadow="0 16px 48px rgba(0, 0, 0, 0.5), 0 0 32px rgba(96, 224, 128, 0.05)"
      fontSize="sm"
    >
      <Flex
        align="center"
        gap={3}
        px={4}
        py={2}
        flexShrink={0}
        borderBottom="1px solid rgba(96, 224, 128, 0.15)"
      >
        <Face size={30} />
        <Box flex={1} minW={0}>
          <Text fontWeight="semibold" color="gray.50" lineHeight={1.3}>
            {t('title')}
          </Text>
          <Text fontSize="xs" color="gray.400" lineHeight={1.3} truncate>
            {t('subtitle')}
          </Text>
        </Box>
        {!isFresh && (
          <chakra.button
            type="button"
            fontSize="xs"
            color="phosphor.300"
            cursor="pointer"
            _hover={{ textDecoration: 'underline' }}
            _disabled={{ opacity: 0.4, cursor: 'default' }}
            disabled={busy}
            onClick={reset}
          >
            {t('reset')}
          </chakra.button>
        )}
      </Flex>

      <Flex
        ref={scrollRef}
        role="log"
        aria-label={t('title')}
        aria-busy={busy}
        direction="column"
        gap={3}
        flex={1}
        minH={0}
        overflowY="auto"
        px={4}
        py={3}
        css={{
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(96, 224, 128, 0.25) transparent'
        }}
      >
        <ChatBubble from="assistant">{t('welcome')}</ChatBubble>
        {isFresh && (
          <Flex wrap="wrap" gap={2} pl={10}>
            {examples.slice(0, SUGGESTIONS).map(example => (
              <chakra.button
                key={example}
                type="button"
                px={3}
                py={1.5}
                textAlign="left"
                fontSize="xs"
                color="phosphor.200"
                border="1px solid"
                borderColor="phosphor.700"
                borderRadius="full"
                cursor="pointer"
                _hover={{
                  bg: 'rgba(96, 224, 128, 0.1)',
                  borderColor: 'phosphor.400'
                }}
                onClick={() => sendMessage(example)}
              >
                {example}
              </chakra.button>
            ))}
          </Flex>
        )}
        {messages.map(({ id, role, content, streaming }) => (
          <ChatBubble key={id} from={role}>
            {streaming && !content ? (
              <TypingDots label={t('thinking')} />
            ) : role === 'assistant' ? (
              renderWithLinks(content)
            ) : (
              content
            )}
          </ChatBubble>
        ))}
      </Flex>

      <Flex
        as="form"
        onSubmit={handleSubmit}
        align="center"
        gap={2}
        p={2}
        flexShrink={0}
        borderTop="1px solid rgba(96, 224, 128, 0.12)"
      >
        <Input
          ref={inputRef}
          aria-label={t('placeholder')}
          placeholder={ghost ? `${ghost}▮` : t('placeholder')}
          value={input}
          onChange={event => {
            setInput(event.target.value)
            onEvent?.({ type: 'typing' })
          }}
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="send"
          flex={1}
          h={10}
          px={3}
          // Under 16px, phones zoom in when the field gets the focus
          fontSize={{ base: 'md', md: 'sm' }}
          color="gray.50"
          bg="rgba(255, 255, 255, 0.05)"
          border="1px solid transparent"
          borderRadius="lg"
          _placeholder={{ color: 'gray.400' }}
          _focusVisible={{ borderColor: 'phosphor.700', outline: 'none' }}
        />
        <chakra.button
          type="submit"
          aria-label={t('send')}
          disabled={busy || !input.trim()}
          display="flex"
          alignItems="center"
          justifyContent="center"
          flexShrink={0}
          w={10}
          h={10}
          borderRadius="lg"
          bg="phosphor.400"
          color="#0a0e0b"
          cursor="pointer"
          _hover={{ bg: 'phosphor.300' }}
          _disabled={{ opacity: 0.35, cursor: 'default' }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </chakra.button>
      </Flex>
    </Flex>
  )
}
