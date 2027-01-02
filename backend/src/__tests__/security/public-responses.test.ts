import request from 'supertest';
import mongoose from 'mongoose';
import { Agent } from '../../modules/agencies/models';
import { AgentRequest } from '../../modules/agencies/models';
import agentRequestRoutes from '../../modules/agencies/presentation/agentRequestRoutes';
import propertyValuationRoutes from '../../modules/valuation/presentation/propertyValuationRoutes';
import { sanitizeProperty } from '../../modules/properties/domain/responseSanitizer';
import { pickFields } from '../../shared/validation';
import { appWith, signInAs } from './helpers';

describe('what a listing shows', () => {
  const listing = {
    title: 'Flat', currentTenantName: 'A Tenant', currentRentalNotes: 'pays late',
    rentalHistory: [{ monthlyRent: 400, tenantName: 'A Tenant', notes: 'private' }],
  };

  it('keeps tenants between them and the owner', () => {
    const shown = sanitizeProperty(listing, 'detail');
    expect(JSON.stringify(shown)).not.toMatch(/Tenant|pays late|private/);
    expect(shown.rentalHistory).toEqual([{ monthlyRent: 400 }]);
  });

  it('shows the owner everything', () => {
    expect(sanitizeProperty(listing, 'detail', { forOwner: true })).toMatchObject(listing);
  });
});

describe('requests sent to an agent', () => {
  const app = appWith('/api/agent-requests', agentRequestRoutes);

  it('are read by that agent and by staff only', async () => {
    const [agentPerson, stranger, admin] = [await signInAs({ role: 'agent' }), await signInAs({ role: 'agent' }), await signInAs({ role: 'admin' })];
    const agent = await Agent.create({ userId: agentPerson.id, agencyName: 'Independent Agent', agentId: 'AG-1', languages: ['English'] });
    await AgentRequest.create({ email: 'client@example.com', phone: '+38344111222', location: 'Tirana', propertyDescription: 'A flat', status: 'assigned', assignedAgents: [agent._id] });

    const read = (who: typeof stranger) => request(app).get('/api/agent-requests/agent/AG-1').set(who.auth);
    const refused = await read(stranger);
    expect(refused.status).toBe(404);
    expect(JSON.stringify(refused.body)).not.toContain('client@example.com');
    for (const who of [agentPerson, admin]) expect((await read(who)).body.agentRequests).toHaveLength(1);
  });
});

describe('a valuation', () => {
  const app = appWith('/api/property-valuations', propertyValuationRoutes);

  it('made while signed in belongs to that account', async () => {
    const [owner, stranger] = [await signInAs(), await signInAs()];
    const store = mongoose.connection.collection('propertyvaluations');
    const [mine, visitors] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
    await store.insertMany([{ _id: mine, userId: new mongoose.Types.ObjectId(owner.id) }, { _id: visitors }]);

    const read = (id: unknown, auth = {}) => request(app).get(`/api/property-valuations/${id}`).set(auth);
    expect((await read(mine)).status).toBe(404);
    expect((await read(mine, stranger.auth)).status).toBe(404);
    expect((await read(mine, owner.auth)).status).toBe(200);
    expect((await read(visitors)).status).toBe(200);
  });
});

describe('fields taken from a request', () => {
  it('are the named ones and nothing inherited', () => {
    expect(pickFields({ name: 'A', role: 'admin', off: undefined }, ['name', 'off'])).toEqual({ name: 'A' });
    expect(pickFields(['name'], ['name'])).toEqual({});
    expect(pickFields({}, ['constructor'])).toEqual({});
  });
});
