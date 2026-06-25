# Implementation Plan: Order Management

## Overview

Implement a delivery order management system with a serverless backend (API Gateway + Lambda + DynamoDB) and a React SPA frontend. The system supports full CRUD operations on orders, a linear state machine for order status transitions, and a daily metrics dashboard. Implementation follows a bottom-up approach: shared types and utilities first, then Lambda handlers, then infrastructure, and finally the frontend.

## Tasks

- [x] 1. Set up project structure, shared types, and utility libraries
  - [x] 1.1 Create backend shared types and constants
    - Create `packages/backend/src/types/order.ts` with `OrderStatus`, `OrderItem`, `Order`, and `STATUS_SEQUENCE`
    - Create `packages/backend/src/types/index.ts` barrel export
    - _Requirements: 1.1, 4.1_

  - [x] 1.2 Implement response builder utility
    - Create `packages/backend/src/lib/response.ts` with `successResponse(statusCode, data)` and `errorResponse(statusCode, message)` helpers
    - Ensure all responses follow `{ success: boolean, data?: T, error?: string }` format
    - Ensure error messages are capped at 500 characters
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 1.3 Implement validation utility
    - Create `packages/backend/src/lib/validation.ts` with `validateCreateOrderRequest(body)` function
    - Validate: customerName non-empty, deliveryAddress non-empty, items array has at least 1 item, each item has quantity > 0 and unitPrice >= 0
    - Return structured validation errors with specific field messages
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 1.4 Implement order state machine
    - Create `packages/backend/src/lib/orderStateMachine.ts` with `getNextStatus(current)` and `canAdvance(current)` functions
    - Enforce linear sequence: pendiente → confirmado → en_camino → entregado
    - Return `null` for terminal state or invalid status
    - _Requirements: 4.1, 4.2_

  - [x] 1.5 Implement total calculation utility
    - Create `packages/backend/src/lib/calculateTotal.ts` with `calculateTotal(items)` function
    - Calculate as `Σ(quantity × unitPrice)` rounded to 2 decimals using `Math.round(sum * 100) / 100`
    - _Requirements: 3.3_

  - [x] 1.6 Implement DynamoDB client helper
    - Create `packages/backend/src/lib/dynamodb.ts` with DynamoDB DocumentClient instance
    - Configure 5-second timeout on the SDK client
    - Export table name and GSI name constants
    - Include helper functions for common operations (put, get, query)
    - _Requirements: 2.4, 5.5_

  - [x] 1.7 Implement custom error classes
    - Create `packages/backend/src/lib/errors.ts` with `ValidationError`, `NotFoundError`, `StateTransitionError`, and `ServiceUnavailableError`
    - _Requirements: 6.3_

