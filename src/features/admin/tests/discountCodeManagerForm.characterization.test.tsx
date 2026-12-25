/**
 * Characterization of the discount-code create and bulk-generate windows
 * before their split: markup (snapshots) and what each field, the plan
 * checklist, submit and close call.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CreateCodeModal } from '@/src/features/admin/presentation/components/discount-code-form/CreateCodeModal';
import { BulkGenerateModal } from '@/src/features/admin/presentation/components/discount-code-form/BulkGenerateModal';
import type { BulkForm, NewCodeForm } from '@/src/features/admin/presentation/hooks/useDiscountCodeManager';

const code: NewCodeForm = {
  code: 'SUMMER', discountType: 'percentage', discountValue: 15, validUntil: '2026-08-01T10:00', usageLimit: 5,
  description: 'note', applicablePlans: ['seller_pro_monthly'], minimumPurchaseAmount: 20, source: 'promotion',
};
const bulk: BulkForm = { count: 25, prefix: 'XMAS', discountType: 'fixed', discountValue: 5, validUntil: '2026-12-31T23:59', usageLimit: 2 };

const createProps = (newCode: NewCodeForm = code) => ({
  newCode, setNewCode: vi.fn(), handleNewCodeNumber: vi.fn(), onSubmit: vi.fn((e: React.FormEvent) => e.preventDefault()), onClose: vi.fn(),
});
const bulkProps = () => ({
  bulkForm: bulk, setBulkForm: vi.fn(), handleBulkFormNumber: vi.fn(), onSubmit: vi.fn((e: React.FormEvent) => e.preventDefault()), onClose: vi.fn(),
});

describe('CreateCodeModal (characterization)', () => {
  it.each(['promotion', 'seasonal', 'referral', 'admin', 'other'])('markup with source %s', source => {
    const { container } = render(<CreateCodeModal {...createProps({ ...code, source })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('each field updates the form; numbers go through the number handler with their minimum', () => {
    const p = createProps();
    render(<CreateCodeModal {...p} />);
    fireEvent.change(screen.getByDisplayValue('SUMMER'), { target: { value: 'winter' } });
    fireEvent.change(screen.getByDisplayValue('2026-08-01T10:00'), { target: { value: '2026-09-01T10:00' } });
    fireEvent.change(screen.getByDisplayValue('note'), { target: { value: 'n2' } });
    const [type, source] = screen.getAllByRole('combobox');
    fireEvent.change(type, { target: { value: 'fixed' } });
    fireEvent.change(source, { target: { value: 'referral' } });
    expect(p.setNewCode.mock.calls.map(c => c[0])).toEqual([
      { ...code, code: 'WINTER' }, { ...code, validUntil: '2026-09-01T10:00' }, { ...code, description: 'n2' },
      { ...code, discountType: 'fixed' }, { ...code, source: 'referral' },
    ]);
    fireEvent.change(screen.getByDisplayValue('15'), { target: { value: '30' } });
    fireEvent.change(screen.getByDisplayValue('5'), { target: { value: '9' } });
    fireEvent.change(screen.getByDisplayValue('20'), { target: { value: '0' } });
    expect(p.handleNewCodeNumber.mock.calls).toEqual([['discountValue', '30', 1], ['usageLimit', '9', 1], ['minimumPurchaseAmount', '0', 0]]);
  });

  it('the plan checklist adds and removes plans', () => {
    const p = createProps();
    render(<CreateCodeModal {...p} />);
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(9);
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[1]);
    expect(p.setNewCode.mock.calls.map(c => (c[0] as NewCodeForm).applicablePlans)).toEqual([
      ['seller_pro_monthly', 'listing_promotion_15days'], [],
    ]);
  });

  it('submit and both close buttons', () => {
    const p = createProps();
    const { container } = render(<CreateCodeModal {...p} />);
    fireEvent.submit(container.querySelector('form')!);
    expect(p.onSubmit).toHaveBeenCalledTimes(1);
    container.querySelectorAll('button[type="button"], button:not([type])').forEach(b => fireEvent.click(b));
    expect(p.onClose).toHaveBeenCalledTimes(2);
  });
});

describe('BulkGenerateModal (characterization)', () => {
  it('markup', () => {
    const { container } = render(<BulkGenerateModal {...bulkProps()} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('fields, submit and close', () => {
    const p = bulkProps();
    const { container } = render(<BulkGenerateModal {...p} />);
    fireEvent.change(screen.getByDisplayValue('XMAS'), { target: { value: 'eas' } });
    fireEvent.change(screen.getByDisplayValue('2026-12-31T23:59'), { target: { value: '2027-01-31T23:59' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'percentage' } });
    expect(p.setBulkForm.mock.calls.map(c => c[0])).toEqual([
      { ...bulk, prefix: 'EAS' }, { ...bulk, validUntil: '2027-01-31T23:59' }, { ...bulk, discountType: 'percentage' },
    ]);
    fireEvent.change(screen.getByDisplayValue('25'), { target: { value: '50' } });
    fireEvent.change(screen.getByDisplayValue('5'), { target: { value: '7' } });
    fireEvent.change(screen.getByDisplayValue('2'), { target: { value: '3' } });
    expect(p.handleBulkFormNumber.mock.calls).toEqual([['count', '50', 1], ['discountValue', '7', 1], ['usageLimit', '3', 1]]);
    fireEvent.submit(container.querySelector('form')!);
    expect(p.onSubmit).toHaveBeenCalledTimes(1);
    container.querySelectorAll('button[type="button"], button:not([type])').forEach(b => fireEvent.click(b));
    expect(p.onClose).toHaveBeenCalledTimes(2);
  });
});
