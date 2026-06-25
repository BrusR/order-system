# Design Document: Order Management

## Overview

Sistema de gestión de pedidos para un negocio de delivery implementado como una aplicación serverless full-stack. El backend expone una REST API a través de API Gateway + Lambda que gestiona el ciclo de vida completo de pedidos (CRUD + transiciones de estado + métricas). El frontend es una SPA React que consume la API y presenta dashboards operativos, listados y formularios.

### Decisiones de Diseño Clave

1. **Single-table DynamoDB**: Un solo table con PK=`ORDER#{id}` y SK=`METADATA` para almacenar pedidos. Se usa un GSI con PK=fecha de creación para soportar queries por día (métricas) y ordenamiento por fecha.
2. **Estado como máquina lineal**: Las transiciones siguen una secuencia estricta `pendiente → confirmado → en_camino → entregado` sin saltos ni retrocesos. Esto simplifica la lógica y evita estados inconsistentes.
3. **Total calculado en lectura**: El total del pedido se calcula al momento de la consulta como `Σ(cantidad × precio)` de los items. Se almacena también un campo `total` precalculado al crear el pedido para eficiencia en métricas.
4. **Lambdas individuales**: Una función Lambda por operación (create, list, getById, updateStatus, metrics) siguiendo el principio de responsabilidad única.
5. **Formato de respuesta unificado**: Todas las respuestas siguen `{ success: boolean, data?: T, error?: string }` para consistencia en el consumo desde el frontend.
6. **Client-side routing**: Navegación fluida con `react-router-dom` v6. CloudFront configurado con custom error response (403/404 → `/index.html` con status 200) para soportar deep linking y refresh en cualquier ruta.

## Architecture

```mermaid
graph TB
    subgraph Frontend["Frontend (S3 + CloudFront)"]
        SPA[React SPA]
    end

    subgraph API["API Gateway (HTTP API)"]
        POST_ORDER[POST /orders]
        GET_ORDERS[GET /orders]
        GET_ORDER[GET /orders/:id]
        PATCH_STATUS[PATCH /orders/:id/status]
        GET_METRICS[GET /metrics/today]
    end

    subgraph Lambda["Lambda Functions"]
        CREATE[createOrder]
        LIST[listOrders]
        DETAIL[getOrder]
        STATUS[updateOrderStatus]
        METRICS[getDailyMetrics]
    end

    subgraph Database["DynamoDB"]
        TABLE[(OrdersTable)]
    end

    SPA --> POST_ORDER
    SPA --> GET_ORDERS
    SPA --> GET_ORDER
    SPA --> PATCH_STATUS
    SPA --> GET_METRICS

    POST_ORDER --> CREATE
    GET_ORDERS --> LIST
    GET_ORDER --> DETAIL
    PATCH_STATUS --> STATUS
    GET_METRICS --> METRICS

    CREATE --> TABLE
    LIST --> TABLE
    DETAIL --> TABLE
    STATUS --> TABLE
    METRICS --> TABLE
```

### Flujo de Datos

1. El frontend envía solicitudes HTTP a API Gateway.
2. API Gateway rutea al Lambda correspondiente.
3. El Lambda valida input, ejecuta lógica de negocio, interactúa con DynamoDB.
4. El Lambda retorna la respuesta en formato unificado.
5. El frontend renderiza la respuesta o muestra errores.

### Flujo de Transición de Estado

```mermaid
stateDiagram-v2
    [*] --> pendiente: Crear pedido
    pendiente --> confirmado: Avanzar estado
    confirmado --> en_camino: Avanzar estado
    en_camino --> entregado: Avanzar estado
    entregado --> [*]: Estado final
```

## Components and Interfaces

### Backend Components

#### Lambda Handlers

| Handler | Ruta | Método | Descripción |
|---------|------|--------|-------------|
| `createOrder` | `/orders` | POST | Crea un nuevo pedido |
| `listOrders` | `/orders` | GET | Lista pedidos paginados |
| `getOrder` | `/orders/{id}` | GET | Obtiene detalle de un pedido |
| `updateOrderStatus` | `/orders/{id}/status` | PATCH | Avanza el estado del pedido |
| `getDailyMetrics` | `/metrics/today` | GET | Retorna métricas del día |

#### Shared Libraries (`packages/backend/src/lib/`)

| Módulo | Responsabilidad |
|--------|----------------|
| `dynamodb.ts` | Cliente DynamoDB y helpers de operaciones |
| `validation.ts` | Funciones de validación de input |
| `response.ts` | Builders de respuesta unificada |
| `orderStateMachine.ts` | Lógica de transición de estados |

### Frontend Components

#### Routing (`react-router-dom` v6, client-side)

