/** Endpoints that expose or change everybody's data are for admins, whatever their path says. */
process.env.FRONTEND_DIST_PATH = '/nonexistent';

import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app/composition/createApp';
import { createMockUser, csrfHeaders } from '../../../__tests__/setup';
import { User } from '../../users/models';
import { Agent } from '../models';
import AgentRequest from '../infrastructure/models/AgentRequest';

const app = createApp();
let n = 0;
const userWith = async (role: string) => {
  const user = await User.create(createMockUser({ email: `${role}-${++n}@example.com` }));
  await User.updateOne({ _id: user._id }, { $set: { role } });
  return { user, headers: { ...csrfHeaders, Authorization: `Bearer ${jwt.sign({ id: String(user._id), type: 'access' }, process.env.JWT_SECRET!)}` } };
};
const visitorRequest = (assignedAgents: unknown[] = []) => AgentRequest.create({
  email: 'visitor@example.com', phone: '+38344000111', location: 'Pristina', propertyDescription: 'A flat', status: 'assigned', assignedAgents,
});

const ADMIN_ONLY = [
  ['get', '/api/agent-requests'],
  ['get', '/api/agent-requests/stats'],
  ['patch', '/api/agent-requests/:id/status'],
  ['post', '/api/auth/sync-all-subscriptions'],
  ['post', '/api/agencies/migrate-agent-subscriptions'],
] as const;

describe('admin-only endpoints outside /api/admin', () => {
  it.each(ADMIN_ONLY)('%s %s refuses other users and answers an admin', async (method, path) => {
    const url = path.replace(':id', String((await visitorRequest())._id));
    const call = (headers: Record<string, string>) => request(app)[method](url).set(headers).send(method === 'get' ? undefined : { notes: 'seen' });

    expect((await call(csrfHeaders)).status).toBe(401);
    for (const role of ['buyer', 'private_seller', 'agent']) {
      const refused = await call((await userWith(role)).headers);
      expect(refused.status).toBe(403);
      expect(JSON.stringify(refused.body)).not.toContain('@example.com');
    }
    expect((await call((await userWith('admin')).headers)).status).toBe(200);
  });

  it('shows assigned requests to their agent and admins only', async () => {
    const mine = await userWith('agent');
    const agent = await Agent.create({ userId: mine.user._id, agentId: 'AG-1', agencyName: 'Independent', licenseNumber: 'L-1' });
    await visitorRequest([agent._id]);
    const read = (headers: Record<string, string>) => request(app).get('/api/agent-requests/agent/AG-1').set(headers);

    // Another agent is told the agent does not exist (main's change: 403 became 404)
    expect((await read((await userWith('agent')).headers)).status).toBe(404);
    expect((await read(mine.headers)).body.agentRequests).toHaveLength(1);
    expect((await read((await userWith('admin')).headers)).body.agentRequests).toHaveLength(1);
  });
});
