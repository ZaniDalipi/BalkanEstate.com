import request from 'supertest';
import '../../../models/Property';
import Conversation from '../../../models/Conversation';
import Notification from '../../../models/Notification';
import conversationRoutes from '../../../routes/conversationRoutes';
import * as mail from '../../../services/emailService';
import { appWith, signInAs } from '../../../__tests__/security/helpers';
import { encodeId } from '../../../utils/idObfuscation';
import { getSocketInstance } from '../../../utils/socketInstance';

jest.mock('../../../services/emailService');
jest.mock('../../../utils/socketInstance', () => ({ getSocketInstance: jest.fn() }));

const app = appWith('/api/conversations', conversationRoutes);
const mailing = jest.mocked(mail.sendNewMessageNotification);

/** A stand-in for the open connections: remembers what was said in which rooms. */
const listen = () => {
  const heard: { rooms: string[]; event: string; data: { conversationId?: string; message?: Record<string, unknown> } }[] = [];
  const speaker = (rooms: string[]) => ({
    to: (room: string) => speaker([...rooms, room]),
    emit: (event: string, data: object) => { heard.push({ rooms, event, data }); },
  });
  jest.mocked(getSocketInstance).mockReturnValue(speaker([]) as unknown as ReturnType<typeof getSocketInstance>);
  return heard;
};

const chat = async () => {
  const [buyer, seller] = [await signInAs(), await signInAs({ role: 'private_seller' })];
  const id = String((await Conversation.create({ buyerId: buyer.id, sellerId: seller.id }))._id);
  const send = (text: string) => request(app).post(`/api/conversations/${id}/messages`).set(buyer.auth).send({ text });
  return { buyer, seller, id, send };
};
const until = async (check: () => Promise<boolean> | boolean) => {
  for (let i = 0; i < 100 && !(await check()); i += 1) await new Promise((done) => setTimeout(done, 20));
};

describe('a new message', () => {
  it('reaches both people without waiting for the email', async () => {
    const heard = listen();
    mailing.mockReturnValue(new Promise(() => undefined)); // a mail server that never answers
    const { buyer, seller, id, send } = await chat();

    expect((await send('Is it free?')).status).toBe(201);
    const live = heard.find(({ event }) => event === 'message-received')!;
    expect(live.rooms.sort()).toEqual([`user:${buyer.id}`, `user:${seller.id}`].sort());
    expect(live.data).toMatchObject({ conversationId: encodeId(id), message: { text: 'Is it free?' } });
    expect(live.data.message).not.toHaveProperty('imagePublicId');

    await until(() => mailing.mock.calls.length > 0);
    expect(mailing.mock.calls[0][0]).toMatchObject({ recipientEmail: seller.email, messagePreview: 'Is it free?' });
    await until(async () => (await Notification.countDocuments()) > 0);
    expect(String((await Notification.findOne().lean())!.userId)).toBe(seller.id);
  });

  it('is delivered even when the email fails', async () => {
    const heard = listen();
    mailing.mockRejectedValue(new Error('no mail today'));
    const { send } = await chat();
    expect((await send('Hello')).status).toBe(201);
    expect(heard.some(({ event }) => event === 'message-received')).toBe(true);
  });
});
