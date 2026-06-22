# Design Document: Order Management

## Overview

Sistema de gestión de pedidos para un negocio de delivery implementado como una API REST serverless. El sistema permite crear, listar, consultar en detalle, y actualizar el estado de pedidos a lo largo de su ciclo de vida (pendiente → confirmado → en_camino → entregado). Incluye un dashboard con métricas agregadas del día actual.

La arquitectura sigue un patrón serverless con AWS Lambda para lógica de negocio, API Gateway como capa HTTP, y DynamoDB como almacenamiento con diseño single-table.

## Architecture

```mermaid
graph TB
    subgraph Frontend
        UI[Next.js App Router]
        APIClient[API Client Layer]
    end

    subgraph API Layer
        APIGW[AWS API Gateway HTTP API]
    end

    subgraph Backend - Lambda Functions
        CreateOrder[createOrder Handler]
        ListOrders[listOrders Handler]
        GetOrder[getOrder Handler]
        UpdateStatus[updateOrderStatus Handler]
        GetMetrics[getDailyMetrics Handler]
    end

    subgraph Data Layer
        DDB[(DynamoDB Single Table)]
    end

    subgraph Shared
        Validator[Validation Library]
        ResponseBuilder[Response Builder]
        Types[TypeScript Types]
    end

    UI --> APIClient
    APIClient --> APIGW
    APIGW --> CreateOrder
    APIGW --> ListOrders
    APIGW --> GetOrder
    APIGW --> UpdateStatus
    APIGW --> GetMetrics

    CreateOrder --> DDB
    ListOrders --> DDB
    GetOrder --> DDB
    UpdateStatus --> DDB
    GetMetrics --> DDB

    CreateOrder --> Validator
    CreateOrder --> ResponseBuilder
    UpdateStatus --> Validator
    GetOrder --> ResponseBuilder
    ListOrders --> ResponseBuilder
    GetMetrics --> ResponseBuilder
```

### API Endpoints

| Método | Ruta | Handler | Descripción |
|--------|------|---------|-------------|
| POST | /orders | createOrder | Crear nuevo pedido |
| GET | /orders | listOrders | Listar pedidos (paginado, max 50) |
| GET | /orders/{id} | getOrder | Detalle de un pedido |
| PATCH | /orders/{id}/status | updateOrderStatus | Actualizar estado |
| GET | /metrics/daily | getDailyMetrics | Métricas del día |

## Components and Interfaces

### Backend Handlers

#### createOrder (`packages/backend/src/handlers/createOrder.ts`)

```typescript
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  // 1. Parse body
  // 2. Validate input (customerName, deliveryAddress, items)
  // 3. Generate unique ID (ULID)
  // 4. Calculate total: sum(quantity * unitPrice) rounded to 2 decimals
  // 5. Store in DynamoDB
  // 6. Return success response with created order
}
```

#### listOrders (`packages/backend/src/handlers/listOrders.ts`)

```typescript
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  // 1. Query DynamoDB for orders sorted by createdAt DESC
  // 2. Limit to 50 results
  // 3. Return list with: id, customerName, status, total, createdAt
}
```

#### getOrder (`packages/backend/src/handlers/getOrder.ts`)

```typescript
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  // 1. Extract order ID from path parameters
  // 2. Validate ID format
  // 3. Fetch from DynamoDB
  // 4. Return full order details or 404
}
```

#### updateOrderStatus (`packages/backend/src/handlers/updateOrderStatus.ts`)

```typescript
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  // 1. Extract order ID and target status from request
  // 2. Fetch current order
  // 3. Validate state transition: pendiente → confirmado → en_camino → entregado
  // 4. Update status in DynamoDB
  // 5. Return updated order info
}
```

#### getDailyMetrics (`packages/backend/src/handlers/getDailyMetrics.ts`)

```typescript
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  // 1. Determine today's date range (UTC 00:00:00 - 23:59:59)
  // 2. Query orders created today using GSI
  // 3. Aggregate: totalOrders, ordersByStatus, totalRevenue
  // 4. Return metrics
}
```

### Shared Libraries

#### Validation (`packages/backend/src/lib/validation.ts`)

```typescript
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateCreateOrderInput(input: unknown): ValidationResult;
export function validateOrderId(id: string): ValidationResult;
export function validateStatusTransition(currentStatus: OrderStatus, targetStatus: OrderStatus): ValidationResult;
```

