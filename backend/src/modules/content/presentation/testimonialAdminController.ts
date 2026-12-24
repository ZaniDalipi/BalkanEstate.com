import { Request, Response } from 'express';
import Testimonial from '../infrastructure/models/Testimonial';

// GET /api/admin/testimonials - List all testimonials (any status)
export const listTestimonialsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, page = '1', limit = '20' } = req.query;
    const filter: Record<string, any> = {};
    if (status) filter.status = status;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, parseInt(limit as string, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const [testimonials, total] = await Promise.all([
      Testimonial.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      Testimonial.countDocuments(filter),
    ]);

    res.json({ testimonials, pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) } });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch testimonials' });
  }
};

// PATCH /api/admin/testimonials/:id - Approve or reject
export const updateTestimonialAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, adminNotes } = req.body;
    if (status && !['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({ message: 'Invalid status' });
      return;
    }

    const update: Record<string, any> = {};
    if (status) update.status = status;
    if (adminNotes !== undefined) update.adminNotes = adminNotes;

    const testimonial = await Testimonial.findByIdAndUpdate(req.params.id, update, { new: true }).lean();
    if (!testimonial) {
      res.status(404).json({ message: 'Testimonial not found' });
      return;
    }

    res.json({ testimonial });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update testimonial' });
  }
};

// DELETE /api/admin/testimonials/:id
export const deleteTestimonialAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await Testimonial.findByIdAndDelete(req.params.id);
    if (!result) {
      res.status(404).json({ message: 'Testimonial not found' });
      return;
    }
    res.json({ message: 'Testimonial deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete testimonial' });
  }
};
