import http from 'http';
import type { AddressInfo } from 'net';

/** The parts of a sent request the tests look at. */
export interface Sent {
  model: string;
  output_config: { effort: string; format?: { type: string; schema: { required: string[]; additionalProperties: boolean } } };
  system?: { text: string; cache_control?: { type: string } }[];
  messages: { content: string | { type: string; text?: string; source?: { media_type: string; data: string } }[] }[];
}

/** Every request since the test began. */
export const sent: Sent[] = [];

let answer: { content: unknown[]; stop_reason: string };

/** What Claude answers from now on. */
export const say = (text: string, stop_reason = 'end_turn'): void => {
  // A thinking block comes first, as it does when the model thinks.
  answer = { content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text, citations: null }], stop_reason };
};

/** Points the real SDK at a local stand-in for the Claude API, for the whole test file. */
export const useFakeClaude = (): void => {
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const request = JSON.parse(body) as Sent;
      sent.push(request);
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({
        id: 'msg_1', type: 'message', role: 'assistant', model: request.model, stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 5 }, ...answer,
      }));
    });
  });

  beforeAll(async () => {
    await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
    process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise((resolve) => { server.close(resolve); }));
  beforeEach(() => {
    sent.length = 0;
    process.env.ANTHROPIC_API_KEY = 'test-key';
    delete process.env.CLAUDE_TEXT_MODEL;
  });
};
