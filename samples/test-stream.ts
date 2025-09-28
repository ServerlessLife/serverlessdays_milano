import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const tableName = "serverlessdays";

async function testStreamOperations() {
  console.log("Testing DynamoDB Stream operations...\n");

  try {
    // Test 1: Insert a new item (will trigger INSERT event)
    console.log("1. Inserting a new item...");
    const newItem = {
      PK: `USER#${Date.now()}`,
      name: "John Doe",
      email: "john.doe@example.com",
      city: "Milan",
      createdAt: new Date().toISOString(),
    };

    await docClient.send(
      new PutCommand({
        TableName: tableName,
        Item: newItem,
      })
    );
    console.log("✅ Item inserted:", newItem.PK);

    /*
    // Wait a moment for the stream to process
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 2: Update the item (will trigger MODIFY event)
    console.log("\n2. Updating the item...");
    await docClient.send(
      new UpdateCommand({
        TableName: tableName,
        Key: { PK: newItem.PK },
        UpdateExpression:
          "SET #city = :city, #email = :email, updatedAt = :updatedAt",
        ExpressionAttributeNames: {
          "#city": "city",
          "#email": "email",
        },
        ExpressionAttributeValues: {
          ":city": "Rome",
          ":email": "john.doe.updated@example.com",
          ":updatedAt": new Date().toISOString(),
        },
      })
    );
    console.log("✅ Item updated:", newItem.PK);

    // Wait a moment for the stream to process
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test 3: Delete the item (will trigger REMOVE event)
    console.log("\n3. Deleting the item...");
    await docClient.send(
      new DeleteCommand({
        TableName: tableName,
        Key: { PK: newItem.PK },
      })
    );
    console.log("✅ Item deleted:", newItem.PK);

    console.log("\n🎉 All stream operations completed!");
    console.log(
      "Check CloudWatch Logs for the Lambda function to see stream processing logs."
    );
    console.log("Function name: serverlessdays-stream-processor");
    */
  } catch (error) {
    console.error("❌ Error during stream operations:", error);
  }
}

// Run the test
testStreamOperations().catch(console.error);
