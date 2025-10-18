import {
  EventBridgeClient,
  PutEventsCommand,
} from "@aws-sdk/client-eventbridge";

const eventBridge = new EventBridgeClient({});

// Custom event bus name
const EVENT_BUS_NAME = "serverlessdays-custom-bus";

async function publishWebhookEvents() {
  console.log("Testing EventBridge API Destination...\n");
  console.log(`Using custom event bus: ${EVENT_BUS_NAME}`);
  console.log("Events will be sent to external webhook endpoint\n");

  try {
    // Test 1: Simple webhook event
    console.log("1. Publishing webhook notification...");
    const result1 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME,
            Source: "serverlessdays.custom",
            DetailType: "WebhookEvent",
            Detail: JSON.stringify({
              eventType: "order.created",
              orderId: "order-123",
              customer: {
                id: "customer-456",
                name: "John Doe",
                email: "john.doe@example.com",
              },
              items: [
                { id: "item-1", name: "Product A", quantity: 2, price: 29.99 },
                { id: "item-2", name: "Product B", quantity: 1, price: 49.99 },
              ],
              total: 109.97,
              timestamp: new Date().toISOString(),
            }),
            Time: new Date(),
          },
        ],
      })
    );
    console.log("✅ Event published:", result1.Entries?.[0].EventId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 2: External notification event
    console.log("\n2. Publishing external notification...");
    const result2 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME,
            Source: "serverlessdays.custom",
            DetailType: "ExternalNotification",
            Detail: JSON.stringify({
              notificationType: "alert",
              severity: "high",
              message: "Payment gateway connection established",
              service: "payment-service",
              metadata: {
                region: "us-east-1",
                environment: "production",
                version: "2.1.0",
              },
              timestamp: new Date().toISOString(),
            }),
            Time: new Date(),
          },
        ],
      })
    );
    console.log("✅ Event published:", result2.Entries?.[0].EventId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 3: User activity webhook
    console.log("\n3. Publishing user activity webhook...");
    const result3 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME,
            Source: "serverlessdays.custom",
            DetailType: "WebhookEvent",
            Detail: JSON.stringify({
              eventType: "user.registered",
              userId: "user-789",
              userData: {
                email: "jane.smith@example.com",
                name: "Jane Smith",
                country: "Italy",
                city: "Milan",
              },
              registrationSource: "web",
              timestamp: new Date().toISOString(),
            }),
            Time: new Date(),
          },
        ],
      })
    );
    console.log("✅ Event published:", result3.Entries?.[0].EventId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 4: Multiple webhook events at once
    console.log("\n4. Publishing multiple webhook events...");
    const result4 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME,
            Source: "serverlessdays.custom",
            DetailType: "WebhookEvent",
            Detail: JSON.stringify({
              eventType: "payment.success",
              paymentId: "pay-001",
              amount: 99.99,
              currency: "EUR",
              timestamp: new Date().toISOString(),
            }),
            Time: new Date(),
          },
          {
            EventBusName: EVENT_BUS_NAME,
            Source: "serverlessdays.custom",
            DetailType: "ExternalNotification",
            Detail: JSON.stringify({
              notificationType: "info",
              message: "Batch processing completed",
              recordsProcessed: 1543,
              timestamp: new Date().toISOString(),
            }),
            Time: new Date(),
          },
        ],
      })
    );
    console.log(
      "✅ Events published:",
      result4.Entries?.map((e: any) => e.EventId).join(", ")
    );

    console.log("\n🎉 All webhook events published successfully!");
    console.log("\n📊 What happens next:");
    console.log("1. Events are sent to the custom event bus");
    console.log("2. EventBridge rule matches the events");
    console.log("3. Events are forwarded to the API Destination");
    console.log("4. External webhook endpoint receives the HTTP POST");
    console.log(
      "5. Failed deliveries go to DLQ: serverlessdays-api-destination-dlq"
    );
    console.log("\n🔍 To verify:");
    console.log("- Check your webhook endpoint (e.g., webhook.site)");
    console.log("- Check SQS DLQ for any failed deliveries");
    console.log("- Check CloudWatch Metrics for EventBridge API Destination");
  } catch (error) {
    console.error("❌ Error publishing webhook events:", error);
  }
}

// Run the test
publishWebhookEvents().catch(console.error);
