import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api/api';
import { InviteByEmail } from '@/pages/Admin/InviteByEmail';
import en from '../../../../public/locales/en/translation.json';
import de from '../../../../public/locales/de/translation.json';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
jest.mock('@/api/api', () => ({ api: { post: jest.fn() } }));
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    formatDate: (date: Date) => date.toISOString().slice(0, 10),
  }),
}));

const LINK = 'https://fitness.example.test/invite#abc.def';
const writeText = jest.fn();

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
}

function invite() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InviteByEmail />
    </QueryClientProvider>
  );
  fireEvent.change(screen.getByLabelText('Invite someone by email'), {
    target: { value: 'new@example.test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Invite' }));
}

describe('InviteByEmail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setClipboard({ writeText });
    jest.mocked(api.post).mockResolvedValue({
      link: LINK,
      expiresAt: '2027-01-08T00:00:00.000Z',
    });
  });

  it('shows the link and its expiry, and copies it', async () => {
    invite();
    expect(await screen.findByDisplayValue(LINK)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/admin/invites', {
      body: { email: 'new@example.test' },
      suppressErrorToast: true,
    });
    expect(screen.getByText('Valid until 2027-01-08')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Anyone with this link can register with this address. Send it privately.'
      )
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(LINK));
    expect(
      await screen.findByRole('button', { name: 'Copied' })
    ).toBeInTheDocument();
  });

  it('drops the link when another address is typed', async () => {
    invite();
    await screen.findByDisplayValue(LINK);
    fireEvent.change(screen.getByLabelText('Invite someone by email'), {
      target: { value: 'other@example.test' },
    });
    await waitFor(() =>
      expect(screen.queryByDisplayValue(LINK)).not.toBeInTheDocument()
    );
  });

  it('keeps the link selectable when the clipboard is unavailable', async () => {
    setClipboard(undefined);
    invite();
    const field = await screen.findByDisplayValue(LINK);
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(field).toHaveFocus());
    expect(
      screen.queryByRole('button', { name: 'Copied' })
    ).not.toBeInTheDocument();
  });

  it.each([
    [409, 'This address already has an account.'],
    [403, 'Password sign-in is turned off on this server.'],
    [400, 'Enter a valid email address.'],
    [500, 'The invite could not be created. Please try again.'],
  ])('explains a %s answer', async (status, message) => {
    jest.mocked(api.post).mockRejectedValue({ status });
    invite();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByDisplayValue(LINK)).not.toBeInTheDocument();
  });

  it('has the same texts in English and German', () => {
    expect(Object.keys(de.accountInvite).sort()).toEqual(
      Object.keys(en.accountInvite).sort()
    );
  });
});
