# Supplier Pull Client

Starter source project for a configuration-driven supplier integration platform.

## Included now
- React UI for supplier setup and mapping
- .NET 8 Web API backend
- MongoDB repositories for supplier configuration and normalized output
- Execution engine for API + Excel + mapping
- Pagination engine supporting:
  - PageNumber
  - OffsetLimit
  - Cursor
  - NextPageUrl
- Dynamic schema discovery:
  - discovers API source fields from real sample API responses
  - discovers Excel fields from worksheet headers
  - exposes them through `/api/suppliers/{supplierCode}/mapping-schema`

## Backend run
1. Install .NET 8 SDK
2. Start MongoDB locally
3. Update `backend/SupplierPullClient.Api/appsettings.json`
4. Run:
   - `cd backend/SupplierPullClient.Api`
   - `dotnet restore`
   - `dotnet run`

## Frontend run
1. Install Node.js 18+
2. Run:
   - `cd frontend`
   - `npm install`
   - `npm run dev`

## Notes
- This environment did not have the .NET SDK, so the project source was created and updated, but not compiled here.
- Dynamic schema discovery uses the first dependency sample and first page/sample response.
- Pagination is implemented in the execution engine and can also be reflected during schema discovery through the configured endpoint/root.
