import Anthropic from '@anthropic-ai/sdk'
import { buildUserTurn, SYSTEM_PROMPT, type PromptSource } from '../../src/lib/rag/prompt.ts'
import type { AskLang, RagUsage } from '../../src/lib/rag/types.ts'

/**
 * The one call to Claude that 問手冊 makes (E12), shared by the endpoint and the eval script so
 * that what is measured is what is served. A single Messages API request: no tools, no agent loop.
 */

export const DEFAULT_MODEL = 'claude-haiku-5-5'

export interface AskOptions {
  model: string
  /** The ceiling on one reply, thinking included: it bounds the worst-case cost of a question */
  maxTokens: number
  question: string
  sources: PromptSource[]
  lang: AskLang
  /** Mark the sources as a prompt-cache prefix (the full-context baseline sends the same ones every time) */
  cacheSources?: boolean
}

export interface AskResult {
  reply: string
  usage: RagUsage
  /** `refusal`: the model's safety system declined; `max_tokens`: the reply was cut at the ceiling */
  stopReason: string | null
}

export const createClient = (apiKey: string) => new Anthropic({ apiKey, maxRetries: 1, timeout: 30_000 })

export async function askClaude(client: Anthropic, options: AskOptions): Promise<AskResult> {
  const turn = buildUserTurn(options.question, options.sources, options.lang)
  const response = await client.messages.create({
    model: options.model,
    max_tokens: options.maxTokens,
    // Fixed here, never taken from the request (prompt injection)
    system: SYSTEM_PROMPT,
    // Reading a few sections and quoting them is not hard reasoning: low effort keeps it fast and cheap
    output_config: { effort: 'low' },
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: turn.sources, ...(options.cacheSources && { cache_control: { type: 'ephemeral' as const } }) },
          { type: 'text', text: turn.question },
        ],
      },
    ],
  })
  const reply = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('')
  return {
    reply,
    stopReason: response.stop_reason,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
      cacheWriteTokens: response.usage.cache_creation_input_tokens ?? 0,
    },
  }
}
