import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('cineindex.navigation');

/**
 * Records a span for each client-side route change.
 *
 * Must be called inside a component that is rendered within a <BrowserRouter>.
 */
export function usePageTracking(): void {
  const location = useLocation();
  const prevPath = useRef(location.pathname);

  useEffect(() => {
    const span = tracer.startSpan(`navigation ${location.pathname}`, {
      attributes: {
        'page.path': location.pathname,
        'page.from': prevPath.current,
        'page.search': location.search,
      },
    });
    span.end();
    prevPath.current = location.pathname;
  }, [location.pathname]);
}
