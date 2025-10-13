import { SNSEvent, SNSHandler } from "aws-lambda";

export const handler: SNSHandler = async (event: SNSEvent) => {
  console.log(`Processing ${event.Records.length} SNS messages`);

  for (const record of event.Records) {
    try {
      console.log(`Processing SNS message: ${record.Sns.MessageId}`);
      console.log(`Subject: ${record.Sns.Subject}`);
      console.log(`Message: ${record.Sns.Message}`);
      console.log(`Timestamp: ${record.Sns.Timestamp}`);

      const message = JSON.parse(record.Sns.Message);

      // Add your business logic here
      // For example:
      // - Process notification
      // - Send email
      // - Update database
      // - Trigger other workflows

      console.log("✅ Parsed message:", message);

      // Simulate processing
      await processMessage(message);
    } catch (error) {
      console.error(
        `❌ Failed to process message ${record.Sns.MessageId}:`,
        error
      );
      throw error; // Re-throw to send to DLQ
    }
  }

  console.log("✅ Successfully processed all SNS messages");
};

async function processMessage(message: any): Promise<void> {
  // Add your message processing logic here
  console.log("Processing message:", message);

  // Example: Handle different message types
  if (message.type === "user_created") {
    console.log("📧 Sending welcome email to:", message.email);
  } else if (message.type === "order_placed") {
    console.log("📦 Processing order:", message.orderId);
  }

  // Simulate async processing
  await new Promise((resolve) => setTimeout(resolve, 100));
}
