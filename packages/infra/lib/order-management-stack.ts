import { Stack, StackProps, RemovalPolicy, CfnOutput } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda-nodejs';
import * as lambdaRuntime from 'aws-cdk-lib/aws-lambda';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as path from 'path';

export interface OrderManagementStackProps extends StackProps {
  tableName?: string;
}

export class OrderManagementStack extends Stack {
  public readonly table: dynamodb.Table;
  public readonly httpApi: apigwv2.HttpApi;

  constructor(scope: Construct, id: string, props?: OrderManagementStackProps) {
    super(scope, id, props);

    // DynamoDB Table
    this.table = new dynamodb.Table(this, 'OrderManagementTable', {
      tableName: props?.tableName ?? 'OrderManagement',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // GSI1: For listing orders sorted by date (DESC)
    // GSI1PK = "ALL_ORDERS", GSI1SK = "<createdAt>#<id>"
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: {
        name: 'GSI1PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI1SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // GSI2: For daily metrics queries
    // GSI2PK = "DATE#<YYYY-MM-DD>", GSI2SK = "ORDER#<id>"
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI2',
      partitionKey: {
        name: 'GSI2PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI2SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // Shared Lambda environment variables
    const lambdaEnvironment = {
      TABLE_NAME: this.table.tableName,
    };

    // Path to backend handlers
    const handlersPath = path.join(__dirname, '..', '..', 'backend', 'src', 'handlers');
    // Project root must encompass both infra and backend packages for NodejsFunction
    const projectRoot = path.join(__dirname, '..', '..', '..');
    // Point to the backend lock file for dependency resolution
    const depsLockFilePath = path.join(__dirname, '..', '..', 'backend', 'package-lock.json');

    // Shared bundling options
    const bundling = {
      sourceMap: true,
    };

    // Lambda Functions
    const createOrderFn = new lambda.NodejsFunction(this, 'CreateOrderFunction', {
      runtime: lambdaRuntime.Runtime.NODEJS_20_X,
      entry: path.join(handlersPath, 'createOrder.ts'),
      handler: 'handler',
      environment: lambdaEnvironment,
      projectRoot,
      depsLockFilePath,
      bundling,
    });

    const listOrdersFn = new lambda.NodejsFunction(this, 'ListOrdersFunction', {
      runtime: lambdaRuntime.Runtime.NODEJS_20_X,
      entry: path.join(handlersPath, 'listOrders.ts'),
      handler: 'handler',
      environment: lambdaEnvironment,
      projectRoot,
      depsLockFilePath,
      bundling,
    });

    const getOrderFn = new lambda.NodejsFunction(this, 'GetOrderFunction', {
      runtime: lambdaRuntime.Runtime.NODEJS_20_X,
      entry: path.join(handlersPath, 'getOrder.ts'),
      handler: 'handler',
      environment: lambdaEnvironment,
      projectRoot,
      depsLockFilePath,
      bundling,
    });

    const updateOrderStatusFn = new lambda.NodejsFunction(this, 'UpdateOrderStatusFunction', {
      runtime: lambdaRuntime.Runtime.NODEJS_20_X,
      entry: path.join(handlersPath, 'updateOrderStatus.ts'),
      handler: 'handler',
      environment: lambdaEnvironment,
      projectRoot,
      depsLockFilePath,
      bundling,
    });

    const getDailyMetricsFn = new lambda.NodejsFunction(this, 'GetDailyMetricsFunction', {
      runtime: lambdaRuntime.Runtime.NODEJS_20_X,
      entry: path.join(handlersPath, 'getDailyMetrics.ts'),
      handler: 'handler',
      environment: lambdaEnvironment,
      projectRoot,
      depsLockFilePath,
      bundling,
    });

    // Grant DynamoDB read/write permissions to all Lambda functions
    this.table.grantReadWriteData(createOrderFn);
    this.table.grantReadWriteData(listOrdersFn);
    this.table.grantReadWriteData(getOrderFn);
    this.table.grantReadWriteData(updateOrderStatusFn);
    this.table.grantReadWriteData(getDailyMetricsFn);

    // HTTP API Gateway
    this.httpApi = new apigwv2.HttpApi(this, 'OrderManagementApi', {
      apiName: 'OrderManagementApi',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [apigwv2.CorsHttpMethod.ANY],
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // API Routes
    this.httpApi.addRoutes({
      path: '/orders',
      methods: [apigwv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration('CreateOrderIntegration', createOrderFn),
    });

    this.httpApi.addRoutes({
      path: '/orders',
      methods: [apigwv2.HttpMethod.GET],
      integration: new integrations.HttpLambdaIntegration('ListOrdersIntegration', listOrdersFn),
    });

    this.httpApi.addRoutes({
      path: '/orders/{id}',
      methods: [apigwv2.HttpMethod.GET],
      integration: new integrations.HttpLambdaIntegration('GetOrderIntegration', getOrderFn),
    });

    this.httpApi.addRoutes({
      path: '/orders/{id}/status',
      methods: [apigwv2.HttpMethod.PATCH],
      integration: new integrations.HttpLambdaIntegration('UpdateOrderStatusIntegration', updateOrderStatusFn),
    });

    this.httpApi.addRoutes({
      path: '/metrics/daily',
      methods: [apigwv2.HttpMethod.GET],
      integration: new integrations.HttpLambdaIntegration('GetDailyMetricsIntegration', getDailyMetricsFn),
    });

    // Outputs
    new CfnOutput(this, 'ApiUrl', {
      value: this.httpApi.apiEndpoint,
      description: 'HTTP API Gateway URL',
    });

    new CfnOutput(this, 'TableName', {
      value: this.table.tableName,
      description: 'DynamoDB Table Name',
    });
  }
}
