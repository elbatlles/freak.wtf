import { MAX_SEEN_REST, MAX_SEEN_TEXT, type Seen } from './seen'

const HEADINGS = 'h1, h2, h3, h4'
const BLOCKS = `${HEADINGS}, p, li, pre, blockquote`

const textOf = (element: Element | null | undefined) =>
  (element as HTMLElement | null)?.innerText.replace(/\s+/g, ' ').trim() ?? ''

/** What can be read on the page without scrolling */
const readScreen = (main: Element) => {
  const lines: string[] = []
  let length = 0
  for (const block of main.querySelectorAll(BLOCKS)) {
    // A list item with paragraphs inside would be read twice
    if (block.querySelector(BLOCKS)) continue
    const { top, bottom } = block.getBoundingClientRect()
    if (bottom < 0 || top > window.innerHeight) continue
    const line = textOf(block)
    if (!line) continue
    lines.push(line)
    length += line.length
    if (length > MAX_SEEN_TEXT) break
  }
  return lines.join('\n')
}

/**
 * What the visitor has in front of them.
 *
 * @param spot - the `data-spot` they are looking at, if there is one
 */
export const lookAround = (spot: Element | null): Seen => {
  const main = document.querySelector('main') ?? document.body
  const heading = spot?.querySelector(HEADINGS)
  return {
    page: textOf(main.querySelector('h1')) || document.title,
    subject: textOf(heading),
    text: (spot ? textOf(spot) : readScreen(main)).slice(0, MAX_SEEN_TEXT),
    rest: spot ? '' : textOf(main).slice(0, MAX_SEEN_REST)
  }
}
