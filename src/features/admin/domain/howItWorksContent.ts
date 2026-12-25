/**
 * How-it-works content rules: the option tables the admin form offers,
 * YouTube link handling, the empty and edit forms, what a save sends, and
 * the step/FAQ/feature list edits. Pure: no React, no requests.
 */
import type { FAQ, HowItWorksFormData, SiteContent, Step } from './siteContent';

export const SUBSECTIONS = [
  { id: 'getting-started', label: 'Getting Started' },
  { id: 'premium-features', label: 'Premium Features' },
  { id: 'agencies', label: 'For Agencies' },
  { id: 'agents', label: 'For Agents' },
  { id: 'buyers', label: 'For Buyers' },
  { id: 'sellers', label: 'For Sellers' },
];

export const CATEGORIES = [
  { id: 'registration', label: 'Registration & Login' },
  { id: 'subscription', label: 'Subscriptions & Payments' },
  { id: 'listing-creation', label: 'Creating Listings' },
  { id: 'listing-promotion', label: 'Promoting Listings' },
  { id: 'agency-creation', label: 'Creating an Agency' },
  { id: 'agency-management', label: 'Managing Agency' },
  { id: 'become-agent', label: 'Becoming an Agent' },
  { id: 'agent-profile', label: 'Agent Profile' },
  { id: 'property-search', label: 'Searching Properties' },
  { id: 'saved-searches', label: 'Saved Searches & Alerts' },
  { id: 'messaging', label: 'Messaging & Inquiries' },
  { id: 'account-settings', label: 'Account Settings' },
  { id: 'general', label: 'General' },
];

export const CONTENT_TYPES = [
  { id: 'video', label: 'Video Tutorial', iconId: 'PlayCircleIcon' },
  { id: 'guide', label: 'Step-by-Step Guide', iconId: 'BookOpenIcon' },
  { id: 'faq', label: 'FAQ Section', iconId: 'QuestionMarkCircleIcon' },
  { id: 'feature', label: 'Feature Highlight', iconId: 'SparklesIcon' },
];

/**
 * Converts any YouTube URL format to an embed URL.
 * Supports: watch?v=, youtu.be/, shorts/, embed/, and live/ URLs.
 * Returns the original URL if it's not a recognized YouTube URL.
 */
export function convertToYouTubeEmbedUrl(url: string): string {
  if (!url) return url;
  const trimmed = url.trim();

  // Already an embed URL
  if (trimmed.includes('youtube.com/embed/')) return trimmed;

  // Extract video ID from various YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) {
      return `https://www.youtube.com/embed/${match[1]}`;
    }
  }

  return trimmed;
}

/**
 * Checks if a URL is any kind of YouTube URL (not just embed).
 */
export function isYouTubeUrl(url: string): boolean {
  if (!url) return false;
  return /(?:youtube\.com|youtu\.be)/.test(url);
}

export const ICON_OPTIONS = [
  { id: 'user', label: 'User' },
  { id: 'building', label: 'Building' },
  { id: 'document', label: 'Document' },
  { id: 'credit-card', label: 'Credit Card' },
  { id: 'check', label: 'Check' },
  { id: 'search', label: 'Search' },
  { id: 'home', label: 'Home' },
  { id: 'star', label: 'Star' },
  { id: 'bell', label: 'Bell' },
  { id: 'chat', label: 'Chat' },
  { id: 'settings', label: 'Settings' },
  { id: 'upload', label: 'Upload' },
];

/** The form for a new item, ordered at `order`. */
export const emptyHowItWorksForm = (order: number): HowItWorksFormData => ({
  key: '',
  type: 'video',
  contentType: 'video',
  url: '',
  title: '',
  description: '',
  subsection: 'getting-started',
  category: 'general',
  order,
  steps: [],
  faqs: [],
  features: [],
  estimatedTime: '',
  difficulty: 'easy',
  tags: [],
});

/** The form for editing a saved item, with defaults for what it lacks. */
export const formFromSiteContent = (item: SiteContent): HowItWorksFormData => ({
  key: item.key,
  type: item.type,
  contentType: item.contentType || 'video',
  url: item.url,
  title: item.title,
  description: item.description || '',
  subsection: item.subsection || 'getting-started',
  category: item.category || 'general',
  order: item.order,
  steps: item.steps || [],
  faqs: item.faqs || [],
  features: item.features || [],
  estimatedTime: item.estimatedTime || '',
  difficulty: item.difficulty || 'easy',
  tags: item.tags || [],
});

/**
 * What a save sends: the form in the how-it-works section. Guides and FAQs
 * need no link, so they get a placeholder; a video link becomes an embed link.
 */
export const howItWorksSubmitData = (formData: HowItWorksFormData) => ({
  ...formData,
  section: 'how-it-works',
  url: formData.contentType === 'guide' || formData.contentType === 'faq'
    ? 'placeholder'
    : convertToYouTubeEmbedUrl(formData.url),
});

/** A blank step numbered after the others. */
export const newStep = (steps: Step[]): Step => ({
  stepNumber: steps.length + 1,
  title: '',
  description: '',
  icon: 'check',
  duration: '',
  tips: [],
});

/** Steps numbered 1..n in their current order. */
export const renumberSteps = (steps: Step[]): Step[] => steps.map((step, i) => ({ ...step, stepNumber: i + 1 }));

/** The steps with one moved up or down, renumbered; null when it is already at that end. */
export const moveStepIn = (steps: Step[], index: number, direction: 'up' | 'down'): Step[] | null => {
  if (direction === 'up' && index === 0) return null;
  if (direction === 'down' && index === steps.length - 1) return null;
  const newSteps = [...steps];
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  [newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]];
  return renumberSteps(newSteps);
};

/** A blank FAQ ordered after the others. */
export const newFaq = (faqs: FAQ[]): FAQ => ({ question: '', answer: '', order: faqs.length });

/** FAQs ordered 0..n-1 in their current order. */
export const reorderFaqs = (faqs: FAQ[]): FAQ[] => faqs.map((faq, i) => ({ ...faq, order: i }));
