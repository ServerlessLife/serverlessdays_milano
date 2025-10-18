# SNS and EventBridge Integration Guide

This guide covers the SNS and EventBridge integrations with Lambda functions and Dead Letter Queues (DLQs).

## 📋 Architecture Overview

### SNS with Lambda Subscription

- **SNS Topic**: `serverlessdays-topic`
- **Lambda Function**: `serverlessdays-sns-processor`
- **Dead Letter Queue**: `serverlessdays-sns-lambda-dlq`

### EventBridge with Lambda Target

- **Custom Event Bus**: `serverlessdays-custom-bus`
- **EventBridge Rule**: `serverlessdays-event-rule`
- **Lambda Function**: `serverlessdays-eventbridge-processor`
- **Dead Letter Queue**: `serverlessdays-eventbridge-lambda-dlq`

### EventBridge with API Destination

- **Custom Event Bus**: `serverlessdays-custom-bus`
- **API Destination**: `serverlessdays-webhook-destination`
- **EventBridge Rule**: `serverlessdays-api-destination-rule`
- **Connection**: `serverlessdays-api-connection` (for authentication)
- **Dead Letter Queue**: `serverlessdays-api-destination-dlq`

📚 **See also**: [API Destination Guide](./API_DESTINATION_GUIDE.md) for detailed API Destination documentation

## 🏗️ Infrastructure Components

### SNS Setup

The SNS topic is configured with:

- Lambda subscription with DLQ for failed messages
- 14-day message retention in DLQ
- Automatic retry with exponential backoff
- Lambda function has its own DLQ for async invocation failures

### EventBridge Setup

The EventBridge rule is configured with:

- **Custom Event Bus**: `serverlessdays-custom-bus` (not using the default bus)
- Pattern matching on custom events
- Source: `serverlessdays.custom`
- Detail types: `UserAction`, `SystemEvent`
- Lambda target with DLQ
- 3 retry attempts with 2-hour max event age

## 🚀 Usage

### Testing SNS

```bash
# Publish test messages to SNS topic
npm run test-sns
```

This will publish three different types of messages:

1. User creation notification
2. Order placed notification
3. System alert

### Testing EventBridge

```bash
# Publish test events to EventBridge
npm run test-eventbridge
```

This will publish various event types:

1. User login action
2. User purchase action
3. System deployment event
4. Multiple events in batch

### Testing API Destination

```bash
# Publish webhook events to external HTTP endpoint
npm run test-api-destination
```

This will publish events that trigger HTTP webhooks to an external endpoint:

1. Order creation webhook
2. External notification
3. User registration webhook
4. Multiple webhook events in batch

**Before testing**: Update the webhook endpoint in `lib/serverlessdays-stack.ts` to your actual URL or use https://webhook.site for testing.

📚 **Quick Start**: See [API Destination Quick Start](./API_DESTINATION_QUICKSTART.md) for a 5-minute setup guide

## 📝 Publishing to SNS (Programmatically)

```typescript
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sns = new SNSClient({});
const topicArn = "your-topic-arn";

await sns.send(
  new PublishCommand({
    TopicArn: topicArn,
    Subject: "Your Subject",
    Message: JSON.stringify({
      type: "notification_type",
      data: {
        /* your data */
      },
    }),
    MessageAttributes: {
      type: {
        DataType: "String",
        StringValue: "notification_type",
      },
    },
  })
);
```

## 📝 Publishing to EventBridge (Programmatically)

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
        EventBusName: "serverlessdays-custom-bus", // Specify custom bus
        Source: "serverlessdays.custom",
        DetailType: "UserAction",
        Detail: JSON.stringify({
          userId: "user-123",
          action: "login",
          timestamp: new Date().toISOString(),
        }),
        Time: new Date(),
      },
    ],
  })
);
```

**Important:** Always specify `EventBusName: "serverlessdays-custom-bus"` when publishing events, otherwise they will be sent to the default event bus and won't trigger your Lambda function.

## 🔍 Monitoring

### CloudWatch Logs

Check Lambda function logs:

- SNS Processor: `serverlessdays-sns-processor`
- EventBridge Processor: `serverlessdays-eventbridge-processor`

### Custom Event Bus

Monitor your custom event bus:

```bash
# List all custom event buses
aws events list-event-buses

