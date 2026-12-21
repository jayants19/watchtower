import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FilterBar from './FilterBar';

const baseFilters = { service: '', levels: [], q: '', from: '', to: '', order: 'desc' };

const setup = (overrides = {}) => {
  const props = {
    filters: { ...baseFilters, ...overrides },
    services: ['auth-api', 'payment-api'],
    onChange: vi.fn(),
    onReset: vi.fn(),
    onRefresh: vi.fn(),
  };
  render(<FilterBar {...props} />);
  return { props, user: userEvent.setup() };
};

describe('FilterBar', () => {
  test('adds a level when its chip is clicked', async () => {
    const { props, user } = setup();
    await user.click(screen.getByLabelText('ERROR'));
    expect(props.onChange).toHaveBeenCalledWith({ levels: ['ERROR'] });
  });

  test('removes a level when an active chip is clicked', async () => {
    const { props, user } = setup({ levels: ['ERROR', 'WARN'] });
    await user.click(screen.getByLabelText('ERROR'));
    expect(props.onChange).toHaveBeenCalledWith({ levels: ['WARN'] });
  });

  test('reports typed search text', async () => {
    const { props, user } = setup();
    await user.type(screen.getByPlaceholderText('Search message...'), 'a');
    expect(props.onChange).toHaveBeenCalledWith({ q: 'a' });
  });

  test('lists services and reports the selected one', async () => {
    const { props, user } = setup();
    await user.selectOptions(screen.getByDisplayValue('All services'), 'auth-api');
    expect(props.onChange).toHaveBeenCalledWith({ service: 'auth-api' });
  });

  test('calls reset and refresh handlers', async () => {
    const { props, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(props.onReset).toHaveBeenCalledTimes(1);
    expect(props.onRefresh).toHaveBeenCalledTimes(1);
  });
});