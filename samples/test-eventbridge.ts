import {
  EventBridgeClient,
  PutEventsCommand,
} from "@aws-sdk/client-eventbridge";

const eventBridge = new EventBridgeClient({});

// Custom event bus name
const EVENT_BUS_NAME = "serverlessdays-custom-bus";

async function publishToEventBridge() {
  console.log("Testing EventBridge with Lambda target...\n");
  console.log(`Using custom event bus: ${EVENT_BUS_NAME}\n`);

  try {
    // Test 1: User Action Event
    console.log("1. Publishing user action event...");
    const result1 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME, // Specify custom bus
            Source: "serverlessdays.custom",
            DetailType: "UserAction",
            Detail: JSON.stringify({
              userId: "user-123",
              action: "login",
              timestamp: new Date().toISOString(),
              metadata: {
                ipAddress: "192.168.1.1",
                userAgent: "Mozilla/5.0",
              },
            }),
            Time: new Date(),
          },
        ],
      })
    );
    console.log("✅ Event published:", result1.Entries?.[0].EventId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 2: Another User Action Event
    console.log("\n2. Publishing purchase event...");
    const result2 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME, // Specify custom bus
            Source: "serverlessdays.custom",
            DetailType: "UserAction",
            Detail: JSON.stringify({
              userId: "user-456",
              action: "purchase",
              timestamp: new Date().toISOString(),
              metadata: {
                orderId: "order-789",
                amount: 149.99,
              },
            }),
            Time: new Date(),
          },
        ],
      })
    );
    console.log("✅ Event published:", result2.Entries?.[0].EventId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 3: System Event
    console.log("\n3. Publishing system event...");
    const result3 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME, // Specify custom bus
            Source: "serverlessdays.custom",
            DetailType: "SystemEvent",
            Detail: JSON.stringify({
              eventType: "deployment_completed",
              resource: "api-service",
              status: "success",
              metadata: {
                version: "v2.0.1",
                environment: "production",
              },
            }),
            Time: new Date(),
          },
        ],
      })
    );
    console.log("✅ Event published:", result3.Entries?.[0].EventId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 4: Multiple events at once
    console.log("\n4. Publishing multiple events...");
    const result4 = await eventBridge.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME, // Specify custom bus
            Source: "serverlessdays.custom",
            DetailType: "UserAction",
            Detail: JSON.stringify({
              userId: "user-789",
              action: "logout",
              timestamp: new Date().toISOString(),
            }),
            Time: new Date(),
          },
          {
            EventBusName: EVENT_BUS_NAME, // Specify custom bus
            Source: "serverlessdays.custom",
            DetailType: "SystemEvent",
            Detail: JSON.stringify({
              eventType: "backup_completed",
              resource: "database",
              status: "success",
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

    console.log("\n🎉 All EventBridge events published successfully!");
    console.log(
      "Check CloudWatch Logs for Lambda function: serverlessdays-eventbridge-processor"
    );
    console.log(
      "Check SQS DLQ if any events fail: serverlessdays-eventbridge-lambda-dlq"
    );
  } catch (error) {
    console.error("❌ Error publishing to EventBridge:", error);
  }
}

// Run the test
publishToEventBridge().catch(console.error);
