/**
 * Web Vitals reporting via OTel metrics.
 *
 * Each Core Web Vital is recorded as a histogram observation on the global
 * MeterProvider (set up in otel.ts). Call reportWebVitals() once after the
 * page mounts; the web-vitals library fires each callback when the browser
 * has a stable measurement for that metric.
 *
 * Metrics emitted:
 *   web_vitals.lcp  — Largest Contentful Paint      (ms)
 *   web_vitals.fid  — First Input Delay              (ms)
 *   web_vitals.cls  — Cumulative Layout Shift        (unitless × 1000, stored as ms unit for uniformity)
 *   web_vitals.fcp  — First Contentful Paint         (ms)
 *   web_vitals.ttfb — Time to First Byte             (ms)
 *
 * Each observation carries two attributes:
 *   web_vital.name   — metric name (LCP, FID, CLS, FCP, TTFB)
 *   web_vital.rating — 'good' | 'needs-improvement' | 'poor'
 */
import { onLCP, onFID, onCLS, onFCP, onTTFB } from 'web-vitals';
import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('cineindex.web-vitals');

const vitalsHistogram = meter.createHistogram('web_vitals', {
  description: 'Core Web Vitals measurements',
  unit: 'ms',
});

function record(metric: { name: string; value: number; rating: string }): void {
  vitalsHistogram.record(metric.value, {
    'web_vital.name': metric.name,
    'web_vital.rating': metric.rating,
  });
}

export function reportWebVitals(): void {
  onLCP(record);
  onFID(record);
  onCLS(record);
  onFCP(record);
  onTTFB(record);
}
