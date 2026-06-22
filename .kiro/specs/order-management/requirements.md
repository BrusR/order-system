# Requirements Document

## Introduction

Sistema de gestión de pedidos para un negocio de delivery. Permite crear, consultar, actualizar y gestionar pedidos a lo largo de su ciclo de vida, desde la recepción hasta la entrega. Incluye un dashboard con métricas del día para monitoreo operativo en tiempo real.

## Glossary

- **Sistema_Pedidos**: Sistema backend que gestiona la lógica de negocio de los pedidos, implementado como funciones AWS Lambda con DynamoDB
- **Dashboard**: Panel de métricas diarias que muestra información agregada sobre los pedidos del día
- **Pedido**: Entidad principal que contiene información del cliente, items con cantidad y precio, dirección de entrega, y un estado actual
- **Item_Pedido**: Línea individual dentro de un pedido, compuesta por nombre del producto, cantidad y precio unitario
- **Estado_Pedido**: Valor que representa la fase actual del pedido en su ciclo de vida (pendiente, confirmado, en_camino, entregado)
- **API_Gateway**: Capa HTTP que expone los endpoints REST del sistema
- **Respuesta_API**: Estructura estándar de respuesta con formato `{ success: boolean, data: any, error?: string }`

## Requirements

### Requisito 1: Crear Pedido

**User Story:** Como operador del negocio, quiero crear un nuevo pedido con los datos del cliente y sus items, para poder registrar una solicitud de delivery.

#### Criterios de Aceptación

1. WHEN el operador envía una solicitud de creación con datos válidos, THE Sistema_Pedidos SHALL crear un nuevo Pedido con estado inicial "pendiente" y retornar el Pedido creado en una Respuesta_API exitosa
2. WHEN el operador envía una solicitud de creación, THE Sistema_Pedidos SHALL generar un identificador único para el Pedido
3. WHEN el operador envía una solicitud de creación, THE Sistema_Pedidos SHALL almacenar el nombre del cliente (máximo 100 caracteres), la dirección de entrega (máximo 200 caracteres) y la lista de items (entre 1 y 20 items) con cantidad y precio unitario
4. WHEN el operador envía una solicitud de creación, THE Sistema_Pedidos SHALL calcular y almacenar el total del pedido como la suma de (cantidad × precio unitario) de cada Item_Pedido, redondeado a 2 decimales
5. IF el operador envía una solicitud de creación sin nombre de cliente, sin dirección de entrega, o sin al menos un Item_Pedido, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error descriptivo y código HTTP 400
6. IF el operador envía un Item_Pedido con cantidad menor a 1 o mayor a 9999, o precio unitario menor a 0.01 o mayor a 999999.99, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error descriptivo y código HTTP 400
7. WHEN el operador envía una solicitud de creación con datos válidos, THE Sistema_Pedidos SHALL registrar la fecha y hora de creación del Pedido en formato ISO 8601
8. IF el operador envía un nombre de cliente que excede 100 caracteres, una dirección que excede 200 caracteres, o más de 20 items, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error descriptivo y código HTTP 400

### Requisito 2: Listar Pedidos

**User Story:** Como operador del negocio, quiero ver la lista de todos los pedidos, para poder tener visibilidad del estado general de las operaciones.

#### Criterios de Aceptación

1. WHEN el operador solicita la lista de pedidos, THE Sistema_Pedidos SHALL retornar los pedidos existentes ordenados por fecha de creación descendente (más recientes primero), con un máximo de 50 pedidos por solicitud, en una Respuesta_API exitosa
2. WHEN el operador solicita la lista de pedidos, THE Sistema_Pedidos SHALL incluir para cada pedido: identificador, nombre del cliente, estado actual, total del pedido (valor numérico con hasta 2 decimales) y fecha de creación (formato ISO 8601)
3. WHEN no existen pedidos registrados, THE Sistema_Pedidos SHALL retornar una lista vacía en una Respuesta_API exitosa
4. IF el Sistema_Pedidos no puede recuperar los pedidos debido a una falla en el servicio de datos, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con indicación de error que señale la indisponibilidad del servicio

### Requisito 3: Ver Detalle de Pedido

**User Story:** Como operador del negocio, quiero ver el detalle completo de un pedido específico, para poder consultar toda su información incluyendo items y dirección.

#### Criterios de Aceptación

1. WHEN el operador solicita el detalle de un pedido existente proporcionando su identificador, THE Sistema_Pedidos SHALL retornar una Respuesta_API exitosa conteniendo: identificador del pedido, nombre del cliente, dirección de entrega, lista de items (cada uno con nombre del producto, cantidad como entero mayor a 0 y precio unitario con hasta 2 decimales), estado actual del pedido, total del pedido con hasta 2 decimales, y fecha de creación en formato ISO 8601
2. IF el operador solicita el detalle de un pedido con un identificador que no existe en el sistema, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error indicando que el pedido no fue encontrado y código HTTP 404
3. IF el operador solicita el detalle de un pedido con un identificador en formato inválido, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error indicando que el identificador tiene formato inválido y código HTTP 400

### Requisito 4: Actualizar Estado del Pedido

**User Story:** Como operador del negocio, quiero actualizar el estado de un pedido siguiendo el flujo de entrega, para poder reflejar el progreso real del delivery.

