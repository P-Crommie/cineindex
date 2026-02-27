import { describe, it, expect } from 'vitest';
import { render, screen } from './test-utils';
import Sidebar from '@/components/layout/Sidebar';

describe('Sidebar', () => {
  it('renders the sidebar element with the correct id', () => {
    render(<Sidebar />);
    expect(document.getElementById('sidebar')).toBeInTheDocument();
  });

  it('renders the Search Actors nav link', () => {
    render(<Sidebar />);
    expect(screen.getByText('Search Actors')).toBeInTheDocument();
  });

  it('renders the Discover nav link', () => {
    render(<Sidebar />);
    expect(screen.getByText('Discover')).toBeInTheDocument();
  });

  it('renders the Movies nav link', () => {
    render(<Sidebar />);
    expect(screen.getByText('Movies')).toBeInTheDocument();
  });

  it('renders the TV Shows nav link', () => {
    render(<Sidebar />);
    expect(screen.getByText('TV Shows')).toBeInTheDocument();
  });

  it('renders the Favorites nav link', () => {
    render(<Sidebar />);
    expect(screen.getByText('Favorites')).toBeInTheDocument();
  });

  it('renders the Metrics external link', () => {
    render(<Sidebar />);
    const link = screen.getByRole('link', { name: /metrics/i });
    expect(link).toHaveAttribute('href', '/metrics');
  });
});
