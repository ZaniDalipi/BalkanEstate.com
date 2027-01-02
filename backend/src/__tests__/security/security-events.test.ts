import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import ActivityLog from '../../infrastructure/audit/ActivityLog';
import { logAdminAction } from '../../middleware/adminAuth';
import { recordSecurityEvent } from '../../infrastructure/audit/securityEvents';

const settled = async (count: number) => {
  for (let i = 0; i < 40; i += 1) {
    if ((await ActivityLog.countDocuments()) >= count) return;
    await new Promise((r) => setTimeout(r, 25));
  }
};

describe('admin audit trail', () => {
  it('stores who did what to which record, with field names and no values', async () => {
    const admin = new mongoose.Types.ObjectId();
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => { (req as unknown as { user: unknown }).user = { _id: admin, role: 'admin' }; next(); });
    app.patch('/users/:id', logAdminAction('UPDATE_USER'), (_req, res) => { res.status(202).json({}); });

    await request(app).patch('/users/42?token=abc').send({ email: 'person@example.test', phone: '123' });
    await settled(1);

    const entry = await ActivityLog.findOne().lean();
    expect(entry).toMatchObject({
      category: 'admin', action: 'admin.action', userId: admin,
      metadata: { action: 'UPDATE_USER', status: 202, target_id: '42', fields: ['email', 'phone'], path: '/users/42' },
    });
    expect(JSON.stringify(entry)).not.toMatch(/person@example|abc/);
  });
});

describe('security events', () => {
  it('stores a flood of the same refusal once', async () => {
    const userId = String(new mongoose.Types.ObjectId());
    for (let i = 0; i < 20; i += 1) recordSecurityEvent({ type: 'access.denied', userId });
    await settled(1);
    await new Promise((r) => setTimeout(r, 50));
    expect(await ActivityLog.countDocuments({ action: 'access.denied' })).toBe(1);
  });

  it('never writes secrets in the details', async () => {
    recordSecurityEvent({ type: 'payment.rejected', details: { reason: 'amount', token: 'abc' } });
    await settled(1);
    expect((await ActivityLog.findOne().lean())?.metadata).toMatchObject({ reason: 'amount', token: '[REDACTED]' });
  });
});
