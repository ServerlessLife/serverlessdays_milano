import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, paginateScan } from "@aws-sdk/lib-dynamodb";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function searchWithPaginateScan() {
  const paginator = paginateScan(
    { client: ddbDocClient },
    {
      TableName: "serverlessdays",
      FilterExpression: "city = :city",
      ExpressionAttributeValues: { ":city": "Milan" },
    }
  );

  for await (const page of paginator) {
    if (page.Items && page.Items?.length > 0) {
      console.log("There is ServerlessDays conference in Milan!");
      break;
    }
  }
}

searchWithPaginateScan().catch(console.error);
