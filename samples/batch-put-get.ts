import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  BatchWriteCommand,
  BatchGetCommand,
} from "@aws-sdk/lib-dynamodb";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function batchPutAndGet() {
  const writeResult = await ddbDocClient.send(
    new BatchWriteCommand({
      RequestItems: {
        serverlessdays: [
          {
            PutRequest: {
              Item: {
                PK: "conf-milan-2025",
                name: "ServerlessDays Milan",
                city: "Milan",
              },
            },
          },
          {
            PutRequest: {
              Item: {
                PK: "conf-london-2025",
                name: "ServerlessDays London",
                city: "London",
              },
            },
          },
        ],
      },
    })
  );

  if (
    writeResult.UnprocessedItems &&
    Object.keys(writeResult.UnprocessedItems).length > 0
  ) {
    // retry
  }

  console.log("All records written");

  const result = await ddbDocClient.send(
    new BatchGetCommand({
      RequestItems: {
        serverlessdays: {
          Keys: [{ PK: "conf-milan-2025" }, { PK: "conf-london-2025" }],
        },
      },
    })
  );

  if (
    result.UnprocessedKeys &&
    Object.keys(result.UnprocessedKeys).length > 0
  ) {
    // retry
  }

  console.log(result.Responses?.serverlessdays);

  console.log("All records retrieved");
}

batchPutAndGet().catch(console.error);
