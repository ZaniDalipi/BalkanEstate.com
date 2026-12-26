import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AgentScoringPanel from '../components/AgentScoringPanel';
import AgencyScoringPanel from '@/src/features/agencies/components/AgencyScoringPanel';

describe.each([['agent', AgentScoringPanel], ['agency', AgencyScoringPanel]])('%s ranking score panel', (_name, Panel) => {
  it('stays folded up until it is opened', () => {
    render(<Panel />);
    const toggle = screen.getByRole('button');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list')).toBeInTheDocument();
  });
});
