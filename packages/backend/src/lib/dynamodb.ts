import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  PutCommandInput,
  GetCommandInput,
  QueryCommandInput,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({
  requestHandler: {
    requestTimeout: 5000,
  },
});

export const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export const TABLE_NAME = process.env.ORDERS_TABLE_NAME || 'OrdersTable';
export const GSI_NAME = process.env.GSI_NAME || 'CreatedDateIndex';

export async function putItem(item: Record<string, unknown>): Promise<void> {
  const params: PutCommandInput = {
    TableName: TABLE_NAME,
    Item: item,
  };
  await docClient.send(new PutCommand(params));
}

export async function getItem(
  pk: string,
  sk: string
): Promise<Record<string, unknown> | undefined> {
  const params: GetCommandInput = {
    TableName: TABLE_NAME,
    Key: { PK: pk, SK: sk },
  };
  const result = await docClient.send(new GetCommand(params));
  return result.Item as Record<string, unknown> | undefined;
}

export async function queryItems(
  params: Omit<QueryCommandInput, 'TableName'> & { TableName?: string }
): Promise<Record<string, unknown>[]> {
  const queryParams: QueryCommandInput = {
    TableName: TABLE_NAME,
    ...params,
  };
  const result = await docClient.send(new QueryCommand(queryParams));
  return (result.Items as Record<string, unknown>[]) || [];
}
