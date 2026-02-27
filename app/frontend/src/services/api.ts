import axios from 'axios';
import { trace } from '@opentelemetry/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Inject the active trace ID as a custom header so backend logs can reference
// it even in environments where W3C traceparent propagation is blocked.
api.interceptors.request.use((config) => {
  const span = trace.getActiveSpan();
  if (span) {
    config.headers['X-Trace-Id'] = span.spanContext().traceId;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export default api;