| Ruta | Componente | Descripción |
|------|-----------|-------------|
| `/` | `Dashboard` | Vista principal con métricas del día |
| `/orders` | `OrderList` | Lista paginada de pedidos |
| `/orders/new` | `CreateOrderForm` | Formulario de creación de pedido |
| `/orders/:id` | `OrderDetail` | Detalle completo de un pedido |

#### Layout y Navegación

| Componente | Descripción |
|------------|-------------|
| `AppLayout` | Layout raíz con sidebar/navbar y `<Outlet />` para las rutas hijas |
| `NavBar` | Barra de navegación con links a Dashboard (`/`) y Pedidos (`/orders`) |

La navegación entre vistas usa `<Link>` y `useNavigate()` de react-router para transiciones client-side sin reload. CloudFront se configura con fallback a `index.html` para soportar rutas directas (deep linking).

#### Vistas (Pages)

| Componente | Descripción |
|------------|-------------|
| `Dashboard` | Vista principal con métricas del día |
| `OrderList` | Lista paginada de pedidos con link a detalle y botón "Nuevo Pedido" |
| `OrderDetail` | Detalle completo de un pedido con botón para avanzar estado |
| `CreateOrderForm` | Formulario de creación, redirige a `/orders/:id` tras éxito |

#### Componentes Compartidos

| Componente | Descripción |
|------------|-------------|
| `StatusBadge` | Indicador visual del estado actual (color por estado) |
| `MetricsCard` | Tarjeta de métrica individual |
| `LoadingSpinner` | Indicador de carga durante peticiones |
| `ErrorMessage` | Componente reutilizable para mostrar errores |

#### API Client (`packages/frontend/src/lib/`)

| Módulo | Responsabilidad |
|--------|----------------|
| `apiClient.ts` | Wrapper de fetch con manejo de errores |
| `orderApi.ts` | Funciones tipadas para cada endpoint |

### API Interfaces

#### POST /orders - Request Body

```typescript
interface CreateOrderRequest {
  customerName: string;       // Nombre del cliente (obligatorio, no vacío)
  deliveryAddress: string;    // Dirección de entrega (obligatorio, no vacío)
  items: OrderItem[];         // Lista de items (mínimo 1)
}

interface OrderItem {
  description: string;        // Descripción del producto
  quantity: number;           // Cantidad (> 0, entero)
  unitPrice: number;          // Precio unitario (>= 0, número)
}
```

#### GET /orders - Response

```typescript
interface ListOrdersResponse {
  success: true;
  data: OrderSummary[];
}

interface OrderSummary {
  id: string;
  customerName: string;
  status: OrderStatus;
  deliveryAddress: string;
  createdAt: string;          // ISO 8601
}
```

#### GET /orders/{id} - Response

```typescript
interface GetOrderResponse {
  success: true;
  data: OrderDetail;
}

interface OrderDetail {
  id: string;
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;              // Calculado: Σ(quantity × unitPrice), 2 decimales
  createdAt: string;          // ISO 8601
  updatedAt: string;          // ISO 8601
}
```

#### PATCH /orders/{id}/status - Response

```typescript
interface UpdateStatusResponse {
  success: true;
  data: {
    id: string;
    status: OrderStatus;
    updatedAt: string;        // ISO 8601
  };
}
```

#### GET /metrics/today - Response

```typescript
interface DailyMetricsResponse {
  success: true;
  data: {
    totalOrders: number;
    byStatus: {
      pendiente: number;
      confirmado: number;
      en_camino: number;
      entregado: number;
    };
    totalRevenue: number;     // 2 decimales
  };
}
```

#### Error Response (todos los endpoints)

```typescript
interface ErrorResponse {
  success: false;
  error: string;              // Máximo 500 caracteres
}
```

## Data Models

### DynamoDB Table Design

**Table Name**: `OrdersTable`

| Atributo | Tipo | Descripción |
|----------|------|-------------|
| PK | String | `ORDER#{uuid}` |
| SK | String | `METADATA` |
| id | String | UUID v4 del pedido |
| customerName | String | Nombre del cliente |
| deliveryAddress | String | Dirección de entrega |
| items | List | Array de items `[{description, quantity, unitPrice}]` |
| status | String | Estado actual: `pendiente\|confirmado\|en_camino\|entregado` |
| total | Number | Total precalculado (2 decimales) |
| createdAt | String | Fecha de creación ISO 8601 UTC |
| updatedAt | String | Fecha de última actualización ISO 8601 UTC |
| createdDate | String | Fecha `YYYY-MM-DD` UTC para el GSI |

### Global Secondary Index (GSI)

**GSI Name**: `CreatedDateIndex`

