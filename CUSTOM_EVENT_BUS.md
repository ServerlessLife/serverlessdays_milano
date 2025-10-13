# Custom EventBridge Bus Implementation

This document describes the custom EventBridge bus implementation in the Serverlessdays project.

## 🎯 Overview

Instead of using the default EventBridge bus, this project uses a **custom event bus** named `serverlessdays-custom-bus`. This provides better isolation, organization, and control over your event-driven architecture.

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
┌─────────────────────────────┐
│  serverlessdays-event-rule  │
│  (EventBridge Rule)         │
│  • Source: serverlessdays.* │
│  • DetailTypes: UserAction, │
│    SystemEvent              │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│  Lambda Function            │
│  serverlessdays-            │
│  eventbridge-processor      │
└──────────┬──────────────────┘
           │
           ├─Success─────────┐
           │                 │
           ▼                 ▼
    ┌──────────┐      ┌──────────┐
    │CloudWatch│      │DynamoDB  │
    │  Logs    │      │  Table   │
    └──────────┘      └──────────┘
           │
           └─Failure────────┐
                           ▼
                    ┌──────────┐
                    │   DLQ    │
                    │ (SQS)    │
                    └──────────┘
```

## ✅ Benefits of Custom Event Bus

1. **Isolation**: Events are isolated from other AWS services and applications
2. **Security**: Fine-grained IAM permissions per bus
3. **Organization**: Clear separation of event streams
4. **Cross-Account**: Easier to share events across AWS accounts
5. **Monitoring**: Dedicated CloudWatch metrics per bus
6. **Cost Tracking**: Better cost allocation and tracking

## 📝 Infrastructure Code

The custom event bus is created in `lib/serverlessdays-stack.ts`:

```typescript
// Create custom EventBridge bus
const customBus = new events.EventBus(this, "CustomEventBus", {
  eventBusName: "serverlessdays-custom-bus",
});

// Create rule on custom bus
const eventRule = new events.Rule(this, "ServerlessdaysEventRule", {
  ruleName: "serverlessdays-event-rule",
  description: "Rule that triggers Lambda on custom events",
  eventBus: customBus, // ⭐ Attach to custom bus
  eventPattern: {
    source: ["serverlessdays.custom"],
    detailType: ["UserAction", "SystemEvent"],
  },
});

// Grant permissions to publish events
customBus.grantPutEventsTo(eventBridgeProcessor);
```

## 🚀 Publishing Events to Custom Bus

When publishing events, **you must specify the custom bus name**:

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
        EventBusName: "serverlessdays-custom-bus", // ⚠️ Required!
        Source: "serverlessdays.custom",
        DetailType: "UserAction",
        Detail: JSON.stringify({
          userId: "user-123",
          action: "login",
        }),
      },
    ],
  })
);
```

### ⚠️ Common Mistake

If you forget to specify `EventBusName`, events will go to the **default bus** and won't trigger your Lambda:

```typescript
// ❌ WRONG - Goes to default bus
{
  Source: "serverlessdays.custom",
  DetailType: "UserAction",
  Detail: "..."
}

// ✅ CORRECT - Goes to custom bus
{
  EventBusName: "serverlessdays-custom-bus",
  Source: "serverlessdays.custom",
  DetailType: "UserAction",
  Detail: "..."
}
```

## 🧪 Testing

Run the test script to publish events to the custom bus:

```bash
npm run test-eventbridge
```

The test script (`samples/test-eventbridge.ts`) automatically uses the custom bus.

## 📊 Monitoring

### View Custom Event Bus

```bash
# Describe the custom bus
aws events describe-event-bus --name serverlessdays-custom-bus

# List all event buses
aws events list-event-buses
```

### View CloudWatch Metrics

Navigate to CloudWatch → Metrics → EventBridge and filter by bus name `serverlessdays-custom-bus` to see:

- Invocations
- FailedInvocations
- TriggeredRules
- ThrottledRules

### Check Events

```bash
# List rules on the custom bus
aws events list-rules --event-bus-name serverlessdays-custom-bus

# Describe a specific rule
aws events describe-rule \
  --name serverlessdays-event-rule \
  --event-bus-name serverlessdays-custom-bus
```

## 🔐 IAM Permissions

The Lambda function has permission to publish events to the custom bus:

```typescript
customBus.grantPutEventsTo(eventBridgeProcessor);
```

This grants the `events:PutEvents` permission specifically for this custom bus.

## 🌐 Cross-Account Event Sharing

To share the custom bus with another AWS account:

```typescript
const customBus = new events.EventBus(this, "CustomEventBus", {
  eventBusName: "serverlessdays-custom-bus",
});

// Add resource policy to allow cross-account access
customBus.addToResourcePolicy(
  new iam.PolicyStatement({
    effect: iam.Effect.ALLOW,
    principals: [new iam.AccountPrincipal("123456789012")], // Target account
    actions: ["events:PutEvents"],
    resources: [customBus.eventBusArn],
  })
);
```

## 🎨 Best Practices

1. **Use Descriptive Names**: Choose meaningful bus names (e.g., `orders-bus`, `analytics-bus`)
2. **Separate Concerns**: Use different buses for different domains
3. **Always Specify Bus Name**: When publishing events, always include `EventBusName`
4. **Monitor Your Bus**: Set up CloudWatch alarms for failed invocations
5. **Document Event Schemas**: Maintain documentation of event structures
6. **Use Event Archiving**: Enable archiving for compliance and replay capabilities

## 📦 CDK Outputs

After deployment, the stack outputs:

- **CustomEventBusName**: `serverlessdays-custom-bus`
- **CustomEventBusArn**: Full ARN of the custom bus
- **EventRuleName**: Name of the rule on the custom bus

View outputs:

```bash
aws cloudformation describe-stacks \
  --stack-name ServerlessdaysStack \
  --query 'Stacks[0].Outputs'
```

## 🔗 Related Documentation

- [EventBridge Custom Event Buses](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-event-bus.html)
- [SNS_EVENTBRIDGE_GUIDE.md](./SNS_EVENTBRIDGE_GUIDE.md) - Full integration guide
- [AWS EventBridge Best Practices](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html)

## 💡 Next Steps

1. Deploy the stack: `npm run deploy`
2. Test the custom bus: `npm run test-eventbridge`
3. Monitor CloudWatch Logs and metrics
4. Add more rules to the custom bus as needed
5. Consider archiving events for replay capabilities
