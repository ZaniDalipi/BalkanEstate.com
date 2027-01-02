/** POST /api/agent-requests: a visitor asks for an agent; agents serving the place they name are told. */
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../../__tests__/setup';
import { registerGlobalMiddleware } from '../../../app/composition/registerMiddleware';
import { emailService } from '../../notifications';
import User from '../../users/infrastructure/models/User';
import Agent from '../infrastructure/models/Agent';
import AgentRequest from '../infrastructure/models/AgentRequest';
import agentRequestRoutes from '../presentation/agentRequestRoutes';

jest.mock('../../notifications', () => {
  const actual = jest.requireActual('../../notifications');
  return { ...actual, emailService: { ...actual.emailService, sendEmail: jest.fn(async () => undefined) } };
});
// No coordinates for the place, so agents are matched by the text of their areas and address.
jest.mock('../../geo', () => ({ ...jest.requireActual('../../geo'), geocodeFreeformLocation: jest.fn(async () => null) }));

const app = express();
registerGlobalMiddleware(app);
app.use('/api/agent-requests', agentRequestRoutes);

const sendEmail = emailService.sendEmail as jest.Mock;

let made = 0;
async function agent(name: string, fields: Record<string, unknown>) {
  made += 1;
  const userId = new mongoose.Types.ObjectId();
  await User.collection.insertOne({ _id: userId, name, email: `agent${made}@example.com` } as never);
  await Agent.collection.insertOne({
    userId, agentId: `AGT-${made}`, isActive: true, serviceAreas: [], officeAddress: '', ...fields,
  } as never);
}

const ask = (location: unknown) =>
  request(app).post('/api/agent-requests').send({
    email: 'ana@example.com', phone: '+355691234567', location, propertyDescription: 'Two bedrooms',
  });

const told = () => sendEmail.mock.calls.map(([mail]) => mail.to).sort();

beforeEach(async () => {
  sendEmail.mockClear();
  await agent('Serves Tirana', { serviceAreas: ['Tirana', 'Durrës'] });
  await agent('Office in Split', { officeAddress: 'Obala 4, Split' });
  await agent('Away', { serviceAreas: ['Tirana'], isActive: false });
});

describe('POST /api/agent-requests', () => {
  it('tells the active agents whose areas or office address hold the place, in any case', async () => {
    const res = await ask('TIRANA');
    expect(res.status).toBe(201);
    expect(res.body.agentRequest).toMatchObject({ location: 'TIRANA', status: 'assigned', matchedAgentsCount: 1, notificationsSent: 1 });
    expect(told()).toEqual(['agent1@example.com']);

    sendEmail.mockClear();
    expect((await ask('split')).body.agentRequest.matchedAgentsCount).toBe(1);
    expect(told()).toEqual(['agent2@example.com']);
  });

  it('keeps the request, unassigned, when no agent serves the place', async () => {
    const res = await ask('Sarajevo');
    expect(res.status).toBe(201);
    expect(res.body.agentRequest).toMatchObject({ status: 'pending', matchedAgentsCount: 0, notificationsSent: 0 });
    expect(await AgentRequest.countDocuments({ location: 'Sarajevo' })).toBe(1);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('reads the place as plain text: pattern characters match only themselves', async () => {
    await agent('Serves Igalo', { serviceAreas: ['Herceg Novi (Igalo)'] });
    // Once a pattern, ".*" reached every active agent and an unclosed "(" failed the request after saving it.
    for (const location of ['.*', 'Tirana|Split', 'Durrës (']) {
      const res = await ask(location);
      expect(res.status).toBe(201);
      expect(res.body.agentRequest.matchedAgentsCount).toBe(0);
    }
    expect(sendEmail).not.toHaveBeenCalled();
    expect((await ask('novi (igalo)')).body.agentRequest.matchedAgentsCount).toBe(1);
    const igalo = await User.collection.findOne({ name: 'Serves Igalo' });
    expect(told()).toEqual([igalo?.email]);
  });

  it('turns away a place that is not text, before saving anything', async () => {
    const res = await ask(['Tirana']);
    expect(res.status).toBe(400);
    // Since main's field readers: the answer names the field
    expect(res.body.message).toBe('location must be text');
    expect(await AgentRequest.countDocuments()).toBe(0);
  });

  it('requires every field', async () => {
    const res = await request(app).post('/api/agent-requests').send({ email: 'ana@example.com', location: 'Tirana' });
    expect(res.status).toBe(400);
    // Since main's field readers: the answer names the first missing field
    expect(res.body.message).toBe('phone must be text');
    expect(await AgentRequest.countDocuments()).toBe(0);
  });
});