- [x] 2. Implement backend Lambda handlers
  - [x] 2.1 Implement createOrder handler
    - Create `packages/backend/src/handlers/createOrder.ts`
    - Parse and validate request body using `validateCreateOrderRequest`
    - Generate UUID v4 for order id
    - Calculate total from items
    - Store order in DynamoDB with PK=`ORDER#{id}`, SK=`METADATA`, status=`pendiente`, createdDate=`YYYY-MM-DD` UTC
    - Return created order with HTTP 201
    - Handle ValidationError (400), ServiceUnavailableError (503), and unexpected errors (500)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 6.1, 6.2, 6.3_

  - [ ]* 2.2 Write property test for order creation (Property 1)
    - **Property 1: Valid order creation preserves data with initial status**
    - Generate random valid `CreateOrderRequest` objects using fast-check arbitraries
    - Verify output has status `pendiente`, valid UUID, matching customerName/deliveryAddress/items, and correct total
    - **Validates: Requirements 1.1**

  - [ ]* 2.3 Write property test for invalid items validation (Property 2)
    - **Property 2: Invalid items are rejected by validation**
    - Generate `CreateOrderRequest` with items where `quantity <= 0` or `unitPrice < 0`
    - Verify validation returns error and no order is created
    - **Validates: Requirements 1.5, 1.6**

  - [x] 2.4 Implement listOrders handler
    - Create `packages/backend/src/handlers/listOrders.ts`
    - Query DynamoDB `CreatedDateIndex` GSI with `ScanIndexForward: false` for descending order
    - Limit results to 50 items
    - Map results to `OrderSummary` shape (id, customerName, status, deliveryAddress, createdAt)
    - Return empty array with 200 if no orders exist
    - Handle ServiceUnavailableError (503) with 5-second timeout
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.1, 6.2_

  - [x] 2.5 Implement getOrder handler
    - Create `packages/backend/src/handlers/getOrder.ts`
    - Extract and validate order ID from path parameters
    - Query DynamoDB by PK=`ORDER#{id}`, SK=`METADATA`
    - Calculate total as `Σ(quantity × unitPrice)` rounded to 2 decimals
    - Return full order detail including computed total
    - Return 404 if order not found, 400 if ID format invalid
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 6.1, 6.2_

  - [ ]* 2.6 Write property test for total calculation (Property 3)
    - **Property 3: Total calculation is sum of quantity × unitPrice rounded to 2 decimals**
    - Generate random arrays of OrderItem with varying quantities and prices
    - Verify `calculateTotal` equals `Math.round(Σ(quantity × unitPrice) * 100) / 100`
    - **Validates: Requirements 3.3**

  - [x] 2.7 Implement updateOrderStatus handler
    - Create `packages/backend/src/handlers/updateOrderStatus.ts`
    - Extract order ID from path parameters
    - Fetch current order from DynamoDB
    - Use `getNextStatus` to determine next state; return 409 if already `entregado`
    - Update order status and `updatedAt` timestamp in DynamoDB
    - Return updated order with id, new status, and updatedAt
    - Return 404 if order not found
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 6.1, 6.2_

  - [ ]* 2.8 Write property test for state machine transitions (Property 4)
    - **Property 4: State machine transitions follow linear sequence**
    - For each non-final status, verify `getNextStatus` returns the correct next status
    - For `entregado`, verify `getNextStatus` returns null
    - Verify determinism: same input always produces same output
    - **Validates: Requirements 4.1, 4.2**

  - [x] 2.9 Implement getDailyMetrics handler
    - Create `packages/backend/src/handlers/getDailyMetrics.ts`
    - Get current UTC date as `YYYY-MM-DD`
    - Query `CreatedDateIndex` GSI with PK=today's date
    - Calculate: totalOrders (count), byStatus (group by status including zeros), totalRevenue (sum of totals, 2 decimals)
    - Return zeroed metrics if no orders exist today
    - Handle ServiceUnavailableError (503)
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2_

  - [ ]* 2.10 Write property test for daily metrics aggregation (Property 6)
    - **Property 6: Daily metrics correctly aggregate today's orders**
    - Generate orders with mixed dates (today and other days)
    - Verify totalOrders counts only today's, byStatus sums equal totalOrders, totalRevenue matches sum of today's totals
    - **Validates: Requirements 5.1, 5.2, 5.3**

- [x] 3. Checkpoint - Backend core logic
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Backend unit tests and response format property
  - [ ]* 4.1 Write unit tests for createOrder handler
    - Test successful creation, missing customerName, missing deliveryAddress, empty items, invalid quantity, invalid price
    - Use mocked DynamoDB client (aws-sdk-client-mock)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ]* 4.2 Write unit tests for listOrders handler
    - Test listing with data, empty list, DynamoDB timeout/error
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ]* 4.3 Write unit tests for getOrder handler
    - Test existing order, not found, invalid ID format
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [ ]* 4.4 Write unit tests for updateOrderStatus handler
    - Test each valid transition, already-delivered error, not-found error
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 4.5 Write unit tests for getDailyMetrics handler
    - Test with today's orders, no orders, mixed dates, DB unavailable
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ]* 4.6 Write unit tests for validation, state machine, and response utilities
    - Test validation edge cases, state machine for all states, response builders
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 4.1, 4.2, 6.1, 6.2_

  - [ ]* 4.7 Write property test for response format consistency (Property 7)
    - **Property 7: Response format consistency**
    - For any handler call, verify success responses have `{ success: true, data }` with 2xx status, error responses have `{ success: false, error }` with 4xx/5xx and error.length <= 500
    - **Validates: Requirements 6.1, 6.2, 6.4**

