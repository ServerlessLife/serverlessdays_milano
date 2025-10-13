import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  BatchWriteCommand,
  BatchGetCommand,
} from "@aws-sdk/lib-dynamodb";

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function batchPutAndGet() {
  while (true) {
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
            {
              PutRequest: {
                Item: {
                  PK: "conf-paris-2025",
                  name: "ServerlessDays Paris",
                  city: "Paris",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-berlin-2025",
                  name: "ServerlessDays Berlin",
                  city: "Berlin",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-madrid-2025",
                  name: "ServerlessDays Madrid",
                  city: "Madrid",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-amsterdam-2025",
                  name: "ServerlessDays Amsterdam",
                  city: "Amsterdam",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-barcelona-2025",
                  name: "ServerlessDays Barcelona",
                  city: "Barcelona",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-rome-2025",
                  name: "ServerlessDays Rome",
                  city: "Rome",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-vienna-2025",
                  name: "ServerlessDays Vienna",
                  city: "Vienna",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-zurich-2025",
                  name: "ServerlessDays Zurich",
                  city: "Zurich",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-stockholm-2025",
                  name: "ServerlessDays Stockholm",
                  city: "Stockholm",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-copenhagen-2025",
                  name: "ServerlessDays Copenhagen",
                  city: "Copenhagen",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-oslo-2025",
                  name: "ServerlessDays Oslo",
                  city: "Oslo",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-helsinki-2025",
                  name: "ServerlessDays Helsinki",
                  city: "Helsinki",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-dublin-2025",
                  name: "ServerlessDays Dublin",
                  city: "Dublin",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-brussels-2025",
                  name: "ServerlessDays Brussels",
                  city: "Brussels",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-lisbon-2025",
                  name: "ServerlessDays Lisbon",
                  city: "Lisbon",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-prague-2025",
                  name: "ServerlessDays Prague",
                  city: "Prague",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-warsaw-2025",
                  name: "ServerlessDays Warsaw",
                  city: "Warsaw",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-budapest-2025",
                  name: "ServerlessDays Budapest",
                  city: "Budapest",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-athens-2025",
                  name: "ServerlessDays Athens",
                  city: "Athens",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-istanbul-2025",
                  name: "ServerlessDays Istanbul",
                  city: "Istanbul",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-moscow-2025",
                  name: "ServerlessDays Moscow",
                  city: "Moscow",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-kyiv-2025",
                  name: "ServerlessDays Kyiv",
                  city: "Kyiv",
                },
              },
            },
            {
              PutRequest: {
                Item: {
                  PK: "conf-bucharest-2025",
                  name: "ServerlessDays Bucharest",
                  city: "Bucharest",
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
      console.log("Some items were unprocessed");
    }

    console.log("All records written");
  }
  /*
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
  */
}

batchPutAndGet().catch(console.error);
