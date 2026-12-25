/** POST /api/inquiries/area-search: a visitor's message goes to agents with listings in the place they name. */
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../../__tests__/setup';
import { registerGlobalMiddleware } from '../../../app/composition/registerMiddleware';
import { sendAgentInquiry } from '../../notifications';
import { User } from '../../users/models';
import { Property } from '../../properties/models';
import Inquiry from '../infrastructure/models/Inquiry';
import inquiryRoutes from '../presentation/inquiryRoutes';

jest.mock('../../notifications', () => ({
  ...jest.requireActual('../../notifications'),
  sendAgentInquiry: jest.fn(async () => undefined),
  sendEmail: jest.fn(async () => undefined),
}));

const app = express();
registerGlobalMiddleware(app);
app.use('/api/inquiries', inquiryRoutes);

const sent = sendAgentInquiry as jest.Mock;

let made = 0;
/** A seller with one active listing in `city`, `country`. */
async function seller(name: string, city: string, country: string, role = 'agent') {
  made += 1;
  const sellerId = new mongoose.Types.ObjectId();
  await User.collection.insertOne({ _id: sellerId, name, email: `seller${made}@example.com`, role } as never);
  await Property.collection.insertOne({ sellerId, title: `Home ${made}`, city, country, status: 'active' } as never);
}

const ask = (location: unknown) =>
  request(app).post('/api/inquiries/area-search').send({
    location, message: 'Looking for a flat', buyerName: 'Ana', buyerEmail: 'ana@example.com',
  });

const recipients = () => sent.mock.calls.map(([mail]) => mail.agentName).sort();

beforeEach(async () => {
  sent.mockClear();
  await seller('Agent Tirana', 'Tirana', 'Albania');
  await seller('Agent Split', 'Split', 'Croatia');
  await seller('Owner Tirana', 'Tirana', 'Albania', 'private_seller');
});

describe('POST /api/inquiries/area-search', () => {
  it('sends to the agents with listings in the place, by any part of the city or country, in any case', async () => {
    for (const location of ['Tirana', 'tiran', 'ALBANIA']) {
      sent.mockClear();
      const res = await ask(location);
      expect(res.status).toBe(200);
      expect(res.body.agentCount).toBe(1);
      expect(recipients()).toEqual(['Agent Tirana']);
    }
    expect(await Inquiry.countDocuments({ type: 'area_search', recipientName: 'Agent Tirana' })).toBe(3);
  });

  it('answers 404 when no agent has listings there', async () => {
    const res = await ask('Sarajevo');
    expect(res.status).toBe(404);
    expect(sent).not.toHaveBeenCalled();
  });

  it('reads the place as plain text: pattern characters match only themselves', async () => {
    await seller('Agent Igalo', 'Herceg Novi (Igalo)', 'Montenegro');
    // Once a pattern, ".*" reached every agent and an unclosed "(" failed the request.
    for (const location of ['.*', 'Tirana|Split', 'Durrës (']) {
      expect((await ask(location)).status).toBe(404);
    }
    expect(sent).not.toHaveBeenCalled();
    const res = await ask('novi (igalo)');
    expect(res.status).toBe(200);
    expect(recipients()).toEqual(['Agent Igalo']);
  });

  it('turns away a place that is not text', async () => {
    const res = await ask({ city: 'Tirana' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Location, message, name, and email are required');
    expect(sent).not.toHaveBeenCalled();
  });

  it('requires the place, the message, a name and an email', async () => {
    const res = await request(app).post('/api/inquiries/area-search').send({ location: 'Tirana', message: 'Hi' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Location, message, name, and email are required');
  });
});
