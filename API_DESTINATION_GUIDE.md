# EventBridge API Destination Guide

This guide explains how to use EventBridge API Destinations to send events to external HTTP endpoints with automatic retries and Dead Letter Queue (DLQ) support.

## 📋 Overview

**EventBridge API Destination** allows you to invoke external HTTP endpoints directly from EventBridge rules without writing Lambda functions. This is perfect for:

- Sending webhooks to external services
- Integrating with third-party APIs
- Posting to Slack, Microsoft Teams, or other messaging platforms
- Triggering CI/CD pipelines
- Sending data to external analytics platforms

## 🏗️ Architecture

```
┌─────────────────────┐
│  Event Publishers   │
│  (Applications)     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────────┐
│  serverlessdays-custom-bus  │
│  (Custom Event Bus)         │
└──────────┬──────────────────┘
           │
           ▼
┌──────────────────────────────┐
│  API Destination Rule        │
│  • Source: serverlessdays.*  │
│  • DetailTypes: WebhookEvent,│
│    ExternalNotification      │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│  Connection (Auth)           │
│  • API Key                   │
│  • Basic Auth                │
│  • OAuth                     │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│  API Destination             │
│  • Endpoint: External URL    │
│  • Method: POST              │
│  • Rate Limit: 10 req/sec   │
└──────────┬───────────────────┘
           │
           ├─Success────────────┐
           │                    │
           ▼                    ▼
    ┌──────────────┐   ┌──────────────┐
    │   External   │   │  CloudWatch  │
    │   Webhook    │   │   Metrics    │
    │   Endpoint   │   └──────────────┘
    └──────────────┘
           │
           └─Failure (429, 5xx, timeout)
                        │
                        ▼
                 ┌──────────────┐
                 │     DLQ      │
                 │    (SQS)     │
                 └──────────────┘
```

## 🔑 Key Components

### 1. Connection

Manages authentication to the external API:

```typescript
const connection = new events.Connection(this, "ApiDestinationConnection", {
  connectionName: "serverlessdays-api-connection",
  authorization: events.Authorization.apiKey(
    "X-Api-Key",
    cdk.SecretValue.unsafePlainText("your-api-key")
  ),
});
```

**Supported Authentication Types:**

- **API Key**: Custom header with secret key
- **Basic Auth**: Username and password
- **OAuth**: OAuth 2.0 client credentials

### 2. API Destination

Defines the target HTTP endpoint:

```typescript
const apiDestination = new events.ApiDestination(
  this,
  "ExternalWebhookDestination",
  {
    apiDestinationName: "serverlessdays-webhook-destination",
    connection: connection,
    endpoint: "https://your-webhook.example.com/webhook",
    httpMethod: events.HttpMethod.POST,
    rateLimitPerSecond: 10,
  }
);
```

### 3. EventBridge Rule

Routes events to the API Destination:

```typescript
const apiDestinationRule = new events.Rule(this, "ApiDestinationEventRule", {
  eventBus: customBus,
  eventPattern: {
    source: ["serverlessdays.custom"],
    detailType: ["WebhookEvent", "ExternalNotification"],
  },
});
```

### 4. Dead Letter Queue (DLQ)

Captures failed deliveries:

```typescript
const apiDestinationDLQ = new sqs.Queue(this, "ApiDestinationDLQ", {
  queueName: "serverlessdays-api-destination-dlq",
  retentionPeriod: cdk.Duration.days(14),
});

apiDestinationRule.addTarget(
  new eventsTargets.ApiDestination(apiDestination, {
    deadLetterQueue: apiDestinationDLQ,
    maxEventAge: cdk.Duration.hours(2),
    retryAttempts: 3,
  })
);
```

## 🚀 Usage

### Step 1: Get a Webhook Endpoint

For testing, use **webhook.site**:

1. Go to https://webhook.site
2. Copy your unique URL (e.g., `https://webhook.site/abc123`)
3. Update the endpoint in `lib/serverlessdays-stack.ts`:

```typescript
const apiDestination = new events.ApiDestination(
  this,
  "ExternalWebhookDestination",
  {
    endpoint: "https://webhook.site/YOUR-UNIQUE-ID", // ⚠️ Update this
    // ... rest of config
  }
);
```

### Step 2: Deploy the Stack

```bash
npm run deploy
```

### Step 3: Test the API Destination

```bash
npm run test-api-destination
```

### Step 4: Verify Webhook Delivery

1. Go back to your webhook.site page
2. You should see the HTTP POST requests arrive
3. Check the request body, headers, and timestamp

## 📝 Publishing Events

```typescript
import {
  EventBridgeClient,
  PutEventsCommand,
} from "@aws-sdk/client-eventbridge";

const eventBridge = new EventBridgeClient({});

await eventBridge.send(
  new PutEventsCommand({
    Entries: [
      {
        EventBusName: "serverlessdays-custom-bus",
        Source: "serverlessdays.custom",
        DetailType: "WebhookEvent", // Matches the rule pattern
        Detail: JSON.stringify({
          eventType: "order.created",
          orderId: "order-123",
          customer: {
            name: "John Doe",
            email: "john.doe@example.com",
          },
          total: 99.99,
          timestamp: new Date().toISOString(),
        }),
      },
    ],
  })
);
```

## 🔄 Event Transformation

EventBridge can transform events before sending to the API Destination:

```typescript
apiDestinationRule.addTarget(
  new eventsTargets.ApiDestination(apiDestination, {
    event: events.RuleTargetInput.fromObject({
      timestamp: events.EventField.time,
      eventId: events.EventField.eventId,
      source: events.EventField.source,
      detailType: events.EventField.detailType,
      detail: events.EventField.fromPath("$.detail"),
      metadata: {
        region: events.EventField.region,
        account: events.EventField.account,
      },
    }),
  })
);
```

