import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { Construct } from 'constructs';

export interface OrderManagementStackProps extends cdk.StackProps {
  tableName?: string;
}

export class OrderManagementStack extends cdk.Stack {
  public readonly table: dynamodb.Table;
  public readonly api: apigwv2.HttpApi;

  constructor(scope: Construct, id: string, props?: OrderManagementStackProps) {
    super(scope, id, props);

    // ─── DynamoDB Table ───────────────────────────────────────────────

    this.table = new dynamodb.Table(this, 'OrdersTable', {
      tableName: props?.tableName ?? 'OrdersTable',
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // GSI1: For listing all orders sorted by date (descending)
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

    // ─── Lambda Functions ─────────────────────────────────────────────

    const handlersPath = path.join(__dirname, '../../backend/src/handlers');
    const projectRoot = path.join(__dirname, '../../..');

    const defaultLambdaProps = {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'handler',
      projectRoot,
      depsLockFilePath: path.join(projectRoot, 'packages/backend/package-lock.json'),
      bundling: {
        forceDockerBundling: false,
      },
      environment: {
        TABLE_NAME: this.table.tableName,
      },
    };

    const createOrderFn = new NodejsFunction(this, 'CreateOrderFunction', {
      ...defaultLambdaProps,
      entry: path.join(handlersPath, 'createOrder.ts'),
    });

    const listOrdersFn = new NodejsFunction(this, 'ListOrdersFunction', {
      ...defaultLambdaProps,
      entry: path.join(handlersPath, 'listOrders.ts'),
    });

    const getOrderFn = new NodejsFunction(this, 'GetOrderFunction', {
      ...defaultLambdaProps,
      entry: path.join(handlersPath, 'getOrder.ts'),
    });

    const updateOrderStatusFn = new NodejsFunction(this, 'UpdateOrderStatusFunction', {
      ...defaultLambdaProps,
      entry: path.join(handlersPath, 'updateOrderStatus.ts'),
    });

    const getDailyMetricsFn = new NodejsFunction(this, 'GetDailyMetricsFunction', {
      ...defaultLambdaProps,
      entry: path.join(handlersPath, 'getDailyMetrics.ts'),
    });

    // ─── DynamoDB Permissions ─────────────────────────────────────────

    this.table.grantReadWriteData(createOrderFn);
    this.table.grantReadWriteData(listOrdersFn);
    this.table.grantReadWriteData(getOrderFn);
    this.table.grantReadWriteData(updateOrderStatusFn);
    this.table.grantReadWriteData(getDailyMetricsFn);

    // ─── API Gateway HTTP API ─────────────────────────────────────────

    this.api = new apigwv2.HttpApi(this, 'OrdersHttpApi', {
      apiName: 'OrderManagementApi',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [apigwv2.CorsHttpMethod.ANY],
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // POST /orders
    this.api.addRoutes({
      path: '/orders',
      methods: [apigwv2.HttpMethod.POST],
      integration: new HttpLambdaIntegration('CreateOrderIntegration', createOrderFn),
    });

    // GET /orders
    this.api.addRoutes({
      path: '/orders',
      methods: [apigwv2.HttpMethod.GET],
      integration: new HttpLambdaIntegration('ListOrdersIntegration', listOrdersFn),
    });

    // GET /orders/{id}
    this.api.addRoutes({
      path: '/orders/{id}',
      methods: [apigwv2.HttpMethod.GET],
      integration: new HttpLambdaIntegration('GetOrderIntegration', getOrderFn),
    });

    // PATCH /orders/{id}/status
    this.api.addRoutes({
      path: '/orders/{id}/status',
      methods: [apigwv2.HttpMethod.PATCH],
      integration: new HttpLambdaIntegration('UpdateOrderStatusIntegration', updateOrderStatusFn),
    });

    // GET /metrics/daily
    this.api.addRoutes({
      path: '/metrics/daily',
      methods: [apigwv2.HttpMethod.GET],
      integration: new HttpLambdaIntegration('GetDailyMetricsIntegration', getDailyMetricsFn),
    });

    // ─── Outputs ──────────────────────────────────────────────────────

    new cdk.CfnOutput(this, 'TableName', {
      value: this.table.tableName,
      description: 'DynamoDB Orders table name',
    });

    new cdk.CfnOutput(this, 'TableArn', {
      value: this.table.tableArn,
      description: 'DynamoDB Orders table ARN',
    });

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: this.api.apiEndpoint,
      description: 'HTTP API Gateway endpoint URL',
    });
  }
}