- [x] 5. Infrastructure with AWS CDK
  - [x] 5.1 Create CDK stack for DynamoDB table
    - Create `packages/infra/lib/database-stack.ts`
    - Define `OrdersTable` with PK (String) and SK (String)
    - Add `CreatedDateIndex` GSI with createdDate (PK) and createdAt (SK)
    - Configure on-demand billing mode
    - _Requirements: 2.1, 5.1_

  - [x] 5.2 Create CDK stack for Lambda functions and API Gateway
    - Create `packages/infra/lib/api-stack.ts`
    - Define 5 Lambda functions (createOrder, listOrders, getOrder, updateOrderStatus, getDailyMetrics)
    - Configure HTTP API routes: POST /orders, GET /orders, GET /orders/{id}, PATCH /orders/{id}/status, GET /metrics/today
    - Grant DynamoDB read/write permissions to Lambdas
    - Set 5-second timeout on Lambda functions
    - Configure CORS for frontend origin
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1_

  - [x] 5.3 Create CDK app entry point
    - Create `packages/infra/bin/app.ts` wiring database and API stacks
    - Export API Gateway URL as CloudFormation output
    - _Requirements: 1.1_

- [x] 6. Checkpoint - Backend and infrastructure complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement frontend API client and shared components
  - [x] 7.1 Create API client and order service
    - Create `packages/frontend/src/lib/apiClient.ts` with base fetch wrapper, 10-second timeout via AbortController, and error handling
    - Create `packages/frontend/src/lib/orderApi.ts` with typed functions: `createOrder`, `listOrders`, `getOrder`, `updateOrderStatus`, `getDailyMetrics`
    - _Requirements: 6.1, 6.2, 7.6_

  - [x] 7.2 Create shared UI components
    - Create `StatusBadge` component with color-coded display per status (pendiente, confirmado, en_camino, entregado)
    - Create `MetricsCard` component for individual metric display
    - Create `LoadingSpinner` component
    - Create `ErrorMessage` component for reusable error display
    - _Requirements: 7.1, 7.2, 7.3, 7.6_

- [x] 8. Implement frontend pages and routing
  - [x] 8.1 Set up React Router and layout
    - Create `AppLayout` component with sidebar/navbar and `<Outlet />`
    - Create `NavBar` component with links to Dashboard (`/`) and Pedidos (`/orders`)
    - Configure `react-router-dom` v6 routes: `/`, `/orders`, `/orders/new`, `/orders/:id`
    - _Requirements: 7.1, 7.2_

  - [x] 8.2 Implement Dashboard page
    - Create `Dashboard` component at route `/`
    - Fetch daily metrics on mount using `getDailyMetrics`
    - Display total orders, breakdown by status (using MetricsCard), and total revenue
    - Show loading state and error handling
    - _Requirements: 7.1_

  - [x] 8.3 Implement OrderList page
    - Create `OrderList` component at route `/orders`
    - Fetch orders using `listOrders`, display in table/list sorted by newest first
    - Show StatusBadge for each order's current status
    - Link each order to its detail view `/orders/:id`
    - Add "Nuevo Pedido" button linking to `/orders/new`
    - _Requirements: 7.2_

  - [x] 8.4 Implement CreateOrderForm page
    - Create `CreateOrderForm` component at route `/orders/new`
    - Include fields: customerName, deliveryAddress, dynamic items list (description, quantity, unitPrice)
    - Implement client-side validation: required fields, quantity > 0, unitPrice >= 0
    - On success, redirect to `/orders/:id` of newly created order
    - On error, display error message without clearing form data
    - _Requirements: 7.4, 7.6, 7.7_

  - [x] 8.5 Implement OrderDetail page
    - Create `OrderDetail` component at route `/orders/:id`
    - Fetch order by id, display all fields: id, customerName, deliveryAddress, items with quantities and prices, status (StatusBadge), total, createdAt, updatedAt
    - Add "Avanzar Estado" button (disabled if status is `entregado`)
    - On status advance, call `updateOrderStatus` and refresh the view
    - Show error message on failure
    - _Requirements: 7.3, 7.5, 7.6_

- [x] 9. Final checkpoint - Full system integration
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The backend uses TypeScript throughout with strict typing
- DynamoDB operations use a 5-second timeout for resilience
- Frontend uses a 10-second timeout on API calls with AbortController

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.7"] },
    { "id": 1, "tasks": ["1.3", "1.4", "1.5", "1.6"] },
    { "id": 2, "tasks": ["2.1", "2.4", "2.5", "2.7", "2.9"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.6", "2.8", "2.10"] },
    { "id": 4, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["5.2", "5.3"] },
    { "id": 7, "tasks": ["7.1", "7.2"] },
    { "id": 8, "tasks": ["8.1"] },
    { "id": 9, "tasks": ["8.2", "8.3", "8.4", "8.5"] }
  ]
}
```
