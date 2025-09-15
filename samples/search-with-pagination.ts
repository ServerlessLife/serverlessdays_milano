import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  NativeAttributeValue,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function searchWithPagination() {
  const allItems: any[] = [];
  let lastEvaluatedKey: Record<string, NativeAttributeValue> | undefined;

  do {
    const result = await ddbDocClient.send(
      new ScanCommand({
        TableName: "serverlessdays",
        FilterExpression: "city = :city",
        ExpressionAttributeValues: { ":city": "Milan" },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    if (result.Items) {
      allItems.push(...result.Items);
    }

    lastEvaluatedKey = result.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  console.log(
    `Total found: ${allItems.length} ServerlessDays conferences in Milan`
  );
}

searchWithPagination().catch(console.error);
