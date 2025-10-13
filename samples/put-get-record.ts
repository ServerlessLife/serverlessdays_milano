import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb";
import { setTimeout } from "timers/promises";
import { createDynamoDBDocumentClient } from "../lib/aws-client-logger";

//const ddbDocClient = createDynamoDBDocumentClient();
const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function putAndGet() {
  while (true) {
    try {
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
    } catch (err: any) {
      console.error(err.message);
      await setTimeout(2000);
    }

    const result = await ddbDocClient.send(
      new GetCommand({
        TableName: "serverlessdays",
        Key: {
          PK: "conf-milan-2025",
        },
        ConsistentRead: true,
      })
    );
    console.log("GetCommand result:", result.Item);
  }
}

putAndGet().catch(console.error);
