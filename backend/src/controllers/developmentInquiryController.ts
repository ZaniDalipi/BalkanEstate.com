import { Request, Response } from 'express';
import { sendServiceError } from './developmentController';
import { sendUnitInquiry as sendUnitInquiryService } from '../services/developments/unitInquiryService';
import { sendResidenceInquiry as sendResidenceInquiryService } from '../services/developments/residenceInquiryService';

/**
 * Unit-scoped inquiries (useful for apartments that have no published listing).
 *
 * POST /api/developments/:slug/units/:unitId/inquiries — public, rate-limited
 * at the route, honoured only for a published development, a visible unit, and
 * when the development allows unit inquiries. 201 { message }.
 */
export const sendUnitInquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    await sendUnitInquiryService({
      slug: req.params.slug,
      unitId: req.params.unitId,
      payload: req.body,
    });
    res.status(201).json({ message: 'Your inquiry has been sent successfully' });
  } catch (error) {
    sendServiceError(res, error, 'send unit inquiry');
  }
};

/**
 * Residence-wide inquiries (the contact section of the public page).
 *
 * POST /api/developments/:slug/inquiries — public, rate-limited at the route,
 * honoured only for a published development that accepts inquiries. 201 { message }.
 */
export const sendResidenceInquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    await sendResidenceInquiryService({ slug: req.params.slug, payload: req.body });
    res.status(201).json({ message: 'Your inquiry has been sent successfully' });
  } catch (error) {
    sendServiceError(res, error, 'send residence inquiry');
  }
};
