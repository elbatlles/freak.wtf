import { Box, chakra, Flex, Input, Link, Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import {
  type FormEvent,
  type Ref,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import { explain } from '../../lib/chat-client'
import type { Page } from '../../lib/companion/instincts'
import { setCompanionOut } from '../../lib/companion/preference'
import type { Seen } from '../../lib/companion/seen'
import { EMAIL } from '../../lib/contact'
import { TypingDots } from '../home/HeroChat/ChatBubble'
import { renderWithLinks } from '../home/HeroChat/RichText'
import { Bubble } from './Bubble'
import type { useAskAngel } from './useAskAngel'

interface AskBubbleProps
  extends Pick<ReturnType<typeof useAskAngel>, 'exchange' | 'ask'> {
  ref: Ref<HTMLDivElement>
  page: Page
  seen: Seen
  onClose: () => void
}

/** Asks Angel about whatever is on the screen, wherever he is */
export const AskBubble = ({
  ref,
  page,
  seen,
  exchange,
  ask,
  onClose
}: AskBubbleProps) => {
  const t = useTranslations('companion')
  const tChat = useTranslations('chat')
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const answerRef = useRef<HTMLDivElement>(null)

  const isBusy = exchange?.isBusy ?? false
  const error = exchange?.error
  const isResting = error?.problem === 'resting'
  const questions = t.raw(`ask.questions.${page}`) as string[]

  useEffect(() => {
    // On phones it would bring up the keyboard and hide half of the page
    if (window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus({ preventScroll: true })
    }
  }, [])

  // Keeps the newest words in view
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs as he talks
  useLayoutEffect(() => {
    const box = answerRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [exchange])

  const submit = async (question: string) => {
    if (!question.trim() || isBusy) return
    setInput('')
    await ask(question.trim(), seen)
  }

  // Nobody should have to write it again because of a failure
  useEffect(() => {
    if (error) setInput(current => current || exchange.question)
  }, [error, exchange])

  return (
    <Bubble
      ref={ref}
      role="dialog"
      aria-label={t('ask.open')}
      w="290px"
      maxW="calc(100vw - 16px)"
      p={3}
      pointerEvents="auto"
      onKeyDown={event => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <Flex justify="space-between" gap={2} mb={2} color="gray.400">
        <Text truncate>
          {t('ask.about', { subject: seen.subject || seen.page })}
        </Text>
        <chakra.button
          type="button"
          aria-label={t('ask.close')}
          px={1}
          my={-1}
          fontSize="md"
          lineHeight={1}
          cursor="pointer"
          _hover={{ color: 'phosphor.300' }}
          onClick={onClose}
        >
          ×
        </chakra.button>
      </Flex>

      {exchange && (
        <Text mb={2} color="gray.300" overflowWrap="anywhere">
          › {exchange.question}
        </Text>
      )}
      <Box
        ref={answerRef}
        aria-live="polite"
        aria-busy={isBusy}
        maxH="min(170px, 24vh)"
        overflowY="auto"
        overflowWrap="anywhere"
        whiteSpace="pre-wrap"
        css={{
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(96, 224, 128, 0.4) transparent'
        }}
      >
        {!exchange && t('ask.hello')}
        {error && explain(error, tChat)}
        {exchange?.answer && renderWithLinks(exchange.answer)}
        {isBusy && !exchange.answer && <TypingDots label={tChat('thinking')} />}
      </Box>

      {isResting ? (
        <Link
          display="inline-block"
          mt={3}
          px={3}
          py={1}
          bg="phosphor.400"
          color="#0a0e0b"
          _hover={{ bg: 'phosphor.300', textDecoration: 'none' }}
          href={`mailto:${EMAIL}`}
        >
          {tChat('writeEmail')}
        </Link>
      ) : (
        <>
          {!exchange && (
            <Flex wrap="wrap" gap={2} mt={3}>
              {questions.map(question => (
                <chakra.button
                  key={question}
                  type="button"
                  px={2}
                  py={1}
                  textAlign="left"
                  border="1px solid"
                  borderColor="phosphor.700"
                  cursor="pointer"
                  _hover={{ borderColor: 'phosphor.400' }}
                  onClick={() => submit(question)}
                >
                  {question}
                </chakra.button>
              ))}
            </Flex>
          )}
          <Flex
            as="form"
            mt={3}
            gap={2}
            onSubmit={(event: FormEvent) => {
              event.preventDefault()
              submit(input)
            }}
          >
            <Input
              ref={inputRef}
              aria-label={t('ask.placeholder')}
              placeholder={t('ask.placeholder')}
              value={input}
              onChange={event => setInput(event.target.value)}
              maxLength={300}
              autoComplete="off"
              enterKeyHint="send"
              flex={1}
              minW={0}
              h={8}
              px={2}
              // Under 16px, phones zoom in when the field gets the focus
              fontSize={{ base: '16px', md: 'xs' }}
              color="gray.50"
              bg="rgba(255, 255, 255, 0.06)"
              border="1px solid"
              borderColor="phosphor.700"
              borderRadius={0}
              _placeholder={{ color: 'gray.400' }}
              _focusVisible={{ borderColor: 'phosphor.400', outline: 'none' }}
            />
            <chakra.button
              type="submit"
              aria-label={tChat('send')}
              disabled={isBusy || !input.trim()}
              px={3}
              bg="phosphor.400"
              color="#0a0e0b"
              cursor="pointer"
              _hover={{ bg: 'phosphor.300' }}
              _disabled={{ opacity: 0.35, cursor: 'default' }}
            >
              ↑
            </chakra.button>
          </Flex>
        </>
      )}

      <Flex justify="space-between" gap={3} mt={2} color="gray.400">
        <Text fontSize="10px">{t('ask.note')}</Text>
        <chakra.button
          type="button"
          flexShrink={0}
          fontSize="10px"
          textDecoration="underline"
          cursor="pointer"
          _hover={{ color: 'phosphor.300' }}
          onClick={() => setCompanionOut(false)}
        >
          {t('sendHome')}
        </chakra.button>
      </Flex>
    </Bubble>
  )
}
