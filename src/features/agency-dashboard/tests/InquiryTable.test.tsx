import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import InquiryTable from '../presentation/components/leads/InquiryTable';
import type { DashboardInquiry } from '../domain/dashboardTypes';

const inquiry = {
  id: 'i1', propertyTitle: 'Flat in Tirana', buyerName: 'A Buyer', message: 'Is it free?', date: '2026-01-01', status: 'new', assignedAgentName: 'An Agent',
} as unknown as DashboardInquiry;

const show = (canAssign: boolean) => {
  const onAssign = vi.fn();
  render(
    <InquiryTable inquiries={[inquiry]} isLoading={false} agents={[{ id: 'a2', name: 'Second Agent' }]} canAssign={canAssign}
      onAssign={onAssign} total={1} page={1} limit={10} onPageChange={() => undefined} />,
  );
  return onAssign;
};

describe('InquiryTable', () => {
  it('lets a manager hand out a lead', () => {
    const onAssign = show(true);
    fireEvent.click(screen.getByRole('button', { name: /An Agent/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Second Agent' }));
    expect(onAssign).toHaveBeenCalledWith('i1', 'a2');
  });

  it('shows a member who has it, without a control', () => {
    show(false);
    expect(screen.getByText('An Agent')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /An Agent/ })).toBeNull();
  });
});
