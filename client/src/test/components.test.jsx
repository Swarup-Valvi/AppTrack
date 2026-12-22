import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StatsBar from '../components/StatsBar.jsx';
import JobModal from '../components/JobModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const job = (status, extra = {}) => ({ _id: status, company: 'Acme', role: 'Dev', status, tags: [], ...extra });

describe('StatsBar', () => {
  it('counts jobs and computes the progress rate', () => {
    const jobs = [job('Wishlist'), job('Applied'), job('Interview'), job('Offer'), job('Rejected')];
    render(<StatsBar jobs={jobs} dueOnly={false} onToggleDue={() => {}} />);
    expect(screen.getByText('Total').previousSibling).toHaveTextContent('5');
    expect(screen.getByText('Applied').previousSibling).toHaveTextContent('4');
    expect(screen.getByText('Progress rate').previousSibling).toHaveTextContent('50%'); // 2 of 4
  });

  it('toggles the follow-up filter', async () => {
    const onToggleDue = vi.fn();
    render(<StatsBar jobs={[]} dueOnly={false} onToggleDue={onToggleDue} />);
    const button = screen.getByRole('button', { name: /Follow-ups due/ });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button);
    expect(onToggleDue).toHaveBeenCalledOnce();
  });
});

describe('JobModal', () => {
  it('shows errors and does not save an empty form', async () => {
    const onSave = vi.fn();
    render(<JobModal defaultStatus="Applied" onSave={onSave} onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Company is required')).toBeInTheDocument();
    expect(screen.getByText('Role is required')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('preselects the column status and sends parsed tags', async () => {
    const onSave = vi.fn().mockResolvedValue();
    render(<JobModal defaultStatus="Interview" onSave={onSave} onClose={() => {}} />);
    expect(screen.getByLabelText('Status')).toHaveValue('Interview');
    await userEvent.type(screen.getByLabelText('Company *'), 'Acme');
    await userEvent.type(screen.getByLabelText('Role *'), 'Dev');
    await userEvent.type(screen.getByLabelText(/Tags/), 'react, node');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ company: 'Acme', role: 'Dev', status: 'Interview', tags: ['react', 'node'], appliedDate: null })
    );
  });

  it('shows the status history when editing', () => {
    const editing = job('Interview', {
      statusHistory: [
        { status: 'Applied', changedAt: '2026-12-01T10:00:00Z' },
        { status: 'Interview', changedAt: '2026-12-10T10:00:00Z' },
      ],
    });
    render(<JobModal job={editing} onSave={() => {}} onClose={() => {}} />);
    expect(screen.getByText('Status history')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});

describe('ConfirmDialog', () => {
  it('focuses Cancel, and Escape cancels', async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<ConfirmDialog title="Delete job?" message="Gone" onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
