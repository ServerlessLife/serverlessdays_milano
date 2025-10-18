import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as iam from "aws-cdk-lib/aws-iam";
import * as s3 from "aws-cdk-lib/aws-s3";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import * as lambdaDestinations from "aws-cdk-lib/aws-lambda-destinations";
import * as sns from "aws-cdk-lib/aws-sns";
import * as snsSubscriptions from "aws-cdk-lib/aws-sns-subscriptions";
import * as events from "aws-cdk-lib/aws-events";
import * as eventsTargets from "aws-cdk-lib/aws-events-targets";

export class ServerlessdaysStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const serverlessdaysTable = new dynamodb.Table(
      this,
      "ServerlessdaysTable",
      {
        tableName: "serverlessdays",
        partitionKey: {
          name: "PK",
          type: dynamodb.AttributeType.STRING,
        },
        //billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        // the smallest capacity
        billingMode: dynamodb.BillingMode.PROVISIONED,
        readCapacity: 1,
        writeCapacity: 1,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
        // Enable DynamoDB Streams
        stream: dynamodb.StreamViewType.NEW_AND_OLD_IMAGES,
      }
    );

    // Create Dead Letter Queue
    const dlq = new sqs.Queue(this, "StreamProcessorDLQ", {
      queueName: "serverlessdays-stream-processor-dlq",
      retentionPeriod: cdk.Duration.days(14), // Messages retained for 14 days
      visibilityTimeout: cdk.Duration.seconds(300), // 5 minutes
    });

    const failureBucket = new s3.Bucket(this, "LambdaFailureDestinationBucket");

    // Create Lambda function to process DynamoDB stream
    const streamProcessor = new NodejsFunction(this, "StreamProcessor", {
      runtime: lambda.Runtime.NODEJS_22_X,
      entry: "lambda/stream-processor.ts",
      handler: "handler",
      timeout: cdk.Duration.minutes(5),
      environment: {
        TABLE_NAME: serverlessdaysTable.tableName,
      },
      bundling: {
        sourceMap: true,
      },
    });

    // Grant permissions to the Lambda function
    streamProcessor.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          "dynamodb:DescribeStream",
          "dynamodb:GetRecords",
          "dynamodb:GetShardIterator",
          "dynamodb:ListStreams",
        ],
        resources: [serverlessdaysTable.tableStreamArn!],
      })
    );

    // Add DynamoDB stream as event source for Lambda
    streamProcessor.addEventSource(
      new lambdaEventSources.DynamoEventSource(serverlessdaysTable, {
        startingPosition: lambda.StartingPosition.LATEST,
        //batchSize: 10, // Process up to 10 records at once
        //maxBatchingWindow: cdk.Duration.seconds(5), // Wait up to 5 seconds to collect records
        retryAttempts: 3, // Retry failed records 3 times
        //reportBatchItemFailures: true, // Enable partial batch failure reporting
        //parallelizationFactor: 2, // Number of concurrent Lambda invocations per shard
        //onFailure: new lambdaEventSources.SqsDlq(dlq),
        onFailure: new lambdaDestinations.S3Destination(failureBucket),
      })
    );

    // Output important information
    new cdk.CfnOutput(this, "TableName", {
      value: serverlessdaysTable.tableName,
      description: "DynamoDB Table Name",
    });

    new cdk.CfnOutput(this, "TableStreamArn", {
      value: serverlessdaysTable.tableStreamArn!,
      description: "DynamoDB Table Stream ARN",
    });

    new cdk.CfnOutput(this, "StreamProcessorFunctionName", {
      value: streamProcessor.functionName,
      description: "Stream Processor Lambda Function Name",
    });

    new cdk.CfnOutput(this, "DLQUrl", {
      value: dlq.queueUrl,
      description: "Dead Letter Queue URL",
    });

    // ==================== SNS with Lambda Subscription and DLQ ====================

    // Create DLQ for SNS Lambda subscription
    const snsLambdaDLQ = new sqs.Queue(this, "SnsLambdaDLQ", {
      queueName: "serverlessdays-sns-lambda-dlq",
      retentionPeriod: cdk.Duration.days(14),
      visibilityTimeout: cdk.Duration.seconds(300),
    });

    // Create SNS Topic
    const topic = new sns.Topic(this, "ServerlessdaysTopic", {
      topicName: "serverlessdays-topic",
      displayName: "Serverlessdays Notifications",
    });

    // Create Lambda function for SNS processing
    const snsProcessor = new NodejsFunction(this, "SnsProcessor", {
      functionName: "serverlessdays-sns-processor",
      runtime: lambda.Runtime.NODEJS_22_X,
      entry: "lambda/sns-processor.ts",
      handler: "handler",
      timeout: cdk.Duration.seconds(30),
      environment: {
        TOPIC_ARN: topic.topicArn,
      },
      deadLetterQueue: snsLambdaDLQ,
      deadLetterQueueEnabled: true,
      bundling: {
        sourceMap: true,
      },
    });

    // Subscribe Lambda to SNS topic with DLQ
    topic.addSubscription(
      new snsSubscriptions.LambdaSubscription(snsProcessor, {
        deadLetterQueue: snsLambdaDLQ,
      })
    );

    // Grant SNS publish permissions to the Lambda
    topic.grantPublish(snsProcessor);

    // ==================== EventBridge with Rule and Lambda with DLQ ====================

    // Create DLQ for EventBridge Lambda
    const eventBridgeLambdaDLQ = new sqs.Queue(this, "EventBridgeLambdaDLQ", {
      queueName: "serverlessdays-eventbridge-lambda-dlq",
      retentionPeriod: cdk.Duration.days(14),
      visibilityTimeout: cdk.Duration.seconds(300),
    });

    // Create Lambda function for EventBridge processing
    const eventBridgeProcessor = new NodejsFunction(
      this,
      "EventBridgeProcessor",
      {
        functionName: "serverlessdays-eventbridge-processor",
        runtime: lambda.Runtime.NODEJS_22_X,
        entry: "lambda/eventbridge-processor.ts",
        handler: "handler",
        timeout: cdk.Duration.seconds(30),
        environment: {
          TABLE_NAME: serverlessdaysTable.tableName,
        },
        deadLetterQueue: eventBridgeLambdaDLQ,
        deadLetterQueueEnabled: true,
        bundling: {
          sourceMap: true,
        },
      }
    );

    // Grant DynamoDB read permissions to EventBridge processor
    serverlessdaysTable.grantReadData(eventBridgeProcessor);

    // Create custom EventBridge bus
    const customBus = new events.EventBus(this, "CustomEventBus", {
      eventBusName: "serverlessdays-custom-bus",
    });

    // Create EventBridge Rule on custom bus
    const eventRule = new events.Rule(this, "ServerlessdaysEventRule", {
      ruleName: "serverlessdays-event-rule",
      description: "Rule that triggers Lambda on custom events",
      eventBus: customBus, // Use custom bus instead of default
      eventPattern: {
        source: ["serverlessdays.custom"],
        detailType: ["UserAction", "SystemEvent"],
      },
    });

    // Add Lambda as target with DLQ
    eventRule.addTarget(
      new eventsTargets.LambdaFunction(eventBridgeProcessor, {
        deadLetterQueue: eventBridgeLambdaDLQ,
        maxEventAge: cdk.Duration.hours(2),
        retryAttempts: 3,
      })
    );

    // Grant permissions to put events to custom bus
    customBus.grantPutEventsTo(eventBridgeProcessor);

    // ==================== EventBridge API Destination with DLQ ====================

    // Create DLQ for API Destination
    const apiDestinationDLQ = new sqs.Queue(this, "ApiDestinationDLQ", {
      queueName: "serverlessdays-api-destination-dlq",
      retentionPeriod: cdk.Duration.days(14),
      visibilityTimeout: cdk.Duration.seconds(300),
    });

    // Create Connection (for authentication with external API)
    const connection = new events.Connection(this, "ApiDestinationConnection", {
      connectionName: "serverlessdays-api-connection",
      description: "Connection for external webhook API",
      authorization: events.Authorization.apiKey(
        "X-Api-Key",
        cdk.SecretValue.unsafePlainText("demo-api-key-change-in-production")
      ),
      // You can also use other auth types:
      // - events.Authorization.basic(username, password)
      // - events.Authorization.oauth({...})
    });

    // Create API Destination
    const apiDestination = new events.ApiDestination(
      this,
      "ExternalWebhookDestination",
      {
        apiDestinationName: "serverlessdays-webhook-destination",
        description: "Send events to external webhook",
        connection: connection,
        endpoint: "https://webhook.site/unique-id", // Replace with your actual endpoint
        httpMethod: events.HttpMethod.POST,
        rateLimitPerSecond: 10, // Rate limit to 10 requests per second
      }
    );

    // Create EventBridge Rule for API Destination
    const apiDestinationRule = new events.Rule(
      this,
      "ApiDestinationEventRule",
      {
        ruleName: "serverlessdays-api-destination-rule",
        description: "Rule that sends events to external API",
        eventBus: customBus,
        eventPattern: {
          source: ["serverlessdays.custom"],
          detailType: ["WebhookEvent", "ExternalNotification"],
        },
      }
    );

    // Add API Destination as target with DLQ
    apiDestinationRule.addTarget(
      new eventsTargets.ApiDestination(apiDestination, {
        deadLetterQueue: apiDestinationDLQ,
        maxEventAge: cdk.Duration.hours(2),
        retryAttempts: 3,
        // Transform the event before sending
        event: events.RuleTargetInput.fromObject({
          timestamp: events.EventField.time,
          eventId: events.EventField.eventId,
          source: events.EventField.source,
          detailType: events.EventField.detailType,
          detail: events.EventField.fromPath("$.detail"),
          metadata: {
            region: events.EventField.region,
            account: events.EventField.account,
          },
        }),
      })
    );

    // Output SNS information
    new cdk.CfnOutput(this, "TopicArn", {
      value: topic.topicArn,
      description: "SNS Topic ARN",
    });

    new cdk.CfnOutput(this, "SnsProcessorFunctionName", {
      value: snsProcessor.functionName,
      description: "SNS Processor Lambda Function Name",
    });

    new cdk.CfnOutput(this, "SnsLambdaDLQUrl", {
      value: snsLambdaDLQ.queueUrl,
      description: "SNS Lambda Dead Letter Queue URL",
    });

    // Output EventBridge information
    new cdk.CfnOutput(this, "CustomEventBusName", {
      value: customBus.eventBusName,
      description: "Custom EventBridge Bus Name",
    });

    new cdk.CfnOutput(this, "CustomEventBusArn", {
      value: customBus.eventBusArn,
      description: "Custom EventBridge Bus ARN",
    });

    new cdk.CfnOutput(this, "EventRuleName", {
      value: eventRule.ruleName,
      description: "EventBridge Rule Name",
    });

    new cdk.CfnOutput(this, "EventBridgeProcessorFunctionName", {
      value: eventBridgeProcessor.functionName,
      description: "EventBridge Processor Lambda Function Name",
    });

    new cdk.CfnOutput(this, "EventBridgeLambdaDLQUrl", {
      value: eventBridgeLambdaDLQ.queueUrl,
      description: "EventBridge Lambda Dead Letter Queue URL",
    });

    // Output API Destination information
    new cdk.CfnOutput(this, "ApiDestinationName", {
      value: apiDestination.apiDestinationName,
      description: "API Destination Name",
    });

    new cdk.CfnOutput(this, "ApiDestinationArn", {
      value: apiDestination.apiDestinationArn,
      description: "API Destination ARN",
    });

    new cdk.CfnOutput(this, "ApiDestinationRuleName", {
      value: apiDestinationRule.ruleName,
      description: "API Destination Rule Name",
    });

    new cdk.CfnOutput(this, "ApiDestinationDLQUrl", {
      value: apiDestinationDLQ.queueUrl,
      description: "API Destination Dead Letter Queue URL",
    });

    new cdk.CfnOutput(this, "ConnectionArn", {
      value: connection.connectionArn,
      description: "API Connection ARN",
    });
  }
}
