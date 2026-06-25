---
inclusion: always
---

# Convenciones del Proyecto - Order System

## Stack

- Frontend: Vite + React 18 + TypeScript + Tailwind CSS (SPA estática → S3 + CloudFront)
- Backend: AWS Lambda (Node.js/TypeScript)
- API: AWS API Gateway (HTTP API)
- Database: AWS DynamoDB (single table)
- Infra: AWS CDK (TypeScript)

## Convenciones de Código

- API responses: `{ success: boolean, data: any, error?: string }`
- DynamoDB: single-table design, PK=`ORDER#id`, SK=`METADATA`
- Naming: camelCase para variables, PascalCase para componentes React
- Lambda handlers: un archivo por función, `export const handler`
- Error handling: try/catch con respuesta estructurada siempre

## Estructura de Carpetas

```
packages/backend/src/handlers/   — Lambda handlers
packages/backend/src/lib/        — Utilidades compartidas
packages/backend/src/types/      — TypeScript types
packages/frontend/src/           — React SPA (Vite)
packages/frontend/src/components/ — React components
packages/frontend/src/lib/       — API client y utilidades
packages/infra/lib/              — CDK stacks
```

## Testing

- Jest para backend con mocks de DynamoDB
- Tests en `packages/backend/tests/handlers/`
- Naming: `[handler].test.ts`

## Shell

- Siempre asumir que se ejecuta en **bash**, nunca en PowerShell.
- Usar sintaxis bash para comandos (&&, ||, export, etc.)