**What the external API receives:**

```json
{
  "timestamp": "2025-10-18T12:34:56Z",
  "eventId": "abc-123-def-456",
  "source": "serverlessdays.custom",
  "detailType": "WebhookEvent",
  "detail": {
    "eventType": "order.created",
    "orderId": "order-123"
  },
  "metadata": {
    "region": "us-east-1",
    "account": "123456789012"
  }
}
```

## 🔐 Authentication Examples

### API Key Authentication

```typescript
events.Authorization.apiKey(
  "X-Api-Key", // Header name
  cdk.SecretValue.secretsManager("my-api-key-secret") // From Secrets Manager
);
```

### Basic Authentication

```typescript
events.Authorization.basic(
  "username",
  cdk.SecretValue.secretsManager("my-password-secret")
);
```

### OAuth Authentication

```typescript
events.Authorization.oauth({
  authorizationEndpoint: "https://api.example.com/oauth/authorize",
  httpMethod: events.HttpMethod.POST,
  clientParameters: events.OAuthClientParameters.clientCredentials({
    clientId: "your-client-id",
    clientSecret: cdk.SecretValue.secretsManager("oauth-client-secret"),
  }),
});
```

## 🔍 Monitoring

### CloudWatch Metrics

Monitor API Destination performance:

```bash
# View metrics in CloudWatch console
# Navigate to: CloudWatch → Metrics → EventBridge → API Destinations
```

**Key Metrics:**

- `Invocations` - Total number of API calls
- `FailedInvocations` - Failed API calls
- `InvocationResponseTime` - Response time in milliseconds
- `InvocationThrottles` - Rate limit throttles

### Check DLQ for Failed Events

```bash
# View messages in the DLQ
aws sqs receive-message \
  --queue-url $(aws sqs get-queue-url --queue-name serverlessdays-api-destination-dlq --query QueueUrl --output text) \
  --max-number-of-messages 10
```

### View API Destination Details

```bash
# Describe the API destination
aws events describe-api-destination \
  --name serverlessdays-webhook-destination

# List all API destinations
aws events list-api-destinations

# Describe the connection
aws events describe-connection \
  --name serverlessdays-api-connection
```

## ⚠️ Error Handling

Events are sent to DLQ when:

1. **HTTP 4xx errors** (except 429 Too Many Requests)
2. **HTTP 5xx errors** (server errors)
3. **Connection timeouts**
4. **Max retry attempts exceeded** (after 3 retries)
5. **Event age exceeds max** (after 2 hours)

**Retryable errors** (automatically retried):

- HTTP 429 (Too Many Requests)
- HTTP 5xx (Server Errors)
- Connection timeouts
- Network errors

## 🎯 Common Use Cases

### 1. Slack Notifications

```typescript
const slackConnection = new events.Connection(this, "SlackConnection", {
  authorization: events.Authorization.apiKey(
    "Authorization",
    cdk.SecretValue.secretsManager("slack-webhook-url")
  ),
});

const slackDestination = new events.ApiDestination(this, "SlackDestination", {
  endpoint: "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
  connection: slackConnection,
  httpMethod: events.HttpMethod.POST,
});
```

### 2. Microsoft Teams Webhook

```typescript
const teamsDestination = new events.ApiDestination(this, "TeamsDestination", {
  endpoint: "https://outlook.office.com/webhook/YOUR-WEBHOOK-URL",
  connection: connection,
  httpMethod: events.HttpMethod.POST,
});
```

### 3. Custom Webhook Server

```typescript
const customWebhook = new events.ApiDestination(this, "CustomWebhook", {
  endpoint: "https://api.yourcompany.com/webhooks/events",
  connection: connection,
  httpMethod: events.HttpMethod.POST,
  rateLimitPerSecond: 100, // Higher rate limit for internal APIs
});
```

## 💡 Best Practices

1. **Use Secrets Manager**: Store API keys and credentials in AWS Secrets Manager
2. **Set Rate Limits**: Configure appropriate rate limits to avoid overwhelming the target API
3. **Monitor DLQ**: Set up CloudWatch alarms for DLQ messages
4. **Transform Events**: Use input transformers to send only necessary data
5. **Test Thoroughly**: Use webhook.site for testing before production
6. **Handle Retries**: Ensure your API endpoint is idempotent
7. **Secure Endpoints**: Use HTTPS endpoints only
8. **Document APIs**: Keep documentation of expected event formats

## 🔄 Reprocessing Failed Events

To retry failed events from the DLQ:

1. **Retrieve failed events from DLQ**
2. **Fix the underlying issue** (e.g., API endpoint, authentication)
3. **Republish events** to EventBridge
4. **Purge DLQ** after successful reprocessing

## 📊 Cost Considerations

- **EventBridge API Destination**: $0.20 per million invocations
- **SQS DLQ**: Standard SQS pricing
- **Data Transfer**: Charges for data transferred out to external endpoints
- **Secrets Manager**: $0.40/secret/month

## 🔗 Related Documentation

- [AWS EventBridge API Destinations](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-api-destinations.html)
- [SNS_EVENTBRIDGE_GUIDE.md](./SNS_EVENTBRIDGE_GUIDE.md)
- [CUSTOM_EVENT_BUS.md](./CUSTOM_EVENT_BUS.md)

## 🧪 Testing Endpoints

**webhook.site**: https://webhook.site (Free, instant webhook testing)
**RequestBin**: https://requestbin.com (Create custom endpoints)
**Beeceptor**: https://beeceptor.com (Mock API endpoints)
**Postman Echo**: https://postman-echo.com (Echo service for testing)
