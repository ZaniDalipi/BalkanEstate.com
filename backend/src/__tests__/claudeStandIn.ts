import http from 'http';
import type { AddressInfo } from 'net';

/** The parts of a sent request the tests look at. */
export interface SentToClaude {
  model: string;
  system?: string;
  output_config: { effort: string; format?: { schema: object } };
  messages: { role: string; content: string }[];
}

/** A local stand-in for the Claude API, reached through the real SDK. Call it at the top of a test file. */
export const claudeStandIn = () => {
  const sent: SentToClaude[] = [];
  let reply = { status: 200, text: '' };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      sent.push(JSON.parse(body));
      res.writeHead(reply.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(reply.status === 200
        ? { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'text', text: reply.text, citations: null }] }
        : { type: 'error', error: { type: 'invalid_request_error', message: reply.text } }));
    });
  });
  beforeAll(async () => {
    await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
    process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    process.env.ANTHROPIC_API_KEY = 'made-up-for-tests';
  });
  afterAll(() => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }));
  beforeEach(() => { sent.length = 0; });
  return {
    sent,
    say: (answer: unknown) => { reply = { status: 200, text: typeof answer === 'string' ? answer : JSON.stringify(answer) }; },
    fail: (text: string) => { reply = { status: 400, text }; },
  };
};
