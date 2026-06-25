# Requirements Document

## Introduction

Sistema de gestión de pedidos para un negocio de delivery. Permite crear, consultar, actualizar y dar seguimiento a pedidos a través de un ciclo de vida lineal de estados. Incluye un dashboard con métricas del día para visibilidad operativa en tiempo real.

## Glossary

- **Sistema**: La aplicación completa de gestión de pedidos (backend API + frontend SPA)
- **API**: El servicio backend expuesto a través de AWS API Gateway que procesa solicitudes HTTP
- **Dashboard**: Vista principal del frontend que muestra métricas agregadas del día actual
- **Pedido**: Entidad que representa una solicitud de entrega con datos del cliente, items y dirección
- **Item**: Producto individual dentro de un pedido, con cantidad y precio unitario
- **Estado**: Fase actual del pedido en su ciclo de vida (pendiente, confirmado, en_camino, entregado)
- **Transición**: Cambio de un estado al siguiente en la secuencia lineal definida
- **Métricas_del_Día**: Conjunto de indicadores calculados sobre los pedidos creados en la fecha actual

## Requirements

### Requirement 1: Crear Pedido

**User Story:** Como operador del negocio, quiero crear un nuevo pedido con los datos del cliente y sus items, para registrar una solicitud de entrega.

#### Acceptance Criteria

1. WHEN el operador envía una solicitud de creación con nombre del cliente, dirección de entrega y al menos un Item, THE API SHALL crear un nuevo Pedido con Estado "pendiente" y retornar el Pedido completo con un identificador único generado
2. WHEN el operador envía una solicitud de creación sin nombre del cliente, THE API SHALL retornar un error de validación indicando que el campo nombre del cliente es obligatorio
3. WHEN el operador envía una solicitud de creación sin dirección de entrega, THE API SHALL retornar un error de validación indicando que el campo dirección de entrega es obligatorio
4. WHEN el operador envía una solicitud de creación con una lista de items vacía, THE API SHALL retornar un error de validación indicando que se requiere al menos un Item
5. WHEN el operador envía una solicitud de creación con un Item cuya cantidad es menor o igual a cero, THE API SHALL retornar un error de validación indicando que la cantidad debe ser mayor a cero
6. WHEN el operador envía una solicitud de creación con un Item cuyo precio es menor a cero, THE API SHALL retornar un error de validación indicando que el precio debe ser mayor o igual a cero

### Requirement 2: Listar Pedidos

**User Story:** Como operador del negocio, quiero ver la lista de todos los pedidos, para tener visibilidad del volumen de trabajo.

#### Acceptance Criteria

1. WHEN el operador solicita la lista de pedidos, THE API SHALL retornar los Pedidos existentes ordenados por fecha de creación descendente, con un máximo de 50 pedidos por respuesta
2. IF no existen pedidos registrados, THEN THE API SHALL retornar una lista vacía con código de respuesta exitoso
3. THE API SHALL incluir en cada Pedido de la lista: identificador, nombre del cliente, Estado actual, dirección de entrega y fecha de creación en formato ISO 8601
4. IF el servicio de base de datos no está disponible al consultar los pedidos, THEN THE API SHALL retornar una respuesta de error indicando que el servicio no está disponible, en un tiempo máximo de 5 segundos

### Requirement 3: Ver Detalle de Pedido

**User Story:** Como operador del negocio, quiero ver el detalle completo de un pedido específico, para conocer toda la información asociada.

#### Acceptance Criteria

1. WHEN el operador solicita el detalle de un Pedido existente por su identificador, THE API SHALL retornar el Pedido completo incluyendo: identificador, nombre del cliente, dirección de entrega, lista de Items con cantidad y precio unitario, Estado actual, fecha de creación y total calculado
2. IF el operador solicita el detalle de un Pedido con un identificador que no existe en el sistema, THEN THE API SHALL retornar un error indicando que el Pedido no fue encontrado
3. THE API SHALL calcular el total del Pedido como la suma de (cantidad × precio unitario) de todos los Items, redondeado a 2 decimales
4. IF el operador solicita el detalle de un Pedido con un identificador en formato inválido, THEN THE API SHALL retornar un error indicando que el identificador proporcionado no es válido

### Requirement 4: Actualizar Estado del Pedido

**User Story:** Como operador del negocio, quiero actualizar el estado de un pedido siguiendo el flujo definido, para reflejar el progreso de la entrega.

#### Acceptance Criteria