#### Criterios de Aceptación

1. WHEN el operador envía una solicitud con el identificador de un pedido y el estado destino deseado, THE Sistema_Pedidos SHALL validar que el estado destino corresponde a la siguiente transición válida en la secuencia pendiente → confirmado → en_camino → entregado, y actualizar el Estado_Pedido únicamente si la transición es válida
2. WHEN el estado se actualiza exitosamente, THE Sistema_Pedidos SHALL retornar una Respuesta_API exitosa que incluya el identificador del pedido y el nuevo Estado_Pedido asignado
3. IF el operador intenta actualizar el estado de un pedido que ya está en estado "entregado", THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error indicando que el pedido ya fue entregado y no puede cambiar de estado, y código HTTP 400
4. IF el operador intenta establecer un estado que no corresponde a la siguiente transición válida, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error indicando la transición inválida, el estado actual del pedido y el estado válido siguiente esperado, y código HTTP 400
5. IF el operador intenta actualizar el estado de un pedido con un identificador que no existe, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con error indicando que el pedido no fue encontrado y código HTTP 404

### Requisito 5: Dashboard de Métricas Diarias

**User Story:** Como operador del negocio, quiero ver un resumen de métricas del día, para poder monitorear el rendimiento operativo diario.

#### Criterios de Aceptación

1. WHEN el operador solicita las métricas del día, THE Sistema_Pedidos SHALL retornar el total de pedidos creados en el día actual (definido como desde las 00:00:00 hasta las 23:59:59 en la zona horaria UTC) en una Respuesta_API exitosa
2. WHEN el operador solicita las métricas del día, THE Sistema_Pedidos SHALL retornar el desglose de pedidos por cada Estado_Pedido (pendiente, confirmado, en_camino, entregado) para el día actual, incluyendo un conteo numérico entero para cada estado
3. WHEN el operador solicita las métricas del día, THE Sistema_Pedidos SHALL retornar la suma total de ingresos calculada como la suma de los totales de todos los pedidos del día en cualquier Estado_Pedido, expresada con exactitud de 2 decimales
4. IF no existen pedidos en el día actual, THEN THE Sistema_Pedidos SHALL retornar métricas con total de pedidos en cero, conteo en cero para cada Estado_Pedido y suma de ingresos en cero, en una Respuesta_API exitosa
5. IF el Sistema_Pedidos no puede recuperar los datos de métricas debido a una falla en el almacenamiento de datos, THEN THE Sistema_Pedidos SHALL retornar una Respuesta_API con indicador de error y un mensaje indicando que las métricas no están disponibles temporalmente

### Requisito 6: Formato de Respuesta API

**User Story:** Como desarrollador frontend, quiero que todas las respuestas de la API sigan un formato consistente, para poder manejar las respuestas de manera uniforme en el cliente.

#### Criterios de Aceptación

1. THE Sistema_Pedidos SHALL retornar todas las respuestas exitosas con el formato `{ success: true, data: <resultado> }`, con Content-Type `application/json` y código HTTP 200 para consultas o 201 para creación de recursos
2. THE Sistema_Pedidos SHALL retornar todas las respuestas de error con el formato `{ success: false, error: <mensaje> }`, con Content-Type `application/json`, donde el campo `error` indica la causa del fallo en un máximo de 255 caracteres sin incluir trazas de pila ni nombres internos de servicios
3. IF ocurre un error inesperado no contemplado por la lógica de negocio durante el procesamiento, THEN THE Sistema_Pedidos SHALL retornar una respuesta con formato `{ success: false, error: "Error interno del servidor" }` y código HTTP 500 sin exponer detalles internos
4. IF la solicitud no cumple las reglas de validación de entrada, THEN THE Sistema_Pedidos SHALL retornar una respuesta con formato `{ success: false, error: <mensaje_indicando_campos_inválidos> }` y código HTTP 400

### Requisito 7: Validación de Datos de Pedido

**User Story:** Como operador del negocio, quiero que el sistema valide los datos ingresados, para evitar registrar pedidos con información incompleta o incorrecta.

#### Criterios de Aceptación

1. WHEN el operador envía un pedido, THE Sistema_Pedidos SHALL validar que el nombre del cliente sea una cadena de texto no vacía, sin consistir únicamente en espacios en blanco, con longitud mínima de 1 carácter y máxima de 200 caracteres
2. WHEN el operador envía un pedido, THE Sistema_Pedidos SHALL validar que la dirección de entrega sea una cadena de texto no vacía, sin consistir únicamente en espacios en blanco, con longitud mínima de 1 carácter y máxima de 500 caracteres
3. WHEN el operador envía un pedido, THE Sistema_Pedidos SHALL validar que cada Item_Pedido contenga un nombre de producto como cadena no vacía con longitud máxima de 200 caracteres, una cantidad como número entero entre 1 y 10000, y un precio unitario como número entre 0.00 y 999999.99
4. WHEN el operador envía un pedido, THE Sistema_Pedidos SHALL validar que la lista de items contenga al menos un Item_Pedido y no más de 100 items
5. IF uno o más campos del pedido no cumplen las reglas de validación, THEN THE Sistema_Pedidos SHALL rechazar el pedido sin registrarlo y responder con un mensaje de error que indique cada campo inválido y la razón del fallo de validación
