import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigatewayv2Integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as path from 'path';
import { Construct } from 'constructs';

export class BackendStack extends cdk.Stack {
  public readonly apiUrl: string;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ─── DynamoDB ───────────────────────────────────────────────────────
    const ordersTable = new dynamodb.Table(this, 'OrdersTable', {
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    ordersTable.addGlobalSecondaryIndex({
      indexName: 'CreatedDateIndex',
      partitionKey: { name: 'createdDate', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'createdAt', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ─── Lambda shared config ───────────────────────────────────────────
    const lambdaEnvironment: Record<string, string> = {
      ORDERS_TABLE_NAME: ordersTable.tableName,
    };

    const handlersPath = path.join(__dirname, '../../backend/src/handlers');

    const nodejsFnProps = {
      runtime: lambda.Runtime.NODEJS_20_X,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: lambdaEnvironment,
      bundling: {
        externalModules: [],
      },
    };

    // ─── Lambda Functions ───────────────────────────────────────────────
    const createOrderFn = new NodejsFunction(this, 'CreateOrderFn', {
      ...nodejsFnProps,
      entry: path.join(handlersPath, 'createOrder.ts'),
      handler: 'handler',
      functionName: 'OrderSystem-CreateOrder',
    });

    const getOrderFn = new NodejsFunction(this, 'GetOrderFn', {
      ...nodejsFnProps,
      entry: path.join(handlersPath, 'getOrder.ts'),
      handler: 'handler',
      functionName: 'OrderSystem-GetOrder',
    });

    const listOrdersFn = new NodejsFunction(this, 'ListOrdersFn', {
      ...nodejsFnProps,
      entry: path.join(handlersPath, 'listOrders.ts'),
      handler: 'handler',
      functionName: 'OrderSystem-ListOrders',
    });

    const updateOrderStatusFn = new NodejsFunction(this, 'UpdateOrderStatusFn', {
      ...nodejsFnProps,
      entry: path.join(handlersPath, 'updateOrderStatus.ts'),
      handler: 'handler',
      functionName: 'OrderSystem-UpdateOrderStatus',
    });

    const getDailyMetricsFn = new NodejsFunction(this, 'GetDailyMetricsFn', {
      ...nodejsFnProps,
      entry: path.join(handlersPath, 'getDailyMetrics.ts'),
      handler: 'handler',
      functionName: 'OrderSystem-GetDailyMetrics',
    });

    // Grant DynamoDB permissions
    ordersTable.grantReadWriteData(createOrderFn);
    ordersTable.grantReadData(getOrderFn);
    ordersTable.grantReadData(listOrdersFn);
    ordersTable.grantReadWriteData(updateOrderStatusFn);
    ordersTable.grantReadData(getDailyMetricsFn);

    // ─── HTTP API (API Gateway v2) ─────────────────────────────────────
    const httpApi = new apigatewayv2.HttpApi(this, 'OrdersHttpApi', {
      apiName: 'OrdersApi',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [
          apigatewayv2.CorsHttpMethod.GET,
          apigatewayv2.CorsHttpMethod.POST,
          apigatewayv2.CorsHttpMethod.PUT,
          apigatewayv2.CorsHttpMethod.PATCH,
          apigatewayv2.CorsHttpMethod.DELETE,
          apigatewayv2.CorsHttpMethod.OPTIONS,
        ],
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    httpApi.addRoutes({
      path: '/orders',
      methods: [apigatewayv2.HttpMethod.POST],
      integration: new apigatewayv2Integrations.HttpLambdaIntegration('CreateOrderIntegration', createOrderFn),
    });

    httpApi.addRoutes({
      path: '/orders/{orderId}',
      methods: [apigatewayv2.HttpMethod.GET],
      integration: new apigatewayv2Integrations.HttpLambdaIntegration('GetOrderIntegration', getOrderFn),
    });

    httpApi.addRoutes({
      path: '/orders',
      methods: [apigatewayv2.HttpMethod.GET],
      integration: new apigatewayv2Integrations.HttpLambdaIntegration('ListOrdersIntegration', listOrdersFn),
    });

    httpApi.addRoutes({
      path: '/orders/{orderId}/status',
      methods: [apigatewayv2.HttpMethod.PATCH],
      integration: new apigatewayv2Integrations.HttpLambdaIntegration('UpdateOrderStatusIntegration', updateOrderStatusFn),
    });

    httpApi.addRoutes({
      path: '/metrics/daily',
      methods: [apigatewayv2.HttpMethod.GET],
      integration: new apigatewayv2Integrations.HttpLambdaIntegration('GetDailyMetricsIntegration', getDailyMetricsFn),
    });

    this.apiUrl = httpApi.apiEndpoint;

    // ─── Outputs ────────────────────────────────────────────────────────
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: httpApi.apiEndpoint,
      description: 'API Gateway URL',
      exportName: 'OrdersApiUrl',
    });

    new cdk.CfnOutput(this, 'OrdersTableName', {
      value: ordersTable.tableName,
      description: 'DynamoDB Orders Table Name',
    });
  }
}
