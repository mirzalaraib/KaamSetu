# KaamSetu - AI Project Instructions

## Project Overview
KaamSetu is a centralized construction labour
booking and workforce management platform.

The platform connects customers with construction
labour through field executives.

## Technology Stack

Backend:
- Node.js
- Express.js
- MySQL
- mysql2
- JWT Authentication

Frontend:
- React.js
- Vite

## User Roles

1. Admin
2. Executive
3. Customer
4. Labour

Important:
Labour does not require a separate login.
Executives manage labour profiles and operations.

## Development Rules

1. Follow modular MVC architecture.
2. Write clean and maintainable code.
3. Use CommonJS modules.
4. Use MySQL with mysql2.
5. Never introduce an ORM without permission.
6. Keep controllers and business logic separate.
7. Use environment variables for credentials.
8. Never hardcode passwords or secrets.
9. Do not unnecessarily modify existing code.
10. Follow existing naming conventions.

## AI Development Instructions

1. Read DEVELOPMENT_PROGRESS.md before starting
   a new development task.

2. Inspect only the relevant source files before
   modifying existing functionality.

3. Do not recreate existing modules unnecessarily.

4. Update API_DOCUMENTATION.md when APIs change.

5. Update DATABASE_SCHEMA.md when database
   structure changes.

6. Update DEVELOPMENT_PROGRESS.md after
   completing each major task.

7. Explain important architectural decisions.

8. Do not implement features outside the
   requested scope.

9. Ask before deleting or replacing important files.

10. Test new functionality before marking it complete.