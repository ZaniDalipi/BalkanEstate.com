import request from 'supertest';
import '../../../models/Property';
import Conversation from '../../../models/Conversation';
import MediaAsset from '../../../models/MediaAsset';
import Message from '../../../models/Message';
import conversationRoutes from '../../../routes/conversationRoutes';
import { appWith, signInAs } from '../../../__tests__/security/helpers';

const app = appWith('/api/conversations', conversationRoutes);

const chat = async () => {
  const [buyer, seller, stranger] = [await signInAs(), await signInAs({ role: 'private_seller' }), await signInAs()];
  const conversation = await Conversation.create({ buyerId: buyer.id, sellerId: seller.id });
  return { buyer, seller, stranger, id: String(conversation._id) };
};

describe('private conversations', () => {
  it('are closed to everybody else', async () => {
    const { stranger, id } = await chat();
    const calls = [
      request(app).get(`/api/conversations/${id}`),
      request(app).get(`/api/conversations/${id}/public-keys`),
      request(app).post(`/api/conversations/${id}/messages`).send({ text: 'hello' }),
      request(app).patch(`/api/conversations/${id}/read`),
      request(app).delete(`/api/conversations/${id}`),
    ];
    const statuses = await Promise.all(calls.map(async (call) => (await call.set(stranger.auth)).status));
    expect(statuses.every((status) => status === 403 || status === 404)).toBe(true);
    expect(await Conversation.exists({ _id: id })).not.toBeNull();
    expect(await Message.countDocuments()).toBe(0);
  });

  it('take a message from the people in them', async () => {
    const { buyer, id } = await chat();
    const res = await request(app).post(`/api/conversations/${id}/messages`).set(buyer.auth).send({ text: 'Is it free?', senderId: id, isRead: true });
    expect(res.status).toBe(201);
    expect(String((await Message.findOne().lean())!.senderId)).toBe(buyer.id);
  });

  it('take only photos that were uploaded to them', async () => {
    const { buyer, id } = await chat();
    const other = '64b0000000000000000000ff';
    const send = (imageUrl: string) => request(app).post(`/api/conversations/${id}/messages`).set(buyer.auth).send({ imageUrl, imagePublicId: 'users/x/avatar' });
    await MediaAsset.create({ key: `messages/${id}/one`, kind: 'message', bucket: 'public', conversationId: id });
    await MediaAsset.create({ key: `messages/${other}/two`, kind: 'message', bucket: 'public', conversationId: other });

    for (const url of ['https://evil.example/track.gif', `https://media.example/messages/${other}/two/w960.webp`, `https://media.example/messages/${id}/never/w960.webp`]) {
      expect((await send(url)).body.code).toBe('INVALID_IMAGE');
    }
    expect((await send(`https://media.example/messages/${id}/one/w960.webp`)).status).toBe(201);
    expect((await Message.findOne().lean())!.imagePublicId).toBe(`messages/${id}/one`);
  });
});