# Describe the custom event bus
aws events describe-event-bus --name serverlessdays-custom-bus
```

### Dead Letter Queues

Failed messages are sent to DLQs:

- SNS DLQ: `serverlessdays-sns-lambda-dlq`
- EventBridge DLQ: `serverlessdays-eventbridge-lambda-dlq`

To check DLQ messages:

```bash
# List messages in SNS DLQ
aws sqs receive-message \
  --queue-url $(aws sqs get-queue-url --queue-name serverlessdays-sns-lambda-dlq --query QueueUrl --output text) \
  --max-number-of-messages 10

# List messages in EventBridge DLQ
aws sqs receive-message \
  --queue-url $(aws sqs get-queue-url --queue-name serverlessdays-eventbridge-lambda-dlq --query QueueUrl --output text) \
  --max-number-of-messages 10
```

## 🛠️ Customization

### Modifying SNS Processor

Edit `lambda/sns-processor.ts` to add your business logic:

```typescript
async function processMessage(message: any): Promise<void> {
  // Add your custom logic here
  if (message.type === "custom_event") {
    // Handle custom event
  }
}
```

### Modifying EventBridge Processor

Edit `lambda/eventbridge-processor.ts` to handle different event types:

```typescript
switch (detailType) {
  case "YourCustomEvent":
    await handleCustomEvent(detail);
    break;
}
```

### Adjusting EventBridge Rule Pattern

Edit `lib/serverlessdays-stack.ts` to change the event pattern:

```typescript
const customBus = new events.EventBus(this, "CustomEventBus", {
  eventBusName: "serverlessdays-custom-bus",
});

const eventRule = new events.Rule(this, "ServerlessdaysEventRule", {
  eventBus: customBus, // Attach rule to custom bus
  eventPattern: {
    source: ["your.custom.source"],
    detailType: ["YourEventType"],
    // Add more pattern matching as needed
  },
});
```

### Adding More Event Bus Rules

You can add multiple rules to the same custom bus:

```typescript
const anotherRule = new events.Rule(this, "AnotherEventRule", {
  eventBus: customBus, // Use the same custom bus
  eventPattern: {
    source: ["serverlessdays.custom"],
    detailType: ["AnotherEventType"],
  },
});

anotherRule.addTarget(new eventsTargets.LambdaFunction(anotherLambda));
```

## 🔄 Retry Configuration

### SNS Lambda

- Uses async invocation
- Retries twice automatically
- Failed messages go to function DLQ
- Subscription has its own DLQ

### EventBridge Lambda

- 3 retry attempts
- 2-hour max event age
- Exponential backoff between retries
- Failed events go to DLQ

## ⚠️ Error Handling

Both Lambda functions implement proper error handling:

1. **Try-Catch blocks**: Catch and log errors
2. **Re-throw errors**: Ensure DLQ delivery
3. **Detailed logging**: All errors logged to CloudWatch
4. **Metadata preservation**: Event context preserved in DLQ

## 📊 Best Practices

1. **Monitor DLQs regularly**: Set up CloudWatch alarms
2. **Process DLQ messages**: Create reprocessing workflows
3. **Set appropriate timeouts**: Based on your processing needs
4. **Use message attributes**: For filtering and routing
5. **Implement idempotency**: Handle duplicate messages
6. **Log comprehensively**: Aid in debugging and monitoring

## 🔗 Related Resources

- [AWS SNS Documentation](https://docs.aws.amazon.com/sns/)
- [AWS EventBridge Documentation](https://docs.aws.amazon.com/eventbridge/)
- [Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
- [SQS DLQ Documentation](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html)
