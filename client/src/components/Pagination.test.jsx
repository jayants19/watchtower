import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Pagination from './Pagination';

describe('Pagination', () => {
  test('disables Prev on the first page and goes forward', async () => {
    const onPageChange = vi.fn();
    render(<Pagination pagination={{ page: 1, totalPages: 3, total: 42 }} onPageChange={onPageChange} />);

    expect(screen.getByText('42 logs')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Prev' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  test('disables Next on the last page and goes back', async () => {
    const onPageChange = vi.fn();
    render(<Pagination pagination={{ page: 3, totalPages: 3, total: 42 }} onPageChange={onPageChange} />);

    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Prev' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  test('uses a custom label', () => {
    render(<Pagination pagination={{ page: 1, totalPages: 1, total: 5 }} onPageChange={() => {}} label="alerts" />);
    expect(screen.getByText('5 alerts')).toBeInTheDocument();
  });
});