Reglas de validación:
- `customerName`: string no vacía, sin ser solo espacios, 1-200 caracteres
- `deliveryAddress`: string no vacía, sin ser solo espacios, 1-500 caracteres
- `items`: array con 1-100 elementos
- Cada item: `productName` (string no vacía, max 200 chars), `quantity` (entero 1-10000), `unitPrice` (número 0.00-999999.99)

#### Response Builder (`packages/backend/src/lib/response.ts`)

```typescript
export function successResponse(data: unknown, statusCode?: number): APIGatewayProxyResultV2;
export function errorResponse(message: string, statusCode: number): APIGatewayProxyResultV2;
```

- Éxito: `{ success: true, data }` con Content-Type `application/json`
- Error: `{ success: false, error: message }` con Content-Type `application/json`
- Mensajes de error limitados a 255 caracteres, sin trazas ni nombres internos

#### Order Total Calculator (`packages/backend/src/lib/calculator.ts`)

```typescript
export function calculateOrderTotal(items: OrderItem[]): number;
```

- Suma de (quantity × unitPrice) para cada item
- Resultado redondeado a 2 decimales

### Frontend Components

#### Pages (App Router)

- `packages/frontend/src/app/page.tsx` — Dashboard con métricas
- `packages/frontend/src/app/orders/page.tsx` — Lista de pedidos
- `packages/frontend/src/app/orders/new/page.tsx` — Formulario de creación
- `packages/frontend/src/app/orders/[id]/page.tsx` — Detalle del pedido

#### Components

- `packages/frontend/src/components/OrderList.tsx` — Tabla de pedidos
- `packages/frontend/src/components/OrderForm.tsx` — Formulario de nuevo pedido
- `packages/frontend/src/components/OrderDetail.tsx` — Vista de detalle
- `packages/frontend/src/components/MetricsDashboard.tsx` — Panel de métricas
- `packages/frontend/src/components/StatusBadge.tsx` — Badge visual del estado

#### API Client (`packages/frontend/src/lib/api.ts`)

```typescript
export async function createOrder(data: CreateOrderRequest): Promise<ApiResponse<Order>>;
export async function listOrders(): Promise<ApiResponse<OrderSummary[]>>;
export async function getOrder(id: string): Promise<ApiResponse<Order>>;
export async function updateOrderStatus(id: string, status: OrderStatus): Promise<ApiResponse<OrderStatusUpdate>>;
export async function getDailyMetrics(): Promise<ApiResponse<DailyMetrics>>;
```

## Data Models

### DynamoDB Single-Table Design

| Entity | PK | SK | Attributes |
|--------|----|----|-----------|
| Order | `ORDER#<id>` | `METADATA` | customerName, deliveryAddress, items, status, total, createdAt |
| Date Index | `DATE#<YYYY-MM-DD>` | `ORDER#<id>` | status, total, createdAt |

**GSI1** (para listar por fecha):
- GSI1PK: `ALL_ORDERS`
- GSI1SK: `<createdAt>#<id>` (permite ordenar por fecha descendente)

**GSI2** (para métricas diarias):
- GSI2PK: `DATE#<YYYY-MM-DD>`
- GSI2SK: `ORDER#<id>`

### TypeScript Types (`packages/backend/src/types/order.ts`)

```typescript
export type OrderStatus = 'pendiente' | 'confirmado' | 'en_camino' | 'entregado';

export interface OrderItem {
  productName: string;   // 1-200 chars, non-empty
  quantity: number;      // integer, 1-10000
  unitPrice: number;     // 0.00-999999.99
}

export interface Order {
  id: string;                  // ULID
  customerName: string;        // 1-200 chars, non-whitespace-only
  deliveryAddress: string;     // 1-500 chars, non-whitespace-only
  items: OrderItem[];          // 1-100 items
  status: OrderStatus;
  total: number;               // 2 decimal precision
  createdAt: string;           // ISO 8601
}

export interface OrderSummary {
  id: string;
  customerName: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
}

export interface DailyMetrics {
  totalOrders: number;
  ordersByStatus: Record<OrderStatus, number>;
  totalRevenue: number;        // 2 decimal precision
}

export interface CreateOrderRequest {
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
}

export interface UpdateStatusRequest {
  status: OrderStatus;
}
```

