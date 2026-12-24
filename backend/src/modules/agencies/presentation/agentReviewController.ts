import { Request, Response } from 'express';
import Agent from '../infrastructure/models/Agent';
import { IUser } from '../../users/models';
import { calcAgentScoreBreakdown } from '../domain/scoringUtils';
import { Conversation } from '../../messaging/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';

// @desc    Add review/rating to agent
// @route   POST /api/agents/:id/reviews
// @access  Private (authenticated users only)
export const addReview = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const { quote, rating, propertyId } = req.body;

    if (!quote || !rating) {
      res.status(400).json({ message: 'Review text and rating are required' });
      return;
    }

    if (rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating must be between 1 and 5' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agent = await Agent.findById(id);

    if (!agent) {
      res.status(404).json({ message: 'Agent not found' });
      return;
    }

    // Prevent agents from reviewing themselves
    if (agent.userId.toString() === String(currentUser._id)) {
      res.status(400).json({ message: 'You cannot review yourself' });
      return;
    }

    // Check if user already reviewed this agent
    const existingReview = agent.testimonials.find(
      (t: any) => t.userId && t.userId.toString() === String(currentUser._id)
    );

    if (existingReview) {
      res.status(400).json({ message: 'You have already reviewed this agent' });
      return;
    }

    // Check if user has had a conversation with this agent
    const hasWorkedTogether = await Conversation.findOne({
      $or: [
        { buyerId: currentUser._id, sellerId: agent.userId },
        { buyerId: agent.userId, sellerId: currentUser._id }
      ]
    });

    if (!hasWorkedTogether) {
      res.status(403).json({
        message: 'You can only review agents you have worked with. Start a conversation about a property first.'
      });
      return;
    }

    // Add review with user information
    agent.testimonials.push({
      clientName: currentUser.name,
      userId: currentUser._id as any,
      quote,
      rating,
      propertyId: propertyId || undefined,
      createdAt: new Date(),
    });

    await agent.save();

    // Populate testimonials with user data before sending response
    await agent.populate('testimonials.userId', 'name avatarUrl avatarOptions gender');

    res.json({
      message: 'Review added successfully',
      agent,
    });
  } catch (error: any) {
    apiLogger.error('Add review error:', error);
    res.status(500).json({ message: 'Error adding review' });
  }
};

// @desc    Add testimonial to agent (DEPRECATED - Use addReview instead)
// @route   POST /api/agents/:id/testimonials
// @access  Private
export const addTestimonial = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { clientName, quote, rating, propertyId } = req.body;

    if (!clientName || !quote || !rating) {
      res.status(400).json({ message: 'Client name, quote, and rating are required' });
      return;
    }

    if (rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating must be between 1 and 5' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agent = await Agent.findById(id);

    if (!agent) {
      res.status(404).json({ message: 'Agent not found' });
      return;
    }

    agent.testimonials.push({
      clientName,
      quote,
      rating,
      propertyId: propertyId || undefined,
      createdAt: new Date(),
    });

    await agent.save();

    res.json({
      message: 'Testimonial added successfully',
      agent,
    });
  } catch (error: any) {
    apiLogger.error('Add testimonial error:', error);
    res.status(500).json({ message: 'Error adding testimonial' });
  }
};

// @desc    Recompute and persist scores for all agents (admin backfill)
// @route   POST /api/agents/admin/recompute-scores
// @access  Private (admin only — validate req.user.role)
export const recomputeAgentScores = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || !['admin', 'super_admin'].includes((req.user as IUser).role)) {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    const agents = await Agent.find({});
    const bulkOps = agents.map((agent) => {
      const b = calcAgentScoreBreakdown(agent);
      return {
        updateOne: {
          filter: { _id: agent._id },
          update: { $set: { score: b.total, scoreBreakdown: { rating: b.rating, sales: b.sales, active: b.active, reviews: b.reviews } } },
        },
      };
    });
    let updated = 0;
    if (bulkOps.length > 0) {
      const result = await Agent.bulkWrite(bulkOps);
      updated = result.modifiedCount;
    }
    res.json({ message: `Recomputed scores for ${updated} agents` });
  } catch (error: any) {
    apiLogger.error('Recompute agent scores error:', error);
    res.status(500).json({ message: 'Error recomputing scores' });
  }
};
