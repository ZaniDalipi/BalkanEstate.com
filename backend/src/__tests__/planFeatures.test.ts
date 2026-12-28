import { currentPlanFeatures } from '../utils/planFeatures';

describe('currentPlanFeatures', () => {
  it.each(['Unlimited AI chat', 'Unlimited AI chat (no spam)', '3 AI chat messages', '100 AI messages', 'Unlimited AI messages per month', '{aiMessagesLimit} AI messages per month', ' AI messages/month '])(
    'leaves out %p', (line) => {
      expect(currentPlanFeatures([line, 'Photo gallery'])).toEqual(['Photo gallery']);
    });

  it('keeps everything else, other AI features included', () => {
    const lines = ['Unlimited AI & insights', 'Unlimited AI image descriptions per month', '20 insights per month', 'Live chat support'];
    expect(currentPlanFeatures(lines)).toEqual(lines);
  });

  it('copes with a plan without features', () => {
    expect(currentPlanFeatures(undefined)).toEqual([]);
  });
});
