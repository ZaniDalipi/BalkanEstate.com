import Anthropic from '@anthropic-ai/sdk';
import { assertWithinBudget, recordSpend } from './spendGuard';

/**
 * The one place that talks to Claude.
 *
 * Haiku is the default: these features run often on simple tasks, and were
 * moved here to cut cost. CLAUDE_TEXT_MODEL picks another model without a code
 * deploy (it must be one that supports `effort` and structured outputs).
 */
const DEFAULT_MODEL = 'claude-haiku-5-5';
const claudeModel = (): string => process.env.CLAUDE_TEXT_MODEL || DEFAULT_MODEL;

/** Ceiling for one answer, thinking included. Only tokens actually written are billed. */
const MAX_TOKENS = 16_000;
const TIMEOUT_MS = 120_000;
/** For answers a person is looking at the screen for. */
export const WAITING_TIMEOUT_MS = 45_000;

export const isClaudeConfigured = (): boolean => !!process.env.ANTHROPIC_API_KEY;

let client: Anthropic | null = null;
const getClient = (): Anthropic => {
  if (!isClaudeConfigured()) throw new Error('ANTHROPIC_API_KEY is not configured');
  // The SDK reads the key from the environment and retries 429, 5xx and network errors itself.
  client ??= new Anthropic({ timeout: TIMEOUT_MS });
  return client;
};

export interface ClaudeRequest {
  /** Short name for the logs, e.g. "listing analysis". */
  feature: string;
  /** The user the request is made for; their spend is counted. */
  account: string;
  /** Our instructions, when `content` holds what people wrote. Never put text from a person or a listing in here. */
  instructions?: string;
  /** One message, or a talk that ends with the person's message. */
  content: string | Anthropic.ContentBlockParam[] | { turns: Anthropic.MessageParam[] };
  /** Shorter where somebody waits for the answer. */
  timeoutMs?: number;
}

const messagesOf = (content: ClaudeRequest['content']): Anthropic.MessageParam[] =>
  typeof content === 'object' && 'turns' in content ? content.turns : [{ role: 'user', content }];

const ask = async (
  { feature, account, instructions, content, timeoutMs = TIMEOUT_MS }: ClaudeRequest,
  format?: Anthropic.JSONOutputFormat,
): Promise<string> => {
  const claude = getClient();
  const model = claudeModel();
  await assertWithinBudget(account);
  const response = await claude.messages.create({
    model,
    max_tokens: MAX_TOKENS,
    output_config: { effort: 'low', ...(format && { format }) },
    ...(instructions && { system: instructions }),
    messages: messagesOf(content),
  }, { timeout: timeoutMs });

  // Before the stop reason is looked at: an unusable answer is billed as well.
  const { input_tokens, output_tokens } = response.usage;
  await recordSpend({ feature, account, model, inputTokens: input_tokens, outputTokens: output_tokens });

  // A refusal or a cut-off answer is a normal HTTP 200, so the stop reason decides.
  if (response.stop_reason !== 'end_turn') {
    throw new Error(`Claude gave no usable ${feature}: ${response.stop_reason}`);
  }
  // Thinking blocks may come first, so pick by type and not by position.
  const text = response.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('').trim();
  if (!text) throw new Error(`Claude returned an empty ${feature}`);
  return text;
};

/** Ask for prose. */
export const askForText = (request: ClaudeRequest): Promise<string> => ask(request);

/** Ask for JSON. The API holds the answer to `schema`, so `T` must describe the same shape. */
export const askForJson = async <T>(request: ClaudeRequest, schema: Record<string, unknown>): Promise<T> =>
  JSON.parse(await ask(request, { type: 'json_schema', schema })) as T;
