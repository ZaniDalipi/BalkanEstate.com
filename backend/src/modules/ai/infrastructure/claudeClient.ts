import Anthropic from '@anthropic-ai/sdk';
import { apiLogger } from '../../../infrastructure/logging/logger';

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
  /** Long instructions that are the same on every call: cached, so a repeat within minutes costs a tenth. */
  instructions?: string;
  content: string | Anthropic.ContentBlockParam[];
}

const ask = async (
  { feature, instructions, content }: ClaudeRequest,
  format?: Anthropic.JSONOutputFormat,
): Promise<string> => {
  const response = await getClient().messages.create({
    model: claudeModel(),
    max_tokens: MAX_TOKENS,
    output_config: { effort: 'low', ...(format && { format }) },
    ...(instructions && { system: [{ type: 'text' as const, text: instructions, cache_control: { type: 'ephemeral' as const } }] }),
    messages: [{ role: 'user', content }],
  });

  const { input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens } = response.usage;
  apiLogger.info(
    `Claude ${feature}: ${response.model}, ${input_tokens} tokens in, ${output_tokens} out, ` +
    `cache ${cache_read_input_tokens ?? 0} read, ${cache_creation_input_tokens ?? 0} written`,
  );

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
