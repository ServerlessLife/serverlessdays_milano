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
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        // the smallest capacity
        // billingMode: dynamodb.BillingMode.PROVISIONED,
        // readCapacity: 1,
        // writeCapacity: 1,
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
  }
}
