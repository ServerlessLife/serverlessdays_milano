# Quick Start: Testing API Destination

## 🚀 5-Minute Setup

### Step 1: Get a Test Webhook URL

Go to **https://webhook.site** and you'll see a unique URL like:

```
https://webhook.site/abc123-def456-ghi789
```

Keep this page open - you'll see incoming webhooks here in real-time!

### Step 2: Update the Endpoint

Edit `lib/serverlessdays-stack.ts` and find this line (around line 235):

```typescript
endpoint: "https://webhook.site/unique-id", // Replace with your actual endpoint
```

Replace it with your webhook.site URL:

```typescript
endpoint: "https://webhook.site/abc123-def456-ghi789",
```

### Step 3: Deploy

```bash
npm run deploy
```

Wait for deployment to complete (~2-3 minutes).

### Step 4: Send Test Events

```bash
npm run test-api-destination
```

### Step 5: Check Results

Go back to your webhook.site page and you should see 4-6 HTTP POST requests arrive!

## 📦 What You'll See

Each webhook request will look like:

**Headers:**

```
X-Api-Key: demo-api-key-change-in-production
Content-Type: application/json
User-Agent: Amazon/EventBridge/ApiDestinations
```

**Body:**

```json
{
  "timestamp": "2025-10-18T12:34:56Z",
  "eventId": "abc-123-def-456",
  "source": "serverlessdays.custom",
  "detailType": "WebhookEvent",
  "detail": {
    "eventType": "order.created",
    "orderId": "order-123",
    "customer": {
      "id": "customer-456",
      "name": "John Doe",
      "email": "john.doe@example.com"
    },
    "total": 109.97,
    "timestamp": "2025-10-18T12:34:56.789Z"
  },
  "metadata": {
    "region": "us-east-1",
    "account": "123456789012"
  }
}
```

## 🔧 Using Your Own API

### Option 1: Simple HTTP Endpoint

```typescript
endpoint: "https://api.yourcompany.com/webhooks/events",
```

### Option 2: Slack Webhook

```typescript
endpoint: "https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX",
```

### Option 3: Microsoft Teams

```typescript
endpoint: "https://outlook.office.com/webhook/xxxxx/IncomingWebhook/yyyy",
```

### Option 4: Discord Webhook

```typescript
endpoint: "https://discord.com/api/webhooks/1234567890/AbCdEfGhIjKlMnOpQrStUvWxYz",
```

## 🔐 Changing Authentication

### For API Key (Current Setup)

```typescript
authorization: events.Authorization.apiKey(
  "X-Api-Key",
  cdk.SecretValue.secretsManager("your-secret-name") // Use Secrets Manager
);
```

### For Basic Auth

```typescript
authorization: events.Authorization.basic(
  "username",
  cdk.SecretValue.secretsManager("password-secret")
);
```

### For No Auth (Webhook URLs with built-in tokens)

```typescript
authorization: events.Authorization.apiKey(
  "X-Dummy-Header",
  cdk.SecretValue.unsafePlainText("not-used")
);
```

## ⚠️ Production Checklist

Before going to production:

- [ ] Update endpoint to your actual webhook URL
- [ ] Store API keys in AWS Secrets Manager
- [ ] Set appropriate rate limits
- [ ] Set up CloudWatch alarms for DLQ messages
- [ ] Test error scenarios
- [ ] Document expected event formats
- [ ] Ensure endpoint is idempotent
- [ ] Use HTTPS endpoints only

## 🔍 Troubleshooting

### Events Not Arriving?

1. **Check the event pattern** matches your event's `source` and `detailType`
2. **Verify the endpoint URL** is correct and accessible
3. **Check CloudWatch Logs** for EventBridge
4. **Look in the DLQ** for failed deliveries

```bash
aws sqs receive-message \
  --queue-url $(aws sqs get-queue-url --queue-name serverlessdays-api-destination-dlq --query QueueUrl --output text) \
  --max-number-of-messages 10
```

### Authentication Errors?

1. Check your API key/credentials
2. Verify the header name matches what the API expects
3. Test the endpoint manually with curl:

```bash
curl -X POST \
  -H "X-Api-Key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}' \
  https://your-endpoint.com/webhook
```

### Rate Limiting Issues?

Increase the rate limit:

```typescript
rateLimitPerSecond: 100, // Instead of 10
```

## 📚 More Information

- Full guide: [API_DESTINATION_GUIDE.md](./API_DESTINATION_GUIDE.md)
- EventBridge patterns: [SNS_EVENTBRIDGE_GUIDE.md](./SNS_EVENTBRIDGE_GUIDE.md)
- Custom bus setup: [CUSTOM_EVENT_BUS.md](./CUSTOM_EVENT_BUS.md)
