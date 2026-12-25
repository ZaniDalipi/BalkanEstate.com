/**
 * Characterization of the admin sidebar before its split: open and collapsed,
 * with badges (snapshots), and what the group headers, items, collapse toggle
 * and mobile close do.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminSidebar from '@/src/features/admin/presentation/components/AdminSidebar';
import type { AdminView } from '@/src/features/admin/domain/adminView';

const props = (over: Record<string, unknown> = {}) => ({
  activeSection: 'inquiries' as AdminView, onSectionChange: vi.fn(), collapsed: false, onCollapsedChange: vi.fn(),
  mobileOpen: false, onMobileClose: vi.fn(),
  stats: { totalProperties: 150, totalAgencies: 0, newInquiries: 3, unverifiedUsers: 12, pendingVillas: 1 }, ...over,
});

describe('AdminSidebar (characterization)', () => {
  it('open, with badges, the mobile drawer closed', () => {
    const { container } = render(<AdminSidebar {...props()} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('collapsed, the mobile drawer open, no stats', () => {
    const { container } = render(<AdminSidebar {...props({ collapsed: true, mobileOpen: true, stats: undefined })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a group header hides and shows its items; the system group starts closed', () => {
    render(<AdminSidebar {...props()} />);
    expect(screen.queryAllByText('admin:sidebar.emailTemplates')).toHaveLength(0);
    fireEvent.click(screen.getAllByText('admin:sidebar.system')[0]);
    expect(screen.getAllByText('admin:sidebar.emailTemplates')).toHaveLength(2);
    fireEvent.click(screen.getAllByText('admin:sidebar.overview')[0]);
    // Both drawers share the one open-groups state.
    expect(screen.queryAllByText('admin:sidebar.dashboard')).toHaveLength(0);
  });

  it('an item opens its section; collapse and mobile close call back', () => {
    const p = props();
    render(<AdminSidebar {...p} />);
    fireEvent.click(screen.getAllByText('admin:sidebar.properties')[0]);
    expect(p.onSectionChange).toHaveBeenCalledWith('properties');
    fireEvent.click(screen.getAllByText('admin:ui.adminSidebar.collapse')[0]);
    expect(p.onCollapsedChange).toHaveBeenCalledWith(true);
    fireEvent.click(document.querySelector('aside button')!);
    expect(p.onMobileClose).toHaveBeenCalledTimes(1);
  });
});
