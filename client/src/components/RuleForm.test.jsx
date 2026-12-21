import { describe, test, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RuleForm from './RuleForm';

const setup = (onCreate = vi.fn().mockResolvedValue()) => {
  render(<RuleForm services={['auth-api']} onCreate={onCreate} />);
  return { onCreate, user: userEvent.setup() };
};

const submit = () => screen.getByRole('button', { name: 'Create rule' });

describe('RuleForm', () => {
  test('requires a name', async () => {
    const { onCreate, user } = setup();
    await user.click(submit());
    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  test('requires at least one level', async () => {
    const { onCreate, user } = setup();
    await user.type(screen.getByLabelText('Name'), 'My rule');
    await user.click(screen.getByLabelText('ERROR'));
    await user.click(screen.getByLabelText('FATAL'));
    await user.click(submit());
    expect(screen.getByText('Pick at least one level')).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  test('submits the default values with the typed name', async () => {
    const { onCreate, user } = setup();
    await user.type(screen.getByLabelText('Name'), '  Payment spike ');
    await user.click(submit());

    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        name: 'Payment spike',
        service: '*',
        levels: ['ERROR', 'FATAL'],
        threshold: 5,
        windowMinutes: 5,
        cooldownMinutes: 10,
      })
    );
  });

  test('shows the server error when creation fails', async () => {
    const { user } = setup(vi.fn().mockRejectedValue(new Error('threshold must be between 1 and 10000')));
    await user.type(screen.getByLabelText('Name'), 'Bad rule');
    await user.click(submit());
    expect(await screen.findByText('threshold must be between 1 and 10000')).toBeInTheDocument();
  });
});