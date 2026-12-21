import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LogTable from './LogTable';

const logs = [
  { _id: '1', timestamp: '2026-12-20T10:00:00.000Z', level: 'ERROR', service: 'payment-api', message: 'DB connection timeout' },
  { _id: '2', timestamp: '2026-12-20T10:01:00.000Z', level: 'INFO', service: 'auth-api', message: 'User logged in' },
];

describe('LogTable', () => {
  test('shows a loading message on the first load', () => {
    render(<LogTable logs={[]} loading error="" />);
    expect(screen.getByText('Loading logs...')).toBeInTheDocument();
  });

  test('shows the error message', () => {
    render(<LogTable logs={[]} loading={false} error="Request failed" />);
    expect(screen.getByText('Error: Request failed')).toBeInTheDocument();
  });

  test('shows an empty state when nothing matches', () => {
    render(<LogTable logs={[]} loading={false} error="" />);
    expect(screen.getByText('No logs match these filters.')).toBeInTheDocument();
  });

  test('renders one row per log with a colored level badge', () => {
    render(<LogTable logs={logs} loading={false} error="" />);
    expect(screen.getAllByRole('row')).toHaveLength(3); // header + 2 logs
    expect(screen.getByText('DB connection timeout')).toBeInTheDocument();
    expect(screen.getByText('ERROR')).toHaveClass('badge-error');
    expect(screen.getByText('INFO')).toHaveClass('badge-info');
  });
});