### DynamoDB Record Structure

```typescript
export interface OrderRecord {
  PK: string;              // ORDER#<id>
  SK: string;              // METADATA
  GSI1PK: string;         // ALL_ORDERS
  GSI1SK: string;         // <createdAt>#<id>
  GSI2PK: string;         // DATE#<YYYY-MM-DD>
  GSI2SK: string;         // ORDER#<id>
  id: string;
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  createdAt: string;
}
```

### State Machine

```mermaid
stateDiagram-v2
    [*] --> pendiente: Crear pedido
    pendiente --> confirmado: Confirmar
    confirmado --> en_camino: En camino
    en_camino --> entregado: Entregar
    entregado --> [*]
```

Transiciones válidas (secuencia lineal):
- `pendiente` → `confirmado`
- `confirmado` → `en_camino`
- `en_camino` → `entregado`

Cualquier otra transición es inválida y se rechaza con HTTP 400.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Order total calculation

*For any* list of valid OrderItems (each with quantity between 1-10000 and unitPrice between 0.00-999999.99), the `calculateOrderTotal` function SHALL return a value equal to the sum of (quantity × unitPrice) for each item, rounded to exactly 2 decimal places.

**Validates: Requirements 1.4**

### Property 2: Create-retrieve round-trip

*For any* valid CreateOrderRequest (with valid customerName, deliveryAddress, and items), creating an order and then retrieving it by its returned ID SHALL produce an order with identical customerName, deliveryAddress, items, total, and status "pendiente".

**Validates: Requirements 1.1, 1.3, 3.1**

### Property 3: Validation rejects invalid input

*For any* CreateOrderRequest where at least one field violates validation rules (customerName empty/whitespace-only/over 200 chars, deliveryAddress empty/whitespace-only/over 500 chars, items array empty/over 100, item productName empty/over 200 chars, item quantity outside 1-10000, item unitPrice outside 0.00-999999.99), the validation function SHALL return invalid with at least one error message identifying the violating field.

**Validates: Requirements 1.5, 1.6, 1.8, 7.1, 7.2, 7.3, 7.4, 7.5**

### Property 4: Validation accepts valid input

*For any* CreateOrderRequest where all fields satisfy validation rules (customerName 1-200 chars non-whitespace-only, deliveryAddress 1-500 chars non-whitespace-only, 1-100 items each with valid productName/quantity/unitPrice), the validation function SHALL return valid with no errors.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4**

### Property 5: State transition enforcement

*For any* pair of (currentStatus, targetStatus) from the set of OrderStatus values, the state transition validation SHALL accept the transition if and only if it follows the sequence pendiente→confirmado→en_camino→entregado (i.e., targetStatus is the immediate successor of currentStatus). All other transitions SHALL be rejected.

**Validates: Requirements 4.1, 4.3, 4.4**

### Property 6: List ordering invariant

*For any* set of orders in the database, listing orders SHALL return them in descending order by createdAt (most recent first), and the result set SHALL contain at most 50 entries.

**Validates: Requirements 2.1**

### Property 7: Daily metrics aggregation

*For any* set of orders where some have createdAt within today (UTC 00:00:00-23:59:59) and some outside today, the getDailyMetrics function SHALL return: totalOrders equal to the count of today's orders, ordersByStatus where each status count matches the actual count of today's orders with that status, and totalRevenue equal to the sum of all today's order totals rounded to 2 decimals.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 8: Response format invariant

*For any* successful operation, the response body SHALL have the structure `{ success: true, data: <result> }` with Content-Type `application/json`. *For any* error operation, the response body SHALL have the structure `{ success: false, error: <message> }` where the error message is at most 255 characters and contains no stack traces or internal service names.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 9: Whitespace-only string rejection

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), the validation function SHALL reject it as invalid when used as customerName, deliveryAddress, or item productName.

**Validates: Requirements 7.1, 7.2, 7.3**

### Property 10: Order ID uniqueness

*For any* sequence of N valid order creation requests, all N returned order IDs SHALL be distinct strings.

**Validates: Requirements 1.2**

## Error Handling

### Strategy

Todos los handlers siguen el patrón try/catch con respuesta estructurada:

