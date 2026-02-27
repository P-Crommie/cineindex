import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { QueryCacheNotifyEvent } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import Layout from '@/components/layout/Layout';
import SearchPage from '@/pages/SearchPage';
import DiscoverPage from '@/pages/DiscoverPage';
import MoviesPage from '@/pages/MoviesPage';
import FavoritesPage from '@/pages/FavoritesPage';
import ActorPage from '@/pages/ActorPage';
import TVPage from '@/pages/TVPage';
import NotFoundPage from '@/pages/NotFoundPage';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import { usePageTracking } from '@/hooks/usePageTracking';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const queryTracer = trace.getTracer('cineindex.query');

// Tracks in-flight query spans so we can end them on success/error.
const activeQuerySpans = new Map<string, ReturnType<typeof queryTracer.startSpan>>();

/**
 * Inner component rendered inside <BrowserRouter> so that usePageTracking
 * can call useLocation().
 */
function AppContent() {
  usePageTracking();

  return (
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
  );
}

export default function App() {
  // Subscribe to the QueryCache to create spans for every data fetch.
  useEffect(() => {
    const unsubscribe = queryClient.getQueryCache().subscribe(
      (event: QueryCacheNotifyEvent) => {
        const { query, action } = event as typeof event & { action?: { type: string; error?: unknown } };
        if (!action) return;

        const queryHash = query.queryHash;
        const keyLabel = String(query.queryKey[0] ?? 'unknown');

        if (action.type === 'fetch') {
          const span = queryTracer.startSpan(`query ${keyLabel}`, {
            attributes: {
              'rq.query.key': JSON.stringify(query.queryKey),
              'rq.query.hash': queryHash,
            },
          });
          activeQuerySpans.set(queryHash, span);
        }

        if (action.type === 'success' || action.type === 'error') {
          const span = activeQuerySpans.get(queryHash);
          if (span) {
            if (action.type === 'error') {
              span.setStatus({ code: SpanStatusCode.ERROR });
            }
            span.end();
            activeQuerySpans.delete(queryHash);
          }
        }
      }
    );

    return unsubscribe;
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}
