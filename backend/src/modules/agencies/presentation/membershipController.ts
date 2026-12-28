import type { Request, Response } from 'express';
import Agent from '../../../models/Agent';
import type { IUser } from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { addAgent, approveJoin } from '../application/approveJoin';
import { askToJoin } from '../application/askToJoin';
import { makeAgentCodes } from '../application/makeAgentCodes';
import { shownPlan } from '../application/endMembership';
import { leaveAgency, removeAgent } from '../application/leaving';
import { joinWithCode, joinWithInvitation } from '../application/redeemCode';
import { callerId, idFrom, readId } from './request';

const shownUser = (user: IUser) => ({
  _id: user._id, id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, avatarUrl: user.avatarUrl, city: user.city, country: user.country,
  agencyName: user.agencyName, agencyId: user.agencyId, licenseNumber: user.licenseNumber, agentId: user.agentId, isSubscribed: user.isSubscribed,
  subscriptionPlan: user.subscriptionPlan, listingsCount: user.listingsCount,
});

export const postJoinByInvitation = handle(async (req: Request, res: Response) => {
  const { invitationCode, agencyId } = req.body ?? {};
  const { agency, user } = await joinWithInvitation(callerId(req), invitationCode, agencyId ? readId(agencyId) ?? agencyId : undefined);
  res.json({
    message: `Successfully joined ${agency.name}!`,
    agency: { id: agency._id, name: agency.name, slug: agency.slug, city: agency.city, country: agency.country, totalAgents: agency.totalAgents, totalProperties: agency.totalProperties },
    user: shownUser(user), subscription: shownPlan(user), agent: await Agent.findOne({ userId: user._id }),
  });
}, 'Error joining agency');

export const postRedeemCode = handle(async (req: Request, res: Response) => {
  const { agency, user, usedCode } = await joinWithCode(callerId(req), req.body?.couponCode);
  res.json({
    message: usedCode ? `You joined ${agency.name} with an agent plan.` : `You joined ${agency.name} with your own Pro plan. The code was not needed and still works.`,
    usedCode, subscriptionPlan: user.subscriptionPlan, subscription: shownPlan(user),
    agency: { id: agency._id, name: agency.name, slug: agency.slug, role: 'agent' },
  });
}, 'Error redeeming coupon');

export const postLeave = handle(async (req: Request, res: Response) => {
  const { agencyName, planEnded, user } = await leaveAgency(callerId(req));
  res.json({
    message: `Successfully left ${agencyName}`, subscriptionRevoked: planEnded, subscription: shownPlan(user),
    user: { _id: user?._id, id: callerId(req), name: user?.name, email: user?.email, role: user?.role, agencyId: null, agencyName: 'Independent Agent' },
  });
}, 'Error leaving agency');

export const deleteAgent = handle(async (req: Request, res: Response) => {
  const { planEnded } = await removeAgent(idFrom(req, 'id'), callerId(req), idFrom(req, 'agentId'));
  res.json({ message: 'Agent removed from agency successfully', subscriptionRevoked: planEnded });
}, 'Error removing agent from agency');

export const postAddAgent = handle(async (req: Request, res: Response) => {
  const agentId = readId(req.body?.agentUserId);
  if (!agentId) throw AppError.badRequest('INVALID_ID', 'A valid agentUserId is required', 'agentUserId');
  const agency = await addAgent(idFrom(req, 'id'), callerId(req), agentId);
  await agency.populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName');
  res.json({ agency });
}, 'Error adding agent to agency');

export const postApproveJoin = handle(async (req: Request, res: Response) => {
  res.json({ message: 'Join request approved successfully', joinRequest: await approveJoin(idFrom(req, 'requestId'), callerId(req)) });
}, 'Error approving join request');

const messageOf = (req: Request): string | undefined => {
  const message: unknown = req.body?.message;
  if (message === undefined || message === null || message === '') return undefined;
  if (typeof message !== 'string' || message.length > 1000) throw AppError.badRequest('INVALID_MESSAGE', 'Your message can have 1000 characters at most.', 'message');
  return message;
};

export const postAskToJoin = handle(async (req: Request, res: Response) => {
  const { joinRequest } = await askToJoin(callerId(req), { agencyId: readId(req.body?.agencyId), message: messageOf(req), invitationCode: req.body?.invitationCode });
  res.status(201).json({ message: 'Join request sent successfully', joinRequest });
}, 'Error sending join request');

export const postAskByInvitation = handle(async (req: Request, res: Response) => {
  const { joinRequest, agency } = await askToJoin(callerId(req), { message: messageOf(req), invitationCode: req.body?.invitationCode });
  res.status(201).json({
    message: 'Join request sent successfully', joinRequest,
    agency: { id: agency._id, name: agency.name, logo: agency.logo, city: agency.city, country: agency.country },
  });
}, 'Error sending join request');

export const postMakeCodes = handle(async (req: Request, res: Response) => {
  const { codes, totalAvailable } = await makeAgentCodes(idFrom(req, 'id'), callerId(req));
  res.json({ message: `Successfully generated ${codes.length} agent coupon codes`, coupons: codes, totalAvailable });
}, 'Error generating coupons');
