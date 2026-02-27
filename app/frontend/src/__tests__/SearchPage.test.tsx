import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from './test-utils';
import userEvent from '@testing-library/user-event';
import SearchPage from '@/pages/SearchPage';
import { useSearchActor, useAddFavorite } from '@/hooks/useActors';

vi.mock('@/hooks/useActors');
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
}));

const mockedUseSearchActor = vi.mocked(useSearchActor);
const mockedUseAddFavorite = vi.mocked(useAddFavorite);

describe('SearchPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseSearchActor.mockReturnValue({
      data: null,
      isLoading: false,
      error: null,
    } as ReturnType<typeof useSearchActor>);
    mockedUseAddFavorite.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useAddFavorite>);
  });

  it('renders the search input with an actor name placeholder', () => {
    render(<SearchPage />);
    expect(screen.getByPlaceholderText(/actor name/i)).toBeInTheDocument();
  });

  it('renders a submit button', () => {
    render(<SearchPage />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('restores the query value from the URL query param', () => {
    render(<SearchPage />, { initialEntries: ['/?q=Brad%20Pitt'] });
    expect(screen.getByPlaceholderText(/actor name/i)).toHaveValue('Brad Pitt');
  });

  it('shows a loading spinner while a search is running', () => {
    mockedUseSearchActor.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    } as ReturnType<typeof useSearchActor>);
    render(<SearchPage />, { initialEntries: ['/?q=Tom'] });
    expect(screen.getByText(/searching/i)).toBeInTheDocument();
  });

  it('shows an error alert when the search fails', () => {
    mockedUseSearchActor.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Service unavailable'),
    } as ReturnType<typeof useSearchActor>);
    render(<SearchPage />, { initialEntries: ['/?q=Tom'] });
    expect(screen.getByText(/service unavailable/i)).toBeInTheDocument();
  });

  it('updates the input value as the user types', async () => {
    const user = userEvent.setup();
    render(<SearchPage />);
    const input = screen.getByPlaceholderText(/actor name/i);
    await user.type(input, 'Keanu');
    expect(input).toHaveValue('Keanu');
  });

  it('does not trigger a search when the input is empty on submit', async () => {
    const user = userEvent.setup();
    render(<SearchPage />);
    await user.click(screen.getByRole('button'));
    // hook is called with '' on every render — never with a real query
    expect(mockedUseSearchActor).toHaveBeenCalledWith('');
    expect(mockedUseSearchActor).not.toHaveBeenCalledWith(expect.stringMatching(/\S/));
  });
});
