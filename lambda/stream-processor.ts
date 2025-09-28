import { DynamoDBStreamEvent, DynamoDBStreamHandler } from "aws-lambda";

export const handler: DynamoDBStreamHandler = async (
  event: DynamoDBStreamEvent
) => {
  for (const record of event.Records) {
    console.log(
      `Processing ${record.eventName} event for record: ${record.eventID}`
    );

    throw new Error("Simulated processing error");

    switch (record.eventName) {
      case "INSERT":
        console.log("🆕 New item:", record.dynamodb?.NewImage);
        break;
      case "MODIFY":
        console.log("🔄 Item updated:", {
          old: record.dynamodb?.OldImage,
          new: record.dynamodb?.NewImage,
        });
        break;
      case "REMOVE":
        console.log("🗑️ Item deleted:", record.dynamodb?.OldImage);
        break;
    }
  }
};
