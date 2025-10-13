import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sns = new SNSClient({});

// Get topic ARN from CDK output or environment
const topicArn =
  process.env.TOPIC_ARN ||
  "arn:aws:sns:us-east-1:123456789012:serverlessdays-topic";

async function publishToSNS() {
  console.log("Testing SNS Topic with Lambda subscription...\n");

  try {
    // Test 1: Simple notification
    console.log("1. Publishing simple notification...");
    const message1 = {
      type: "user_created",
      email: "john.doe@example.com",
      userId: "user-123",
      timestamp: new Date().toISOString(),
    };

    const result1 = await sns.send(
      new PublishCommand({
        TopicArn: topicArn,
        Subject: "New User Created",
        Message: JSON.stringify(message1),
        MessageAttributes: {
          type: {
            DataType: "String",
            StringValue: "user_created",
          },
        },
      })
    );
    console.log("✅ Message published:", result1.MessageId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 2: Order notification
    console.log("\n2. Publishing order notification...");
    const message2 = {
      type: "order_placed",
      orderId: "order-456",
      userId: "user-123",
      amount: 99.99,
      items: ["Product A", "Product B"],
      timestamp: new Date().toISOString(),
    };

    const result2 = await sns.send(
      new PublishCommand({
        TopicArn: topicArn,
        Subject: "Order Placed",
        Message: JSON.stringify(message2),
        MessageAttributes: {
          type: {
            DataType: "String",
            StringValue: "order_placed",
          },
          priority: {
            DataType: "String",
            StringValue: "high",
          },
        },
      })
    );
    console.log("✅ Message published:", result2.MessageId);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 3: System alert
    console.log("\n3. Publishing system alert...");
    const message3 = {
      type: "system_alert",
      severity: "warning",
      message: "High memory usage detected",
      service: "api-server",
      timestamp: new Date().toISOString(),
    };

    const result3 = await sns.send(
      new PublishCommand({
        TopicArn: topicArn,
        Subject: "System Alert",
        Message: JSON.stringify(message3),
        MessageAttributes: {
          type: {
            DataType: "String",
            StringValue: "system_alert",
          },
          severity: {
            DataType: "String",
            StringValue: "warning",
          },
        },
      })
    );
    console.log("✅ Message published:", result3.MessageId);

    console.log("\n🎉 All SNS messages published successfully!");
    console.log(
      "Check CloudWatch Logs for Lambda function: serverlessdays-sns-processor"
    );
    console.log(
      "Check SQS DLQ if any messages fail: serverlessdays-sns-lambda-dlq"
    );
  } catch (error) {
    console.error("❌ Error publishing to SNS:", error);
  }
}

// Run the test
publishToSNS().catch(console.error);
