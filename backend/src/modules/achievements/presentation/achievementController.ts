import type { Request, RequestHandler } from 'express';
import { generateSignedUrl } from '../../../services/storageAccessPolicy';
import { AppError, handle } from '../../../shared/http';
import { achievementsOf, findAchievement, type AchievementOwner } from '../application/achievementStore';
import { addAchievement, changeAchievement, removeAchievement, verifyAchievement, type AchievementForm } from '../application/changeAchievements';
import { shownAchievement, shownAchievements } from '../domain/achievement';
import { accountIdOf } from './achievementAccess';

type OwnerIn = (req: Request) => AchievementOwner;
const formIn = (req: Request): AchievementForm => ({ body: req.body, file: req.file?.buffer, byUserId: accountIdOf(req) });
const idIn = (req: Request): string => String(req.params.achievementId);
const allOf = async (owner: AchievementOwner) => shownAchievements(await achievementsOf(owner));

export const list = (ownerIn: OwnerIn): RequestHandler => handle(async (req, res) => {
  res.json({ achievements: await allOf(ownerIn(req)) });
}, 'Error fetching achievements');

export const add = (ownerIn: OwnerIn): RequestHandler => handle(async (req, res) => {
  const owner = ownerIn(req);
  const achievement = shownAchievement(await addAchievement(owner, formIn(req)));
  res.status(201).json({ message: 'Achievement added successfully', achievement, achievements: await allOf(owner) });
}, 'Error adding achievement');

export const change = (ownerIn: OwnerIn): RequestHandler => handle(async (req, res) => {
  const owner = ownerIn(req);
  const achievement = shownAchievement(await changeAchievement(owner, idIn(req), formIn(req)));
  res.json({ message: 'Achievement updated successfully', achievement, achievements: await allOf(owner) });
}, 'Error updating achievement');

export const remove = (ownerIn: OwnerIn): RequestHandler => handle(async (req, res) => {
  const owner = ownerIn(req);
  await removeAchievement(owner, idIn(req));
  res.json({ message: 'Achievement deleted successfully', achievements: await allOf(owner) });
}, 'Error deleting achievement');

export const verify = (ownerIn: OwnerIn): RequestHandler => handle(async (req, res) => {
  const achievement = shownAchievement(await verifyAchievement(ownerIn(req), idIn(req), req.user!._id));
  res.json({ message: 'Achievement verified successfully', achievement });
}, 'Error verifying achievement');

/** The certificate behind an achievement, for any visitor: a link that works for a short time, from the storage's own address. */
export const openDocument = (ownerIn: OwnerIn): RequestHandler => handle(async (req, res) => {
  const { documentPublicId } = await findAchievement(ownerIn(req), idIn(req));
  const url = documentPublicId ? await generateSignedUrl(documentPublicId) : '';
  if (!url) throw AppError.notFound('This document is no longer available');
  res.set('Cache-Control', 'private, no-store');
  res.redirect(302, url);
}, 'Error opening document');
