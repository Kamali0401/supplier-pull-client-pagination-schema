
// ─────────────────────────────────────────────────────────────────────────────
// supplier.types.ts  — FINAL UPDATED VERSION
// ─────────────────────────────────────────────────────────────────────────────

// ── Common Types ─────────────────────────────────────────────────────────────
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type RetrievalType =
  | 'ApiOnly'
  | 'ApiWithExcel'
  | 'CascadingApi'
  | 'CascadingApiWithExcel';

export type AuthType =
  | 'None'
  | 'BearerToken'
  | 'ApiKey'
  | 'BasicAuth'
  | 'OAuth2ClientCredentials';

export type PaginationType =
  | 'None'
  | 'PageNumber'
  | 'OffsetLimit'
  | 'Cursor'
  | 'NextPageUrl';

export type SourceType = 'Api' | 'Excel' | 'Constant' | 'Calculated';

export type TransformationType =
  | 'Direct'
  | 'Concat'
  | 'Format'
  | 'Expression';

// ── Auth Config ──────────────────────────────────────────────────────────────
export interface AuthConfig {
  authType: AuthType;
  baseUrl: string;

  // BearerToken / ApiKey
  token?: string;
  apiKeyHeaderName?: string;

  // BasicAuth
  username?: string;
  password?: string;

  // OAuth2 Client Credentials
  tokenUrl?: string;
  clientId?: string;
  clientSecret?: string;
  scope?: string;
  audience?: string;
}

// ── Pagination ───────────────────────────────────────────────────────────────
export interface PaginationConfig {
  paginationType: PaginationType;
  pageParam: string;
  sizeParam: string;
  offsetParam: string;
  limitParam: string;
  cursorParam: string;
  nextPageTokenPath: string;
  nextPageUrlPath: string;
  totalPagesPath: string;
  startPage: number;
  pageSize: number;
  maxPages: number;
}

// ── API Step ─────────────────────────────────────────────────────────────────
export interface ApiStep {
  stepId: string;
  stepName: string;
  sequence: number;
  method: HttpMethod;
  endpoint: string;

  headers: Record<string, string>;
  queryParams: Record<string, string>;

  bodyTemplate: string;
  responseRootPath: string;

  /**
   * Dependency execution order
   */
  dependencies: string[];

  /**
   * Maps dependency output → this step input
   * Format: { stepId: "paramName:jsonPath" }
   */
  dependencyInputMapping: Record<string, string>;

  pagination?: PaginationConfig;

  schemaDiscoveryEndpoint?: string;
  schemaDiscoveryResponseRootPath?: string;
}

// ── Excel Config ─────────────────────────────────────────────────────────────
export interface ExcelConfig {
  filePath: string;
  fileName: string;
  sheetName: string;
  lookupColumn: string;
  returnColumns: string[];
}

// ── Field Mapping ────────────────────────────────────────────────────────────
export interface FieldMapping {
  sourceType: SourceType;
  sourcePath: string;
  targetPath: string;
  transformationType: TransformationType;
  expression?: string;
  defaultValue?: string;
  isRequired?: boolean;
}

// ── Supplier Config (MAIN OBJECT) ─────────────────────────────────────────────
export interface SupplierConfig {
  supplierCode: string;
  supplierName: string;
  description?: string;
  retrievalType: RetrievalType;
  isActive: boolean;

  // ✅ NEW GLOBAL AUTH CONFIG
  authConfig?: AuthConfig;

  apiSteps: ApiStep[];

  excelConfig?: ExcelConfig;
}

// ── Mapping Schema Response ──────────────────────────────────────────────────
export interface MappingSchemaResponse {
  apiFields: string[];
  excelFields: string[];
  targetFields: string[];
  apiFieldsByStep: Record<string, string[]>;
  warnings: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// TARGET FIELD REGISTRY (FOR DROPDOWNS / UI)
// ─────────────────────────────────────────────────────────────────────────────
export const NORMALIZED_TARGET_FIELDS: string[] = [
  'SupplierCode',
  'SupplierName',
  'SupplierProductId',
  'ProductName',
  'Description',
  'CategoryCode',
  'CategoryName',
  'InternalCode',
  'TaxCode',
  'Price',
  'Stock',
  'Currency',
  'LastUpdatedUtc',
];

