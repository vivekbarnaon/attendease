import { diag, DiagConsoleLogger, DiagLogLevel } from "@opentelemetry/api";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";

let sdk: NodeSDK | null = null;

function resolveSampleRatio(): number {
  const raw = process.env.OTEL_TRACES_SAMPLER_ARG;
  if (raw !== undefined) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
      return parsed;
    }
  }
  return process.env.NODE_ENV === "production" ? 0.2 : 1.0;
}

/**
 * Initializes OpenTelemetry tracing before Express/HTTP/pg are imported.
 * Safe no-op when OTEL_ENABLED=false or OTEL_EXPORTER_OTLP_ENDPOINT is unset.
 */
export function initTelemetry(): boolean {
  if (sdk) {
    return true;
  }

  if (process.env.OTEL_ENABLED === "false") {
    return false;
  }

  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();
  if (!endpoint) {
    return false;
  }

  if (process.env.OTEL_DEBUG === "true") {
    diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);
  }

  const traceUrl = endpoint.endsWith("/v1/traces")
    ? endpoint
    : `${endpoint.replace(/\/+$/, "")}/v1/traces`;

  const exporter = new OTLPTraceExporter({
    url: traceUrl,
    timeoutMillis: 5000,
  });

  const serviceName =
    process.env.OTEL_SERVICE_NAME?.trim() || "attendease-backend";

  if (!process.env.OTEL_TRACES_SAMPLER) {
    process.env.OTEL_TRACES_SAMPLER = "parentbased_traceidratio";
  }
  if (!process.env.OTEL_TRACES_SAMPLER_ARG) {
    process.env.OTEL_TRACES_SAMPLER_ARG = String(resolveSampleRatio());
  }

  sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: serviceName,
      "deployment.environment": process.env.NODE_ENV || "development",
    }),
    traceExporter: exporter,
    instrumentations: [
      getNodeAutoInstrumentations({
        "@opentelemetry/instrumentation-fs": { enabled: false },
        "@opentelemetry/instrumentation-dns": { enabled: false },
        "@opentelemetry/instrumentation-pg": {
          enhancedDatabaseReporting: false,
        },
        "@opentelemetry/instrumentation-http": {
          ignoreIncomingRequestHook: (req) =>
            req.url === "/api/health" || req.url === "/metrics",
        },
      }),
    ],
  });

  sdk.start();
  return true;
}

export async function shutdownTelemetry(): Promise<void> {
  if (!sdk) {
    return;
  }
  const activeSdk = sdk;
  sdk = null;
  await activeSdk.shutdown().catch(() => {});
}
