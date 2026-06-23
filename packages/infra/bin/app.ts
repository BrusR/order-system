#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { OrderManagementStack } from '../lib/order-management-stack';

const app = new cdk.App();
new OrderManagementStack(app, 'OrderManagementStack');
