import { Request, Response } from 'express';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import { deleteAgencyMedia } from '../../media';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { agencyLogger } from '../../../infrastructure/logging/logger';

// @desc    Delete agency and transfer agents to Pro monthly
// @route   DELETE /api/agencies/:id
// @access  Private (Agency owner only)
export const deleteAgency = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({ message: 'Only the agency owner can delete this agency' });
      return;
    }

    const Subscription = (await import('../../billing/models')).Subscription;
    const Product = (await import('../../billing/models')).Product;

    // Find the agency subscription to get the expiration date
    const agencySubscription = await Subscription.findOne({
      userId: currentUser._id,
      productId: { $in: ['agency_yearly', 'seller_enterprise_yearly'] },
      status: { $in: ['active', 'trial', 'grace'] },
    });

    const agencyExpirationDate = agencySubscription?.expirationDate || agency.subscription?.expiresAt;

    // Find all agents in the agency (excluding owner)
    const agentMembers = await User.find({
      agencyId: agency._id,
      _id: { $ne: currentUser._id },
    });

    // Transfer each agent to Pro monthly plan until the agency subscription expires
    if (agencyExpirationDate && agentMembers.length > 0) {
      const proMonthlyProduct = await Product.findOne({ productId: 'seller_pro_monthly' }).lean();

      for (const agent of agentMembers) {
        try {
          // Create a Pro monthly subscription that expires when the agency subscription would have expired
          await Subscription.create({
            userId: agent._id,
            store: 'web',
            productId: 'seller_pro_monthly',
            startDate: new Date(),
            expirationDate: agencyExpirationDate,
            status: 'active',
            autoRenewing: false,
            price: 0,
            currency: 'EUR',
            country: agent.country || 'RS',
            notes: `Transferred from deleted agency "${agency.name}" — active until original agency expiration`,
          });

          // Update agent's subscription fields
          agent.subscriptionPlan = 'seller_pro_monthly';
          agent.subscriptionStatus = 'active';
          agent.subscriptionExpiresAt = agencyExpirationDate;
          (agent as any).subscription = {
            plan: 'seller_pro_monthly',
            tier: 'pro',
            status: 'active',
            expiresAt: agencyExpirationDate,
            listingsLimit: proMonthlyProduct?.listingsLimit ?? 20,
            promotionCoupons: proMonthlyProduct?.promotionCoupons ?? 3,
          };

          // Remove agency association
          (agent as any).agencyId = undefined;
          await agent.save();

          agencyLogger.info(`🔄 Agent ${agent.email} transferred to Pro monthly (expires ${agencyExpirationDate.toISOString()})`);
        } catch (transferError) {
          agencyLogger.error(`⚠️ Failed to transfer agent ${agent.email}:`, transferError);
        }
      }
    } else {
      // No active subscription — just remove agency association from agents
      for (const agent of agentMembers) {
        (agent as any).agencyId = undefined;
        (agent as any).subscription = undefined;
        await agent.save();
      }
    }

    // Cancel the agency subscription
    if (agencySubscription) {
      agencySubscription.status = 'cancelled' as any;
      agencySubscription.canceledAt = new Date();
      await agencySubscription.save();
    }

    // Remove agency reference from owner
    const owner = await User.findById(currentUser._id);
    if (owner) {
      (owner as any).agencyId = undefined;
      await owner.save();
    }

    // Delete the agency
    await Agency.findByIdAndDelete(id);

    try {
      await deleteAgencyMedia(String(id));
    } catch (mediaError) {
      agencyLogger.error('⚠️ Failed to delete agency media:', mediaError);
    }

    agencyLogger.info(`🗑️ Agency "${agency.name}" deleted by owner ${currentUser.email}. ${agentMembers.length} agents transferred to Pro monthly.`);

    res.json({
      message: `Agency deleted successfully. ${agentMembers.length} agent(s) have been transferred to Pro monthly plan${agencyExpirationDate ? ` until ${agencyExpirationDate.toLocaleDateString()}` : ''}.`,
      agentsTransferred: agentMembers.length,
    });
  } catch (error) {
    agencyLogger.error('Error deleting agency:', error);
    res.status(500).json({ message: 'Failed to delete agency' });
  }
};
