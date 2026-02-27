"""OpenTelemetry instrumentation setup for CineIndex backend."""
import re
import json
import logging
from typing import TYPE_CHECKING

from opentelemetry import trace, metrics
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.resources import Resource
from opentelemetry.instrumentation.flask import FlaskInstrumentor
from opentelemetry.instrumentation.requests import RequestsInstrumentor
from opentelemetry.instrumentation.pymongo import PymongoInstrumentor
from opentelemetry.instrumentation.redis import RedisInstrumentor

if TYPE_CHECKING:
    from flask import Flask
    from config import Config


_API_KEY_PATTERN = re.compile(r'api_key=[^&]+')


def _sanitize_url(url: str) -> str:
    """Strip TMDB api_key from URLs before recording in spans."""
    return _API_KEY_PATTERN.sub('api_key=REDACTED', url)


class _OTelJsonFormatter(logging.Formatter):
    """
    Formats every log record as a single JSON line.

    Fields emitted:
      timestamp, level, logger, message, trace_id, span_id, exception (if any)

    trace_id / span_id come from the active OTel span so each log line can be
    joined to the corresponding trace in Jaeger / Grafana Tempo.
    """

    def format(self, record: logging.LogRecord) -> str:
        ctx = trace.get_current_span().get_span_context()
        entry: dict = {
            'timestamp': self.formatTime(record),
            'level': record.levelname,
            'logger': record.name,
            'message': record.getMessage(),
            'trace_id': format(ctx.trace_id, '032x') if ctx.is_valid else None,
            'span_id': format(ctx.span_id, '016x') if ctx.is_valid else None,
        }
        if record.exc_info:
            entry['exception'] = self.formatException(record.exc_info)
        return json.dumps(entry)


def configure_telemetry(app: 'Flask', config: 'Config') -> None:
    """
    Initialise OTel providers and register all auto-instrumentors.

    Call this once after the Flask app is created, before the first request.
    """
    resource = Resource.create({
        'service.name': config.OTEL_SERVICE_NAME,
        'deployment.environment': config.OTEL_ENVIRONMENT,
    })

    # ── Traces ──────────────────────────────────────────────────────────────
    tracer_provider = TracerProvider(resource=resource)
    tracer_provider.add_span_processor(
        BatchSpanProcessor(
            OTLPSpanExporter(
                endpoint=f"{config.OTEL_EXPORTER_OTLP_ENDPOINT}/v1/traces"
            )
        )
    )
    trace.set_tracer_provider(tracer_provider)

    # ── Metrics ──────────────────────────────────────────────────────────────
    meter_provider = MeterProvider(
        resource=resource,
        metric_readers=[
            PeriodicExportingMetricReader(
                OTLPMetricExporter(
                    endpoint=f"{config.OTEL_EXPORTER_OTLP_ENDPOINT}/v1/metrics"
                )
            )
        ],
    )
    metrics.set_meter_provider(meter_provider)

    # ── Auto-instrumentation ─────────────────────────────────────────────────
    # Flask: instruments all route handlers — adds http.method, http.route,
    #        http.status_code, net.host.name to every request span.
    FlaskInstrumentor().instrument_app(app)

    # requests: instruments TMDBService._make_request() HTTP calls.
    #           url_filter strips the TMDB api_key from recorded URLs.
    RequestsInstrumentor().instrument(url_filter=_sanitize_url)

    # pymongo: instruments all MongoClient operations in repositories.
    #          Records db.system, db.name, db.mongodb.collection, db.operation.
    PymongoInstrumentor().instrument()

    # redis: instruments all Redis commands in CacheService.
    #        Records db.system, db.redis.database_index, net.peer.name.
    RedisInstrumentor().instrument()

    # ── Structured JSON logging with trace correlation ────────────────────────
    # Replace the plain-text formatter on every existing root handler with the
    # JSON formatter. Each log line becomes a parseable JSON object containing
    # the active trace_id and span_id so log backends (EFK/Loki) can join
    # log entries to their parent trace.
    _json_formatter = _OTelJsonFormatter()
    for handler in logging.root.handlers:
        handler.setFormatter(_json_formatter)
