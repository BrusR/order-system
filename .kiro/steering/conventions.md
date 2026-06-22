## Stack

- Frontend: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- Backend: AWS Lambda (Node.js/TypeScript)
- API: AWS API Gateway (HTTP API)
- Database: AWS DynamoDB (single table)
- Infra: AWS CDK (TypeScript)

## Convenciones de Código

- API responses: `{ success: boolean, data: any, error?: string }`
- DynamoDB: single-table design, PK=ORDER#id, SK=METADATA
- Naming: camelCase variables, PascalCase componentes
- Lambda handlers: un archivo por función, `export const handler`
- Error handling: try/catch con respuesta estructurada siempre

## Estructura de Carpetas

- `packages/backend/src/handlers/` — Lambda handlers
- `packages/backend/src/lib/` — Utilidades compartidas
- `packages/backend/src/types/` — TypeScript types
- `packages/frontend/src/app/` — Next.js pages (App Router)
- `packages/frontend/src/components/` — React components
- `packages/frontend/src/lib/` — API client y utilidades
- `packages/infra/lib/` — CDK stacks

## Testing

- Jest para backend con mocks de DynamoDB
- Tests en `packages/backend/tests/handlers/`
- Naming: `[handler].test.ts`

## Extras

- Siempre ejecuta los comandos en bash, no en powershell
