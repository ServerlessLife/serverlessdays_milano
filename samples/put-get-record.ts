import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function putAndGet() {
  await ddbDocClient.send(
    new PutCommand({
      TableName: "serverlessdays",
      Item: {
        PK: "conf-milan-2025",
        name: "ServerlessDays Milan 2025",
        city: "Milan",
      },
    })
  );
  const result = await ddbDocClient.send(
    new GetCommand({
      TableName: "serverlessdays",
      Key: {
        PK: "conf-milan-2025",
      },
    })
  );
  console.log("GetCommand result:", result.Item);
}

putAndGet().catch(console.error);
