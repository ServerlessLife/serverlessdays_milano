# AWS SDK Retry Logging Configuration

This project includes comprehensive logging for all AWS SDK retries and requests. The logging system provides detailed insights into:

- Connection retries
- Request/response cycles
- Error details and retry attempts
- Performance metrics
- Throttling detection

## 🔧 Environment Variables

The following environment variables enable different levels of AWS SDK logging:

### Core Logging Variables

- `AWS_NODEJS_CONNECTION_RETRY_LOG=1` - Enables connection retry logging
- `AWS_SDK_JS_LOG=debug` - Enables detailed AWS SDK debug logging
- `NODE_OPTIONS=--enable-source-maps` - Enables source map support for better stack traces

### Additional Debug Variables

- `AWS_NODEJS_CONNECTION_REUSE_ENABLED=1` - Enables connection reuse logging
- `AWS_MAX_ATTEMPTS=5` - Sets maximum retry attempts (default: 3)
- `AWS_RETRY_MODE=adaptive` - Sets retry mode (standard, adaptive, legacy)

## 📊 Logging Levels

### Request/Response Logging

```
[AWS-REQUEST] - Outgoing AWS API requests
[AWS-RESPONSE] - Successful API responses with timing
[AWS-ERROR] - Failed API requests with error details
```

### Retry Logging

```
[RETRY-ATTEMPT] - Each retry attempt with error context
[RETRY-DELAY] - Delay calculations between retries
[RETRY-DECISION] - Retry decision logic
[RETRY-SUCCESS] - Successful retry completion
[RETRY-FAILED] - Individual retry attempt failures
[RETRY-EXHAUSTED] - All retries exhausted
```

### Lambda Function Logging

```
[LAMBDA-START] - Function execution start
[LAMBDA-END] - Function execution summary
[RECORD-PROCESSING] - DynamoDB stream record processing
[RECORD-SUCCESS] - Successful record processing
[RECORD-ERROR] - Failed record processing
```

## 🚀 Usage Examples

### Run Sample Scripts with Retry Logging

```bash
# All scripts now include retry logging by default
npm run put-get-record      # Basic put/get operations
npm run batch-put-get       # Batch operations
npm run search-city         # Query operations
npm run test-stream         # Stream testing
```

### Deploy with Enhanced Logging

```bash
npm run deploy  # Lambda function automatically includes retry logging
```

### View Logs in CloudWatch

1. Go to CloudWatch Logs
2. Find log group: `/aws/lambda/serverlessdays-stream-processor`
3. Look for log entries with prefixes like `[AWS-REQUEST]`, `[RETRY-ATTEMPT]`, etc.

## 🔍 Log Output Examples

### Successful Request with Retries

```
[AWS-REQUEST] PutCommand: {
  "operation": "PutCommand",
  "timestamp": "2025-09-28T10:30:00.000Z",
  "input": { "TableName": "serverlessdays", ... }
}
[RETRY-ATTEMPT] PutCommand - Attempt 1
[RETRY-FAILED] Connection timeout after 1000ms
[RETRY-DELAY] Attempt 2, delay: 2000ms
[RETRY-ATTEMPT] PutCommand - Attempt 2
[AWS-RESPONSE] Success after 3200ms: {
  "operation": "PutCommand",
  "duration": 3200,
  "statusCode": 200,
  "attempts": 2,
  "totalRetryDelay": 2000
}
```

### Throttling Detection

```
[AWS-ERROR] Failed after 5000ms: {
  "operation": "PutCommand",
  "error": "ThrottlingException",
  "statusCode": 400,
  "retryable": true,
  "throttling": true,
  "attempts": 5,
  "totalRetryDelay": 15000
}
```

## 🎛️ Customizing Retry Behavior

### In Lambda Functions

The `aws-client-logger.ts` utility provides pre-configured clients:

```typescript
import { createDynamoDBDocumentClient } from "../lib/aws-client-logger";

const client = createDynamoDBDocumentClient({
  maxAttempts: 5,
  retryMode: "adaptive",
});
```

### In Sample Scripts

Environment variables are already configured in `package.json` scripts:

```json
{
  "put-get-record": "AWS_NODEJS_CONNECTION_RETRY_LOG=1 AWS_SDK_JS_LOG=debug tsx samples/put-get-record.ts"
}
```

## 📈 Performance Monitoring

The logging system tracks:

- **Request Duration**: Time from request start to completion
- **Retry Attempts**: Number of retry attempts per request
- **Total Retry Delay**: Cumulative delay from all retries
- **Throttling Events**: Detection of AWS throttling responses
- **Connection Reuse**: HTTP connection pooling efficiency

## 🐛 Debugging Failed Requests

When requests fail, logs include:

- Error type and message
- HTTP status codes
- Retry attempts made
- Whether the error is retryable
- AWS request IDs for support cases
- Full error metadata

## 🔒 Production Considerations

- **Log Volume**: Debug logging can be verbose in production
- **Performance Impact**: Minimal overhead, but consider disabling in high-throughput scenarios
- **Sensitive Data**: Logs may contain request/response data - review before enabling in production
- **Cost**: CloudWatch log ingestion and storage costs

To disable in production, remove or set:

```bash
AWS_SDK_JS_LOG=  # Empty value disables debug logging
```

## 📚 Additional Resources

- [AWS SDK for JavaScript v3 - Retry Behavior](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/retry-throttle.html)
- [AWS SDK Logging](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/logging.html)
- [CloudWatch Logs Documentation](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/)