| Atributo | Rol | Descripción |
|----------|-----|-------------|
| createdDate | PK | Fecha `YYYY-MM-DD` para filtrado por día |
| createdAt | SK | Timestamp completo para ordenamiento descendente |

Este GSI permite:
- **Métricas del día**: Query por `createdDate = today` para obtener todos los pedidos del día.
- **Listado ordenado**: Query con `ScanIndexForward: false` para obtener pedidos del más reciente al más antiguo.

### TypeScript Types (`packages/backend/src/types/`)

```typescript
// order.ts
export type OrderStatus = 'pendiente' | 'confirmado' | 'en_camino' | 'entregado';

export interface OrderItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  createdAt: string;
  updatedAt: string;
  createdDate: string;
}

export const STATUS_SEQUENCE: OrderStatus[] = [
  'pendiente',
  'confirmado', 
  'en_camino',
  'entregado'
];
```

### Order State Machine Logic

```typescript
// orderStateMachine.ts
export function getNextStatus(current: OrderStatus): OrderStatus | null {
  const currentIndex = STATUS_SEQUENCE.indexOf(current);
  if (currentIndex === -1 || currentIndex === STATUS_SEQUENCE.length - 1) {
    return null; // Estado inválido o ya es final
  }
  return STATUS_SEQUENCE[currentIndex + 1];
}

export function canAdvance(current: OrderStatus): boolean {
  return getNextStatus(current) !== null;
}
```

### Cálculo de Total