1. WHEN el operador solicita avanzar el Estado de un Pedido, THE API SHALL realizar la Transición al siguiente Estado en la secuencia: pendiente → confirmado → en_camino → entregado
2. IF el operador solicita avanzar el Estado de un Pedido que ya se encuentra en Estado "entregado", THEN THE API SHALL retornar una respuesta con indicador de fallo y un mensaje de error indicando que el Pedido ya alcanzó su estado final
3. IF el operador solicita avanzar el Estado de un Pedido con un identificador que no existe en el sistema, THEN THE API SHALL retornar una respuesta con indicador de fallo y un mensaje de error indicando que el Pedido no fue encontrado
4. WHEN la Transición de Estado se realiza exitosamente, THE API SHALL retornar el Pedido actualizado incluyendo el identificador, el nuevo Estado y la fecha de la última Transición
5. THE API SHALL registrar la fecha y hora en formato ISO 8601 (UTC) de cada Transición de Estado en el Pedido

### Requirement 5: Dashboard de Métricas del Día

**User Story:** Como operador del negocio, quiero ver un resumen con las métricas del día actual, para conocer el estado general de las operaciones.

#### Acceptance Criteria

1. WHEN el operador solicita las Métricas_del_Día, THE API SHALL retornar el total de pedidos creados en la fecha actual definida como el día calendario en zona horaria UTC (00:00:00 a 23:59:59 UTC)
2. WHEN el operador solicita las Métricas_del_Día, THE API SHALL retornar el desglose de pedidos por cada Estado (pendiente, confirmado, en_camino, entregado) indicando la cantidad correspondiente a cada uno, incluyendo valor cero para estados sin pedidos
3. WHEN el operador solicita las Métricas_del_Día, THE API SHALL retornar los ingresos totales del día calculados como la suma del campo total de todos los Pedidos creados en la fecha actual, expresados con 2 decimales de precisión
4. IF no existen pedidos creados en la fecha actual, THEN THE API SHALL retornar el total de pedidos en cero, el desglose de todos los estados en cero y los ingresos totales en cero, sin indicar error
5. IF la API no puede calcular las métricas por indisponibilidad del servicio de datos, THEN THE API SHALL retornar una respuesta de error indicando que las métricas no están disponibles temporalmente

### Requirement 6: Formato de Respuesta de la API

**User Story:** Como desarrollador frontend, quiero que la API responda siempre con un formato consistente, para simplificar el manejo de respuestas en el cliente.

#### Acceptance Criteria

1. THE API SHALL retornar todas las respuestas exitosas con Content-Type `application/json` y el formato: `{ success: true, data: <resultado> }`, donde `data` contiene el recurso o colección solicitada, o `null` cuando la operación no produce un valor de retorno
2. THE API SHALL retornar todas las respuestas de error con Content-Type `application/json` y el formato: `{ success: false, error: <mensaje> }`, donde `error` es una cadena de máximo 500 caracteres que identifica la causa del fallo
3. IF ocurre un error inesperado durante el procesamiento de una solicitud, THEN THE API SHALL retornar una respuesta de error con código HTTP 500 y un mensaje que no incluya stack traces, nombres de tablas de base de datos, rutas internas del servidor ni credenciales
4. THE API SHALL retornar códigos HTTP en el rango 2xx cuando `success` es `true`, y códigos HTTP en el rango 4xx o 5xx cuando `success` es `false`

### Requirement 7: Interfaz de Usuario

**User Story:** Como operador del negocio, quiero una interfaz web para gestionar pedidos y ver métricas, para operar el negocio sin necesidad de herramientas técnicas.

#### Acceptance Criteria

1. THE Dashboard SHALL mostrar las Métricas_del_Día (desde las 00:00:00 hasta las 23:59:59 hora local del día actual) al cargar la vista principal: total de pedidos, desglose por Estado e ingresos totales
2. WHEN el operador accede a la vista de pedidos, THE Sistema SHALL mostrar la lista de Pedidos ordenados del más reciente al más antiguo, paginada con un máximo de 50 pedidos por página, incluyendo para cada uno su Estado actual
3. WHEN el operador selecciona un Pedido de la lista, THE Sistema SHALL mostrar el detalle del Pedido incluyendo: identificador, nombre del cliente, lista de ítems con cantidades y precios, Estado actual, total, y fechas de creación y última actualización
4. WHEN el operador completa el formulario de creación y lo envía con todos los campos obligatorios válidos, THE Sistema SHALL crear el Pedido y actualizar la lista
5. WHEN el operador solicita avanzar el Estado de un Pedido desde el detalle, THE Sistema SHALL actualizar el Estado y reflejar el cambio en la interfaz
6. IF la creación de un Pedido o la transición de Estado falla, THEN THE Sistema SHALL mostrar un mensaje de error indicando la causa del fallo sin perder los datos ingresados por el operador
7. IF el operador envía el formulario de creación con campos obligatorios vacíos o datos inválidos, THEN THE Sistema SHALL indicar cuáles campos requieren corrección sin enviar la solicitud al servidor
