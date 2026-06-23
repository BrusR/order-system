# Implementation Plan: Order Management

## Overview

Implementación de un sistema de gestión de pedidos para delivery con arquitectura serverless (AWS Lambda + API Gateway + DynamoDB). El plan sigue un enfoque incremental: primero tipos y utilidades compartidas, luego handlers individuales, frontend, e infraestructura CDK. Cada paso construye sobre el anterior sin código huérfano.

## Tasks

- [x] 1. Set up project structure, types, and shared libraries
  - [x] 1.1 Create TypeScript types and interfaces
    - Create `packages/backend/src/types/order.ts` with all types: `OrderStatus`, `OrderItem`, `Order`, `OrderSummary`, `DailyMetrics`, `CreateOrderRequest`, `UpdateStatusRequest`, `OrderRecord`
    - Include DynamoDB record structure with PK/SK/GSI fields
    - _Requirements: 1.1, 1.3, 2.2, 3.1, 5.1, 5.2, 5.3_

  - [x] 1.2 Implement response builder utility
    - Create `packages/backend/src/lib/response.ts` with `successResponse` and `errorResponse` functions
    - Success format: `{ success: true, data }` with configurable status code (200/201)
    - Error format: `{ success: false, error: message }` with Content-Type `application/json`
    - Truncate error messages to 255 characters, strip stack traces
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 1.3 Implement custom error classes
    - Create `packages/backend/src/lib/errors.ts` with `ValidationError`, `NotFoundError`, `InvalidTransitionError`
    - Each error class includes descriptive messages without internal service names
    - _Requirements: 6.2, 6.3_

  - [x] 1.4 Implement order total calculator
    - Create `packages/backend/src/lib/calculator.ts` with `calculateOrderTotal` function
    - Sum of (quantity × unitPrice) for each item, rounded to 2 decimal places
    - _Requirements: 1.4_

  - [x] 1.5 Implement validation library
    - Create `packages/backend/src/lib/validation.ts` with `validateCreateOrderInput`, `validateOrderId`, `validateStatusTransition`
    - customerName: non-empty, non-whitespace-only, 1-200 chars
    - deliveryAddress: non-empty, non-whitespace-only, 1-500 chars
    - items: array 1-100 elements, each with productName (non-empty, max 200), quantity (integer 1-10000), unitPrice (0.00-999999.99)
    - State transitions: only pendiente→confirmado→en_camino→entregado
    - Return `{ valid: boolean, errors: string[] }` with field-specific error messages
    - _Requirements: 1.5, 1.6, 1.8, 4.1, 4.3, 4.4, 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 2. Checkpoint - Core libraries validated
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 3. Implement backend handlers
  - [x] 3.1 Implement createOrder handler
    - Create `packages/backend/src/handlers/createOrder.ts`
    - Parse request body, validate input, generate ULID, calculate total, store in DynamoDB
    - Write main item (PK=ORDER#id, SK=METADATA) with GSI1 and GSI2 attributes
    - Return 201 with created order in success response format
    - Handle validation errors (400), DynamoDB errors (500)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 6.1_

  - [x] 3.2 Implement listOrders handler
    - Create `packages/backend/src/handlers/listOrders.ts`
    - Query GSI1 (GSI1PK=ALL_ORDERS) with ScanIndexForward=false for DESC order
    - Limit to 50 results
    - Map to OrderSummary (id, customerName, status, total, createdAt)
    - Return 200 with list or empty array
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.1_

  - [x] 3.3 Implement getOrder handler
    - Create `packages/backend/src/handlers/getOrder.ts`
    - Extract ID from path parameters, validate format
    - Fetch from DynamoDB (PK=ORDER#id, SK=METADATA)
    - Return full order or 404 if not found, 400 if invalid ID format
    - _Requirements: 3.1, 3.2, 3.3, 6.1_

  - [x] 3.4 Implement updateOrderStatus handler
    - Create `packages/backend/src/handlers/updateOrderStatus.ts`
    - Extract ID and target status from request
    - Fetch current order, validate state transition
    - Update status in DynamoDB with condition expression
    - Return updated order info or appropriate error (400 invalid transition, 404 not found)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 6.1_

  - [x] 3.5 Implement getDailyMetrics handler
    - Create `packages/backend/src/handlers/getDailyMetrics.ts`
    - Determine today's date (UTC), query GSI2 (GSI2PK=DATE#YYYY-MM-DD)
    - Aggregate: totalOrders (count), ordersByStatus (count per status), totalRevenue (sum of totals, 2 decimals)
    - Return metrics or zeros if no orders today
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1_

- [x] 4. Checkpoint - Backend handlers validated
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement frontend API client and components
  - [x] 5.1 Create frontend API client
    - Create `packages/frontend/src/lib/api.ts`
    - Implement `createOrder`, `listOrders`, `getOrder`, `updateOrderStatus`, `getDailyMetrics`
    - Type-safe with proper error handling, base URL configurable via env variable
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1_

  - [x] 5.2 Create shared UI components
    - Create `packages/frontend/src/components/StatusBadge.tsx` — colored badge per status (pendiente, confirmado, en_camino, entregado)
    - Use Tailwind CSS for styling with appropriate colors per status
    - _Requirements: 4.1_

  - [x] 5.3 Implement OrderList component and page
    - Create `packages/frontend/src/components/OrderList.tsx` — table displaying orders with id, customerName, status, total, createdAt
    - Create `packages/frontend/src/app/orders/page.tsx` — page that fetches and renders the order list
    - Include loading and error states
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 5.4 Implement OrderForm component and page
    - Create `packages/frontend/src/components/OrderForm.tsx` — form for customerName, deliveryAddress, dynamic items list
    - Create `packages/frontend/src/app/orders/new/page.tsx` — page wrapping the form
    - Client-side validation matching backend rules, submit calls createOrder API
    - _Requirements: 1.1, 1.3, 1.5, 1.6, 1.8, 7.1, 7.2, 7.3, 7.4_

  - [x] 5.5 Implement OrderDetail component and page
    - Create `packages/frontend/src/components/OrderDetail.tsx` — shows full order info with items table
    - Create `packages/frontend/src/app/orders/[id]/page.tsx` — fetches order by ID from route param
    - Include status update button that calls updateOrderStatus with next valid state
    - _Requirements: 3.1, 4.1, 4.2_

  - [x] 5.6 Implement MetricsDashboard component and dashboard page
    - Create `packages/frontend/src/components/MetricsDashboard.tsx` — displays totalOrders, ordersByStatus breakdown, totalRevenue
    - Create `packages/frontend/src/app/page.tsx` — main dashboard page
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 6. Checkpoint - Frontend implementation complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement AWS CDK infrastructure
  - [x] 7.1 Create CDK stack with DynamoDB table
    - Create `packages/infra/lib/order-management-stack.ts`
    - Define DynamoDB table with PK (ORDER#id), SK (METADATA)
    - Add GSI1 (GSI1PK, GSI1SK) for listing orders by date
    - Add GSI2 (GSI2PK, GSI2SK) for daily metrics queries
    - Set billing mode to PAY_PER_REQUEST
    - _Requirements: 1.1, 2.1, 5.1_

  - [x] 7.2 Add Lambda functions and API Gateway
    - Define 5 Lambda functions (createOrder, listOrders, getOrder, updateOrderStatus, getDailyMetrics)
    - Create HTTP API Gateway with routes: POST /orders, GET /orders, GET /orders/{id}, PATCH /orders/{id}/status, GET /metrics/daily
    - Grant DynamoDB read/write permissions to Lambda functions
    - Configure environment variable for table name
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1_

  - [x] 7.3 Create CDK app entry point
    - Create `packages/infra/bin/app.ts` as CDK app entry point
    - Instantiate the OrderManagement stack
    - _Requirements: 1.1_

- [x] 8. Final checkpoint - Full system integration
  - Ensure all tests pass, ask the user if questions arise.

- [-] 9. (Optional) Write property tests for shared libraries
  - [-] 9.1 Write property tests for calculator (Property 1)
    - **Property 1: Order total calculation**
    - Generate random arrays of valid OrderItems with fast-check
    - Verify result equals sum of (quantity × unitPrice) rounded to 2 decimals
    - Test file: `packages/backend/tests/lib/calculator.test.ts`
    - Minimum 100 iterations
    - **Validates: Requirements 1.4**

  - [-] 9.2 Write property tests for validation (Properties 3, 4, 9)
    - **Property 3: Validation rejects invalid input**
    - **Property 4: Validation accepts valid input**
    - **Property 9: Whitespace-only string rejection**
    - Generate invalid inputs (empty strings, oversized strings, whitespace-only, out-of-range numbers) and verify rejection
    - Generate valid inputs and verify acceptance
    - Generate whitespace-only strings and verify rejection for customerName, deliveryAddress, productName
    - Test file: `packages/backend/tests/lib/validation.test.ts`
    - Minimum 100 iterations per property
    - **Validates: Requirements 1.5, 1.6, 1.8, 7.1, 7.2, 7.3, 7.4, 7.5**

  - [-] 9.3 Write property tests for state transitions (Property 5)
    - **Property 5: State transition enforcement**
    - Test all 16 combinations of (currentStatus, targetStatus)
    - Verify only pendiente→confirmado, confirmado→en_camino, en_camino→entregado are accepted
    - Test file: `packages/backend/tests/lib/stateTransition.test.ts`
    - **Validates: Requirements 4.1, 4.3, 4.4**

  - [-] 9.4 Write property tests for response builder (Property 8)
    - **Property 8: Response format invariant**
    - Generate random data payloads and verify successResponse produces `{ success: true, data }`
    - Generate random error messages and verify errorResponse produces `{ success: false, error }` with max 255 chars
    - Test file: `packages/backend/tests/lib/response.test.ts`
    - **Validates: Requirements 6.1, 6.2, 6.3**

- [-] 10. (Optional) Write unit tests for backend handlers
  - [-] 10.1 Write unit tests for createOrder handler
    - Test file: `packages/backend/tests/handlers/createOrder.test.ts`
    - Test cases: happy path (valid order), missing fields (400), invalid item values (400), DynamoDB error (500)
    - Mock DynamoDB with aws-sdk-client-mock
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.6, 1.8_

  - [-] 10.2 Write unit tests for listOrders handler
    - Test file: `packages/backend/tests/handlers/listOrders.test.ts`
    - Test cases: returns ordered list, empty list, DynamoDB service error
    - Mock DynamoDB with aws-sdk-client-mock
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [-] 10.3 Write unit tests for getOrder handler
    - Test file: `packages/backend/tests/handlers/getOrder.test.ts`
    - Test cases: existing order (200), not found (404), invalid ID format (400)
    - Mock DynamoDB with aws-sdk-client-mock
    - _Requirements: 3.1, 3.2, 3.3_

  - [-] 10.4 Write unit tests for updateOrderStatus handler
    - Test file: `packages/backend/tests/handlers/updateOrderStatus.test.ts`
    - Test cases: each valid transition, each invalid transition (400), already delivered (400), not found (404)
    - Mock DynamoDB with aws-sdk-client-mock
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [-] 10.5 Write unit tests for getDailyMetrics handler
    - Test file: `packages/backend/tests/handlers/getDailyMetrics.test.ts`
    - Test cases: with orders today, no orders today (zeros), DynamoDB error (500)
    - Mock DynamoDB with aws-sdk-client-mock
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [-] 11. (Optional) Write integration property tests
  - [-] 11.1 Write property test for create-retrieve round-trip (Property 2)
    - **Property 2: Create-retrieve round-trip**
    - Generate valid CreateOrderRequest with fast-check, mock create and retrieve
    - Verify retrieved order has identical customerName, deliveryAddress, items, total, and status "pendiente"
    - Test file: `packages/backend/tests/properties/order.properties.test.ts`
    - **Validates: Requirements 1.1, 1.3, 3.1**

  - [-] 11.2 Write property test for list ordering (Property 6)
    - **Property 6: List ordering invariant**
    - Generate N orders with varying createdAt, verify returned in DESC order, max 50
    - Test file: `packages/backend/tests/properties/order.properties.test.ts`
    - **Validates: Requirements 2.1**

  - [-] 11.3 Write property test for daily metrics aggregation (Property 7)
    - **Property 7: Daily metrics aggregation**
    - Generate orders with mixed dates (today and other days), verify aggregation correctness
    - totalOrders = count of today's orders, ordersByStatus matches, totalRevenue = sum of totals (2 decimals)
    - Test file: `packages/backend/tests/properties/order.properties.test.ts`
    - **Validates: Requirements 5.1, 5.2, 5.3**

  - [-] 11.4 Write property test for order ID uniqueness (Property 10)
    - **Property 10: Order ID uniqueness**
    - Create N orders, verify all IDs are distinct strings
    - Test file: `packages/backend/tests/properties/order.properties.test.ts`
    - **Validates: Requirements 1.2**

## Notes

- Tasks 9, 10, and 11 are optional testing tasks marked with `[-]` and will NOT be executed by "Run required tasks"
- To run optional tests, manually change their status from `[-]` to `[ ]`
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- All backend code uses TypeScript with `export const handler` pattern
- DynamoDB mocks use `aws-sdk-client-mock` library
- Property-based tests use `fast-check` library with minimum 100 iterations
- Frontend uses Next.js 14 App Router with TypeScript and Tailwind CSS

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["1.4", "1.5"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5"] },
    { "id": 3, "tasks": ["5.1", "5.2"] },
    { "id": 4, "tasks": ["5.3", "5.4", "5.5", "5.6"] },
    { "id": 5, "tasks": ["7.1"] },
    { "id": 6, "tasks": ["7.2", "7.3"] }
  ]
}
```
