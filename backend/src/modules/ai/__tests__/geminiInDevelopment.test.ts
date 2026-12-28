process.env.GOOGLE_AI_API_KEY = 'made-up-for-tests';
const mockGenerate = jest.fn();
const mockClient = jest.fn(() => ({ models: { generateContent: mockGenerate } }));
jest.mock('@google/genai', () => ({ ...jest.requireActual('@google/genai'), GoogleGenAI: mockClient }));

import request from 'supertest';
import { appWith, signInAs } from '../../../__tests__/security/helpers';
import aiRoutes from '../../../routes/aiRoutes';
import User from '../../../models/User';
import { restyleRoomImage } from '../../../services/geminiService';
import { isGeminiAllowed } from '../domain/geminiAccess';
import { isGeminiConfigured } from '../infrastructure/geminiClient';

const app = appWith('/ai', aiRoutes);
const inMode = (mode: string | undefined) => { if (mode === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = mode; };

beforeEach(() => { mockGenerate.mockReset(); mockClient.mockClear(); });
afterEach(() => inMode('test'));

describe('Gemini in development', () => {
  it.each([['production', true], ['staging', true], ['development', false], ['dev', false], [undefined, false]])('NODE_ENV %s: %s', (mode, allowed) => {
    inMode(mode);
    expect(isGeminiAllowed()).toBe(allowed);
    expect(isGeminiConfigured()).toBe(allowed);
  });

  it('asks Google for no picture, even with a key', async () => {
    inMode('development');
    await expect(restyleRoomImage('', 'image/jpeg', 'modern', 'Modern', 'x')).rejects.toThrow('switched off in development');
    expect(mockClient).not.toHaveBeenCalled();
  });

  it('says why in the answer and takes no use from the plan', async () => {
    const person = await signInAs();
    inMode('development');
    const room = await request(app).post('/ai/restyle-room').set(person.auth).send({ imageUrl: 'https://example.com/a.jpg', style: 'modern' });
    expect(room.status).toBe(503);
    expect(room.body.message).toContain('switched off in development');
    expect(room.body.message).toContain('ROOM_STYLER_PROVIDER=cloudflare');
    expect((await User.findById(person.id))!.roomStyleUsage?.monthlyCount ?? 0).toBe(0);
    expect(mockGenerate).not.toHaveBeenCalled();
  });
});
