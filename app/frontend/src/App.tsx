import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import Layout from '@/components/layout/Layout';
import SearchPage from '@/pages/SearchPage';
import DiscoverPage from '@/pages/DiscoverPage';
import MoviesPage from '@/pages/MoviesPage';
import FavoritesPage from '@/pages/FavoritesPage';
import ActorPage from '@/pages/ActorPage';
import TVPage from '@/pages/TVPage';
import NotFoundPage from '@/pages/NotFoundPage';
import ErrorBoundary from '@/components/shared/ErrorBoundary';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<SearchPage />} />
              <Route path="discover" element={<DiscoverPage />} />
              <Route path="movies" element={<MoviesPage />} />
              <Route path="tv" element={<TVPage />} />
              <Route path="favorites" element={<FavoritesPage />} />
              <Route path="actor/:id" element={<ActorPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ErrorBoundary>
      </BrowserRouter>
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}
