import fs from 'node:fs'
import path from 'node:path'
import { createOpenAI } from '@ai-sdk/openai'
import { cosineSimilarity, embed } from 'ai'
import { globSync } from 'glob'
import matter from 'gray-matter'

const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY })
const embeddingModel = () => openai.textEmbeddingModel('text-embedding-3-small')

export type MemoryType = 'core' | 'timeline' | 'project' | 'note'
export type IntentSignal = 'technical' | 'product' | 'personal' | 'reflective'

export interface MemoryDocument {
  id: string
  title: string
  type: MemoryType
  period: string
  themes: string[]
  signals: IntentSignal[]
  priority: number
  confidence: 'high' | 'medium' | 'low'
  body: string
  sourcePath: string
}

const MEMORY_ROOT = path.join(process.cwd(), 'content', 'memory')
const normalize = (value: string) => value.toLowerCase().trim()

const stripMarkdown = (value: string) =>
  value
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[>#*_~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const asArray = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(String)
  if (typeof value === 'string' && value.trim()) return [value]
  return []
}

// --- Caches ---

let documentCache: MemoryDocument[] | null = null
const systemPromptCache: Partial<Record<'en' | 'es', string>> = {}
let embeddingStore: { id: string; embedding: number[] }[] | null = null

export const loadSystemPrompt = (locale: 'en' | 'es'): string => {
  if (systemPromptCache[locale]) return systemPromptCache[locale] ?? ''
  const filePath = path.join(MEMORY_ROOT, 'core', `system-prompt.${locale}.md`)
  if (!fs.existsSync(filePath)) return ''
  const { content } = matter(fs.readFileSync(filePath, 'utf8'))
  systemPromptCache[locale] = content.trim()
  return systemPromptCache[locale] ?? ''
}

const loadEmbeddingStore = () => {
  if (embeddingStore) return embeddingStore
  const p = path.join(MEMORY_ROOT, 'embeddings.json')
  if (!fs.existsSync(p)) return []
  embeddingStore = JSON.parse(fs.readFileSync(p, 'utf8'))
  return embeddingStore ?? []
}

export const loadMemoryDocuments = (): MemoryDocument[] => {
  if (documentCache) return documentCache

  documentCache = globSync('**/*.md', { cwd: MEMORY_ROOT, absolute: true })
    .filter(f => !path.basename(f).startsWith('system-prompt'))
    .map(filePath => {
      const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
      const dir = path.basename(path.dirname(filePath))
      const type: MemoryType =
        dir === 'projects'
          ? 'project'
          : dir === 'notes'
            ? 'note'
            : dir === 'timeline'
              ? 'timeline'
              : 'core'

      return {
        id: String(data.id || path.basename(filePath, '.md')),
        title: String(data.title || path.basename(filePath, '.md')),
        type: (data.type as MemoryType) || type,
        period: String(data.period || 'unknown'),
        themes: asArray(data.themes).map(normalize),
        signals: asArray(data.signals)
          .map(normalize)
          .filter(Boolean) as IntentSignal[],
        priority: Number(data.priority || 3),
        confidence: (data.confidence as 'high' | 'medium' | 'low') || 'medium',
        body: stripMarkdown(content),
        sourcePath: filePath.replace(`${process.cwd()}/`, '')
      }
    })

  return documentCache
}

const pickConfidence = (score: number): 'high' | 'medium' | 'low' =>
  score >= 0.2 ? 'high' : score >= 0.12 ? 'medium' : 'low'

export const selectMemoryContext = async (
  query: string,
  count = 4
): Promise<{
  docs: MemoryDocument[]
  confidence: 'high' | 'medium' | 'low'
}> => {
  const docs = loadMemoryDocuments()
  const store = loadEmbeddingStore()

  const { embedding: queryEmbedding } = await embed({
    model: embeddingModel(),
    value: query,
    maxRetries: 1
  })

  const sorted = docs
    .map(doc => {
      const entry = store.find(e => e.id === doc.id)
      return {
        doc,
        score: entry ? cosineSimilarity(queryEmbedding, entry.embedding) : 0
      }
    })
    .sort((a, b) => b.score - a.score)

  const selected = sorted.slice(0, count)
  return {
    docs: selected.map(s => s.doc),
    confidence: pickConfidence(selected[0]?.score ?? 0)
  }
}
