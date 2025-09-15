import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function search() {
  const result = await ddbDocClient.send(
    new ScanCommand({
      TableName: "serverlessdays",
      FilterExpression: "city = :city",
      ExpressionAttributeValues: { ":city": "Milan" },
    })
  );

  if (result.Items && result.Items?.length > 0) {
    console.log("There is ServerlessDays conference in Milan!");
  }
}

search().catch(console.error);
