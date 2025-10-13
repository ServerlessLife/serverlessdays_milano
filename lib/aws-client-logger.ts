// createDynamoDBDocumentClient.ts
import { DynamoDBClient, DynamoDBClientConfig } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import type {
  FinalizeHandler,
  FinalizeHandlerArguments,
  MetadataBearer,
  Provider,
  RetryStrategyV2,
} from "@aws-sdk/types";

// Optional: swap with pino/winston—just match this shape
export interface LoggerLike {
  info: (...args: any[]) => void;
  warn: (...args: any[]) => void;
  error: (...args: any[]) => void;
}

function isRetryable(err: any): boolean {
  const name = err?.name ?? "";
  const status = err?.$metadata?.httpStatusCode;
  if (err?.$retryable?.throttling) return true;
  if (
    name === "ThrottlingException" ||
    name === "ProvisionedThroughputExceededException"
  )
    return true;
  if (status === 500 || status === 503 || status === 504) return true;
  if (name === "TimeoutError" || name === "NetworkingError") return true;
  if (err?.$retryable) return true;
  return false;
}

// Full-jitter backoff (ms)
function backoffMs(attempt: number, base = 100, cap = 20_000) {
  const exp = Math.min(cap, base * Math.pow(2, attempt - 1));
  return Math.floor(Math.random() * exp);
}

/** Minimal RetryStrategy that logs every retry attempt */
class LoggingRetryStrategy implements RetryStrategyV2 {
  readonly mode = "standard" as const;
  private readonly maxAttemptsProvider: Provider<number>;
  private readonly logger: LoggerLike;

  constructor(
    opts: { maxAttempts?: number | Provider<number>; logger?: LoggerLike } = {}
  ) {
    const { maxAttempts = 3, logger = console } = opts;
    this.maxAttemptsProvider =
      typeof maxAttempts === "function" ? maxAttempts : async () => maxAttempts;
    this.logger = logger;
  }

  async retry<T extends MetadataBearer>(
    next: FinalizeHandler<any, T>,
    args: FinalizeHandlerArguments<any>
  ): Promise<T> {
    const maxAttempts = Math.max(1, await this.maxAttemptsProvider());
    let attempt = 1;
    let totalDelay = 0;

    try {
      const out = await next(args);
      (out as any).$metadata = {
        ...(out as any).$metadata,
        attempts: attempt,
        totalRetryDelay: totalDelay,
      };
      return out;
    } catch (err: any) {
      if (!isRetryable(err) || attempt >= maxAttempts) throw err;

      while (attempt < maxAttempts) {
        const delay = backoffMs(attempt);
        this.logger.warn(
          `[SDK Retry] ${args.request?.method ?? ""} ${args.request?.hostname ?? "dynamodb"} ` +
            `attempt ${attempt + 1} in ${delay}ms due to ${err?.name ?? "Error"}`
        );
        await new Promise((r) => setTimeout(r, delay));
        totalDelay += delay;
        attempt++;

        try {
          const out = await next(args);
          (out as any).$metadata = {
            ...(out as any).$metadata,
            attempts: attempt,
            totalRetryDelay: totalDelay,
          };
          return out;
        } catch (e2: any) {
          if (!isRetryable(e2) || attempt >= maxAttempts) throw e2;
          err = e2; // continue loop and log again
        }
      }
      throw err;
    }
  }
}

/** ✨ Simple factory: create a DocumentClient that logs all SDK retries */
export function createDynamoDBDocumentClient(
  config: DynamoDBClientConfig = {},
  opts: { maxAttempts?: number | Provider<number>; logger?: LoggerLike } = {}
): DynamoDBDocumentClient {
  const retryStrategy = new LoggingRetryStrategy({
    maxAttempts: opts.maxAttempts ?? config.maxAttempts ?? 3,
    logger: opts.logger ?? console,
  });

  const ddb = new DynamoDBClient({
    ...config,
    retryStrategy, // ensure our logging strategy is used
  });

  const doc = DynamoDBDocumentClient.from(ddb);

  // Optional: one-line summary per command if there were retries
  doc.middlewareStack.add(
    (next, context) => async (args) => {
      const out = await next(args);
      const meta = (out as any)?.$metadata ?? {};
      if (meta.attempts > 1) {
        (opts.logger ?? console).info(
          `[SDK Retry Summary] ${context.clientName}.${context.commandName} attempts=${meta.attempts} totalDelayMs=${meta.totalRetryDelay}`
        );
      }
      return out;
    },
    { step: "finalizeRequest", name: "retrySummaryLogger" }
  );

  return doc;
}
