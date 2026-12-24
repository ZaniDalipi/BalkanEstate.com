/** How-it-works content (videos, guides, FAQs, features) as the admin edits it. */
export interface Step {
  stepNumber: number;
  title: string;
  description: string;
  icon?: string;
  duration?: string;
  tips?: string[];
}

export interface FAQ {
  question: string;
  answer: string;
  order: number;
}

export interface SiteContent {
  id: string;
  key: string;
  type: 'video' | 'image';
  contentType: 'video' | 'guide' | 'faq' | 'feature';
  url: string;
  title: string;
  description?: string;
  section: string;
  subsection?: string;
  category?: string;
  order: number;
  isActive: boolean;
  steps?: Step[];
  faqs?: FAQ[];
  features?: string[];
  estimatedTime?: string;
  difficulty?: 'easy' | 'medium' | 'advanced';
  tags?: string[];
  createdAt: string;
}

export interface HowItWorksFormData {
  key: string;
  type: 'video' | 'image';
  contentType: 'video' | 'guide' | 'faq' | 'feature';
  url: string;
  title: string;
  description: string;
  subsection: string;
  category: string;
  order: number;
  steps: Step[];
  faqs: FAQ[];
  features: string[];
  estimatedTime: string;
  difficulty: 'easy' | 'medium' | 'advanced';
  tags: string[];
}