```typescript
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    // Business logic
    return successResponse(data, statusCode);
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(error.message, 400);
    }
    if (error instanceof NotFoundError) {
      return errorResponse(error.message, 404);
    }
    // Unexpected error - log internally, return generic message
    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
```

### Error Types

| Error | HTTP Code | Descripción |
|-------|-----------|-------------|
| Validation | 400 | Datos de entrada inválidos |
| Not Found | 404 | Pedido no existe |
| Invalid Transition | 400 | Transición de estado no permitida |
| Service Unavailable | 500 | Falla en DynamoDB |
| Internal Error | 500 | Error inesperado |

### Custom Error Classes (`packages/backend/src/lib/errors.ts`)

```typescript
export class ValidationError extends Error {
  constructor(public fields: string[]) {
    super(`Campos inválidos: ${fields.join(', ')}`);
  }
}

export class NotFoundError extends Error {
  constructor(resourceId: string) {
    super(`Pedido ${resourceId} no encontrado`);
  }
}

export class InvalidTransitionError extends Error {
  constructor(currentStatus: string, targetStatus: string, expectedStatus: string) {
    super(`Transición inválida: ${currentStatus} → ${targetStatus}. Estado siguiente válido: ${expectedStatus}`);
  }
}
```

### Error Message Guidelines

- Mensajes descriptivos indicando campos inválidos
- Máximo 255 caracteres
- Sin trazas de pila (stack traces)
- Sin nombres internos de servicios AWS
- Para errores inesperados: "Error interno del servidor" genérico

## Testing Strategy

### Dual Testing Approach

El sistema utiliza un enfoque dual de testing:

1. **Property-Based Tests**: Verifican propiedades universales con 100+ iteraciones de inputs generados aleatoriamente
2. **Unit Tests**: Verifican ejemplos específicos, edge cases, e integración entre componentes

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) para TypeScript/Jest

**Configuración**: Mínimo 100 iteraciones por test de propiedad.

Cada test de propiedad referencia la propiedad del design document con el formato:
```
// Feature: order-management, Property N: <título>
```

**Properties a implementar:**
1. Order total calculation — Generador de items aleatorios, verificar fórmula matemática
2. Create-retrieve round-trip — Generador de pedidos válidos, crear y recuperar
3. Validation rejects invalid input — Generador de inputs inválidos, verificar rechazo
4. Validation accepts valid input — Generador de inputs válidos, verificar aceptación
5. State transition enforcement — Todas las combinaciones de (current, target), verificar regla
6. List ordering invariant — Generar N pedidos, verificar orden descendente y max 50
7. Daily metrics aggregation — Generar pedidos con fechas variadas, verificar conteos
8. Response format invariant — Para cualquier respuesta, verificar estructura
9. Whitespace-only string rejection — Generar strings de whitespace, verificar rechazo
10. Order ID uniqueness — Crear N pedidos, verificar IDs distintos

### Unit Tests (Example-Based)

**Ubicación**: `packages/backend/tests/handlers/`

| Handler | Test File | Casos |
|---------|-----------|-------|
| createOrder | `createOrder.test.ts` | Happy path, cada tipo de validación fallida, DynamoDB error |
| listOrders | `listOrders.test.ts` | Con pedidos, lista vacía, error de servicio |
| getOrder | `getOrder.test.ts` | Pedido existente, 404, ID inválido |
| updateOrderStatus | `updateOrderStatus.test.ts` | Cada transición válida, transiciones inválidas, 404 |
| getDailyMetrics | `getDailyMetrics.test.ts` | Con datos, sin datos del día, error de servicio |

### Mocking Strategy

- DynamoDB: Mock con `aws-sdk-client-mock` para todas las operaciones
- Utilidades compartidas (validation, response builder): testeadas directamente sin mocks
- Calculadora de total: función pura, sin mocks necesarios

### Test Organization

```
packages/backend/tests/
├── handlers/
│   ├── createOrder.test.ts
│   ├── listOrders.test.ts
│   ├── getOrder.test.ts
│   ├── updateOrderStatus.test.ts
│   └── getDailyMetrics.test.ts
├── lib/
│   ├── validation.test.ts        (incluye property tests)
│   ├── calculator.test.ts        (incluye property tests)
│   ├── response.test.ts          (incluye property tests)
│   └── stateTransition.test.ts   (incluye property tests)
└── properties/
    └── order.properties.test.ts  (property tests de integración)
```