```typescript
export function calculateTotal(items: OrderItem[]): number {
  const sum = items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
  return Math.round(sum * 100) / 100; // Redondear a 2 decimales
}
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid order creation preserves data with initial status

*For any* valid `CreateOrderRequest` (non-empty customerName, non-empty deliveryAddress, and at least one item with quantity > 0 and unitPrice >= 0), creating an order SHALL produce an order with status `"pendiente"`, a valid UUID as id, the same customerName, deliveryAddress, and items as the input, and a total equal to `Σ(quantity × unitPrice)` rounded to 2 decimals.

**Validates: Requirements 1.1**

### Property 2: Invalid items are rejected by validation

*For any* `CreateOrderRequest` containing at least one item where `quantity <= 0` OR `unitPrice < 0`, the validation function SHALL return an error and no order SHALL be created.

**Validates: Requirements 1.5, 1.6**

### Property 3: Total calculation is sum of quantity × unitPrice rounded to 2 decimals

*For any* list of `OrderItem` objects, `calculateTotal(items)` SHALL equal `Math.round(Σ(item.quantity × item.unitPrice) * 100) / 100`. This property verifies floating-point correctness across edge cases (very small prices, large quantities, many items).

**Validates: Requirements 3.3**

### Property 4: State machine transitions follow linear sequence

*For any* order with status `s` where `s ∈ {pendiente, confirmado, en_camino}`, advancing the state SHALL produce the next status in the sequence `[pendiente, confirmado, en_camino, entregado]`. For any order with status `"entregado"`, advancing SHALL return an error. The transition is deterministic: `getNextStatus(s)` always returns the same result for the same input.

**Validates: Requirements 4.1, 4.2**

### Property 5: List orders returns sorted, bounded, complete results

*For any* set of N orders in the database, listing orders SHALL return at most 50 orders, sorted by `createdAt` descending (most recent first), and each order in the response SHALL contain `id`, `customerName`, `status`, `deliveryAddress`, and `createdAt` in ISO 8601 format.

**Validates: Requirements 2.1, 2.3**

### Property 6: Daily metrics correctly aggregate today's orders

*For any* set of orders where some have `createdDate = today` and others have different dates: (a) `totalOrders` SHALL equal the count of today's orders only, (b) the sum of all values in `byStatus` SHALL equal `totalOrders`, (c) each status count in `byStatus` SHALL equal the actual count of today's orders with that status, and (d) `totalRevenue` SHALL equal the sum of `total` fields of today's orders rounded to 2 decimals.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 7: Response format consistency

*For any* API call to any endpoint, if the operation succeeds, the response SHALL have shape `{ success: true, data: <T> }` with HTTP status in range 200-299. If the operation fails, the response SHALL have shape `{ success: false, error: <string> }` with `error.length <= 500` and HTTP status in range 400-599.

**Validates: Requirements 6.1, 6.2, 6.4**

## Error Handling

### Backend Error Strategy

Todos los handlers siguen el mismo patrón de manejo de errores:

```typescript
export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    // Validación de input
    // Lógica de negocio
    // Respuesta exitosa
    return response(200, { success: true, data: result });
  } catch (error) {
    if (error instanceof ValidationError) {
      return response(400, { success: false, error: error.message });
    }
    if (error instanceof NotFoundError) {
      return response(404, { success: false, error: error.message });
    }
    if (error instanceof StateTransitionError) {
      return response(409, { success: false, error: error.message });
    }
    // Error inesperado - log completo pero respuesta genérica
    console.error('Unexpected error:', error);
    return response(500, { 
      success: false, 
      error: 'Error interno del servidor' 
    });
  }
};
```

### Custom Error Classes

| Error | HTTP Code | Uso |
|-------|-----------|-----|
| `ValidationError` | 400 | Datos de entrada inválidos |
| `NotFoundError` | 404 | Pedido no encontrado |
| `StateTransitionError` | 409 | Transición de estado no permitida |
| `ServiceUnavailableError` | 503 | DynamoDB no disponible |

### Frontend Error Handling

- **Errores de red**: Mostrar mensaje genérico "No se pudo conectar con el servidor"
- **Errores de validación (400)**: Mostrar el mensaje de `error` al usuario
- **Errores de negocio (404, 409)**: Mostrar el mensaje específico del error
- **Errores de servidor (500, 503)**: Mostrar "Error temporal, intente nuevamente"
- **Preservación de datos**: En formularios, nunca limpiar inputs del usuario al recibir un error

### Timeout y Resiliencia

- DynamoDB operations: timeout de 5 segundos configurado en el SDK client
- API Gateway: timeout de 29 segundos (máximo permitido)
- Frontend: timeout de 10 segundos en fetch con AbortController

## Testing Strategy

### Backend Testing (Jest)

#### Unit Tests (`packages/backend/tests/handlers/`)

- **createOrder.test.ts**: Validación de inputs, creación exitosa, manejo de errores
- **listOrders.test.ts**: Listado con datos, listado vacío, error de DB
- **getOrder.test.ts**: Detalle existente, no encontrado, ID inválido
- **updateOrderStatus.test.ts**: Transiciones válidas, estado final, no encontrado
- **getDailyMetrics.test.ts**: Métricas con datos, sin datos, error de DB

#### Unit Tests para librerías compartidas

- **validation.test.ts**: Validación de campos requeridos y formatos
- **orderStateMachine.test.ts**: Transiciones de estado
- **response.test.ts**: Builders de respuesta

#### Property-Based Tests (fast-check)

La librería `fast-check` se usa para implementar las propiedades de correctitud.

Configuración mínima: **100 iteraciones** por propiedad.

Cada test debe incluir un tag comentario con el formato:
```
// Feature: order-management, Property {N}: {título}
```

**Tests de propiedad a implementar:**

1. **Property 1** - Creación preserva datos: Generar `CreateOrderRequest` aleatorios válidos, verificar que el output mantiene los datos y tiene status `pendiente`.
2. **Property 2** - Items inválidos rechazados: Generar items con `quantity <= 0` o `unitPrice < 0`, verificar rechazo.
3. **Property 3** - Cálculo de total: Generar listas de items aleatorias, verificar que `calculateTotal` produce el resultado correcto.
4. **Property 4** - Máquina de estados: Para cada estado no-final, verificar que `getNextStatus` retorna el siguiente correcto. Para `entregado`, retorna null.
5. **Property 5** - Listado ordenado y acotado: Generar conjuntos aleatorios de pedidos, verificar que el resultado está ordenado desc y tiene max 50 elementos.
6. **Property 6** - Métricas del día: Generar pedidos con fechas variadas, verificar que las métricas solo cuentan los de hoy y los totales son correctos.
7. **Property 7** - Formato de respuesta: Para cualquier respuesta de handler, verificar que sigue el formato `{success, data/error}` con HTTP code consistente.

#### Integration Tests

- Tests con DynamoDB mocks (aws-sdk-client-mock) para verificar operaciones de lectura/escritura
- Tests de timeout con delays simulados

### Frontend Testing

- **Component tests** (React Testing Library): Renderizado de Dashboard, OrderList, OrderDetail, CreateOrderForm
- **Integration tests**: Flujos completos con mocked API responses
- **Validation tests**: Verificar que la validación client-side previene envíos inválidos

### Test Structure

```
packages/backend/
  tests/
    handlers/
      createOrder.test.ts
      listOrders.test.ts
      getOrder.test.ts
      updateOrderStatus.test.ts
      getDailyMetrics.test.ts
    lib/
      validation.test.ts
      orderStateMachine.test.ts
      response.test.ts
    properties/
      orderCreation.property.test.ts
      totalCalculation.property.test.ts
      stateMachine.property.test.ts
      listOrders.property.test.ts
      dailyMetrics.property.test.ts
      responseFormat.property.test.ts
```
