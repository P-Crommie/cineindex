/**
 * OpenTelemetry initialisation for the CineIndex frontend.
 *
 * Import this module once at the top of main.tsx — before React renders —
 * so the providers and instrumentation plugins are active for the entire
 * application lifetime.
 */
import { WebTracerProvider, BatchSpanProcessor } from '@opentelemetry/sdk-trace-web';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { MeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { metrics } from '@opentelemetry/api';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { DocumentLoadInstrumentation } from '@opentelemetry/instrumentation-document-load';
import { XMLHttpRequestInstrumentation } from '@opentelemetry/instrumentation-xml-http-request';
import { UserInteractionInstrumentation } from '@opentelemetry/instrumentation-user-interaction';

// ── Resource ──────────────────────────────────────────────────────────────────
const resource = new Resource({
  'service.name': 'cineindex-frontend',
  'deployment.environment': import.meta.env.VITE_ENVIRONMENT ?? 'development',
});

// ── Exporter ──────────────────────────────────────────────────────────────────
// Sends spans to the OTel Collector over HTTP/OTLP.
// VITE_OTEL_EXPORTER_OTLP_ENDPOINT defaults to empty so the app starts without
// a collector; the BatchSpanProcessor will silently absorb export failures.
const collectorEndpoint = import.meta.env.VITE_OTEL_EXPORTER_OTLP_ENDPOINT ?? '';

const exporter = new OTLPTraceExporter({
  url: collectorEndpoint
    ? `${collectorEndpoint}/v1/traces`
    : 'http://localhost:4318/v1/traces',
});

// ── Provider ──────────────────────────────────────────────────────────────────
const provider = new WebTracerProvider({ resource });

// BatchSpanProcessor buffers spans and flushes in batches, reducing overhead.
provider.addSpanProcessor(new BatchSpanProcessor(exporter));

// register() sets the global tracer provider and installs the W3C
// TraceContext propagator so Axios XHR requests carry a traceparent header.
provider.register();

// ── Metrics ───────────────────────────────────────────────────────────────────
const metricExporter = new OTLPMetricExporter({
  url: collectorEndpoint
    ? `${collectorEndpoint}/v1/metrics`
    : 'http://localhost:4318/v1/metrics',
});

const meterProvider = new MeterProvider({
  resource,
  readers: [
    new PeriodicExportingMetricReader({
      exporter: metricExporter,
      exportIntervalMillis: 30_000,
    }),
  ],
});

metrics.setGlobalMeterProvider(meterProvider);

// ── Auto-instrumentation plugins ──────────────────────────────────────────────
registerInstrumentations({
  tracerProvider: provider,
  instrumentations: [
    // Records page load timing breakdown (DNS, TCP, server response, paint).
    new DocumentLoadInstrumentation(),

    // Intercepts every Axios XHR and creates a child span with http.method,
    // http.url, http.status_code. Injects traceparent into request headers
    // for same-origin calls (our nginx-proxied backend).
    new XMLHttpRequestInstrumentation({
      // Propagate trace context headers to requests matching this pattern.
      // Same-origin is always propagated; this regex also covers explicit
      // host:port combos used in local dev (e.g. http://localhost:8080).
      propagateTraceHeaderCorsUrls: [/localhost/],
    }),

    // Creates spans for user click interactions (button, link, etc.).
    new UserInteractionInstrumentation(),
  ],
});
