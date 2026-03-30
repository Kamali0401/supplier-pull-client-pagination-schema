import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supplierService } from '../services/supplierService';
import { ApiStep, SupplierConfig } from '../types/supplier.types';
import '../../../styles.css';

const createEmptyApiStep = (sequence: number): ApiStep => ({
  stepId: crypto.randomUUID(),
  stepName: '',
  sequence,
  method: 'GET',
  endpoint: '',
  headers: {},
  queryParams: {},
  bodyTemplate: '',
  responseRootPath: '$.data',
  dependencies: [],
  dependencyInputMapping: {},
  pagination: {
    paginationType: 'None',
    pageParam: 'page',
    sizeParam: 'pageSize',
    offsetParam: 'offset',
    limitParam: 'limit',
    cursorParam: 'cursor',
    nextPageTokenPath: '$.meta.nextCursor',
    nextPageUrlPath: '$.links.next',
    totalPagesPath: '$.meta.totalPages',
    startPage: 1,
    pageSize: 100,
    maxPages: 10
  }
});

const splitCsv = (value: string) => value.split(',').map(x => x.trim()).filter(Boolean);
const keyValueToText = (value: Record<string, string>) =>
  Object.entries(value).map(([k, v]) => `${k}:${v}`).join('\n');
const textToKeyValue = (value: string) =>
  value.split('\n').map(x => x.trim()).filter(Boolean)
    .reduce<Record<string, string>>((acc, line) => {
      const [key, ...rest] = line.split(':');
      if (key) acc[key.trim()] = rest.join(':').trim();
      return acc;
    }, {});

// ── Dependency rows inside a step ────────────────────────────────────────────
function DependencyEditor({ step, allSteps, onUpdate }: {
  step: ApiStep;
  allSteps: ApiStep[];
  onUpdate: (patch: Partial<ApiStep>) => void;
}) {
  const availableSteps = allSteps.filter(s => s.stepId !== step.stepId && s.sequence < step.sequence);
  const deps: string[] = step.dependencies || [];
  const inputMap: Record<string, string> = step.dependencyInputMapping || {};

  const addDep = () => {
    if (availableSteps.length === 0) return;
    const next = availableSteps.find(s => !deps.includes(s.stepId));
    if (!next) return;
    onUpdate({ dependencies: [...deps, next.stepId] });
  };

  const removeDep = (id: string) => {
    const nextDeps = deps.filter(d => d !== id);
    const nextMap = { ...inputMap };
    delete nextMap[id];
    onUpdate({ dependencies: nextDeps, dependencyInputMapping: nextMap });
  };

  const changeDep = (oldId: string, newId: string) => {
    const nextDeps = deps.map(d => d === oldId ? newId : d);
    const nextMap = { ...inputMap };
    const val = nextMap[oldId];
    delete nextMap[oldId];
    if (val) nextMap[newId] = val;
    onUpdate({ dependencies: nextDeps, dependencyInputMapping: nextMap });
  };

  const changeMapping = (depId: string, value: string) => {
    onUpdate({ dependencyInputMapping: { ...inputMap, [depId]: value } });
  };

  return (
    <div className="pagination-section" style={{ marginBottom: 14 }}>
      <div className="pagination-section-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>Step Dependencies</span>
        <button
          className="btn btn-secondary btn-sm"
          onClick={addDep}
          disabled={availableSteps.length === 0}
          title={availableSteps.length === 0 ? 'No earlier steps available' : 'Add dependency'}
          style={{ fontSize: 11, padding: '2px 10px' }}
        >
          + Add Dependency
        </button>
      </div>

      {deps.length === 0 ? (
        <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6 }}>
          No dependencies — this step runs independently.
          {availableSteps.length === 0 && step.sequence > 1 &&
            <span style={{ color: 'var(--accent)', marginLeft: 4 }}>
              (All prior steps already added)
            </span>
          }
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          {/* Header */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: 10, fontSize: 11, color: 'var(--text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', paddingLeft: 2 }}>
            <span>Depends On Step</span>
            <span>Input Mapping <span style={{ fontWeight: 400, textTransform: 'none' }}>(e.g. studentId:$.data[*].id)</span></span>
            <span />
          </div>

          {deps.map(depId => {
            const depStep = allSteps.find(s => s.stepId === depId);
            const alreadyUsed = deps.filter(d => d !== depId);
            return (
              <div key={depId} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: 10, alignItems: 'center' }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <select
                    value={depId}
                    onChange={e => changeDep(depId, e.target.value)}
                  >
                    {allSteps
                      .filter(s => s.stepId !== step.stepId && s.sequence < step.sequence && (!alreadyUsed.includes(s.stepId) || s.stepId === depId))
                      .map(s => (
                        <option key={s.stepId} value={s.stepId}>
                          {s.sequence}. {s.stepName || 'Unnamed Step'}
                        </option>
                      ))
                    }
                  </select>
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <input
                    className="mono"
                    value={inputMap[depId] || ''}
                    placeholder={`paramName:$.responseRootPath e.g. studentId:$.data[*].id`}
                    onChange={e => changeMapping(depId, e.target.value)}
                  />
                </div>

                <button
                  className="btn btn-icon-danger btn-sm"
                  onClick={() => removeDep(depId)}
                  title="Remove dependency"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Step Card ────────────────────────────────────────────────────────────────
function StepCard({ step, index, allSteps, onUpdate, onRemove }: {
  step: ApiStep;
  index: number;
  allSteps: ApiStep[];
  onUpdate: (patch: Partial<ApiStep>) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(true);
  const pg = step.pagination || createEmptyApiStep(1).pagination!;
  const patchPg = (patch: object) => onUpdate({ pagination: { ...pg, ...patch } as any });
  const showPaginationFields = pg.paginationType !== 'None';

  return (
    <div className="step-card">
      <div className="step-card-header" onClick={() => setOpen(o => !o)}>
        <span className="step-num">{index + 1}</span>
        <div className="step-card-title">
          {step.stepName || <span style={{ color: '#a29f9c' }}>Unnamed Step</span>}
          {step.endpoint && <em>{step.endpoint}</em>}
          {step.dependencies?.length > 0 && (
            <span style={{
              fontSize: 10, background: 'var(--accent)', color: '#fff',
              borderRadius: 10, padding: '1px 7px', marginLeft: 6, fontWeight: 600
            }}>
              {step.dependencies.length} dep{step.dependencies.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <span className={`method-badge method-${step.method}`}>{step.method}</span>
        <button className="btn btn-icon-danger btn-sm" style={{ marginLeft: 8 }}
          onClick={e => { e.stopPropagation(); onRemove(); }} title="Remove step">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
        <svg style={{ marginLeft: 6, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0)', flexShrink: 0, color: 'var(--text-3)' }}
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>

      {open && (
        <div className="step-card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 2fr 160px', gap: 12, marginBottom: 14 }}>
            <div className="field">
              <label>Step Name</label>
              <input value={step.stepName} placeholder="e.g. GetStudents"
                onChange={e => onUpdate({ stepName: e.target.value })} />
            </div>
            <div className="field">
              <label>Method</label>
              <select value={step.method} onChange={e => onUpdate({ method: e.target.value as ApiStep['method'] })}>
                <option>GET</option><option>POST</option><option>PUT</option>
              </select>
            </div>
            <div className="field">
              <label>Endpoint URL</label>
              <input value={step.endpoint} placeholder="https://api.example.com/v1/students"
                onChange={e => onUpdate({ endpoint: e.target.value })} />
            </div>
            <div className="field">
              <label>Response Root Path</label>
              <input value={step.responseRootPath || ''} placeholder="$.data"
                onChange={e => onUpdate({ responseRootPath: e.target.value })} className="mono" />
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 14 }}>
            <div className="field">
              <label>Headers <span className="opt">(key:value per line)</span></label>
              <textarea value={keyValueToText(step.headers)}
                onChange={e => onUpdate({ headers: textToKeyValue(e.target.value) })}
                placeholder={'Authorization:Bearer token\nContent-Type:application/json'} />
            </div>
            <div className="field">
              <label>Query Params <span className="opt">(key:value per line)</span></label>
              <textarea value={keyValueToText(step.queryParams)}
                onChange={e => onUpdate({ queryParams: textToKeyValue(e.target.value) })}
                placeholder={'status:active\nlimit:100'} />
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 14 }}>
            <div className="field">
              <label>Schema Discovery Endpoint <span className="opt">(optional)</span></label>
              <input value={step.schemaDiscoveryEndpoint || ''}
                onChange={e => onUpdate({ schemaDiscoveryEndpoint: e.target.value })} placeholder="https://..." />
            </div>
            <div className="field">
              <label>Schema Discovery Root <span className="opt">(optional)</span></label>
              <input value={step.schemaDiscoveryResponseRootPath || ''}
                onChange={e => onUpdate({ schemaDiscoveryResponseRootPath: e.target.value })}
                placeholder="$.fields" className="mono" />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 14 }}>
            <label>Request Body <span className="opt">(JSON template — use {'{{depStepName.fieldPath}}'}  for dynamic values)</span></label>
            <textarea value={step.bodyTemplate || ''}
              onChange={e => onUpdate({ bodyTemplate: e.target.value })}
              style={{ minHeight: 72 }} placeholder={'{\n  "studentId": "{{GetStudents.id}}"\n}'} />
          </div>

          {/* ── Dependencies ── */}
          <DependencyEditor step={step} allSteps={allSteps} onUpdate={onUpdate} />

          {/* ── Pagination ── */}
          <div className="pagination-section">
            <div className="pagination-section-title">Pagination</div>
            <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr 1fr 1fr', gap: 12 }}>
              <div className="field">
                <label>Type</label>
                <select value={pg.paginationType} onChange={e => patchPg({ paginationType: e.target.value })}>
                  <option value="None">None</option>
                  <option value="PageNumber">Page Number</option>
                  <option value="OffsetLimit">Offset / Limit</option>
                  <option value="Cursor">Cursor</option>
                  <option value="NextPageUrl">Next Page URL</option>
                </select>
              </div>
              <div className="field">
                <label>Page Size</label>
                <input type="number" value={pg.pageSize ?? 100}
                  onChange={e => patchPg({ pageSize: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Max Pages</label>
                <input type="number" value={pg.maxPages ?? 10}
                  onChange={e => patchPg({ maxPages: Number(e.target.value) })} />
              </div>
              {showPaginationFields && <>
                <div className="field"><label>Page Param</label>
                  <input value={pg.pageParam || ''} className="mono" onChange={e => patchPg({ pageParam: e.target.value })} /></div>
                <div className="field"><label>Size Param</label>
                  <input value={pg.sizeParam || ''} className="mono" onChange={e => patchPg({ sizeParam: e.target.value })} /></div>
                <div className="field"><label>Total Pages Path</label>
                  <input value={pg.totalPagesPath || ''} className="mono" onChange={e => patchPg({ totalPagesPath: e.target.value })} /></div>
                <div className="field"><label>Offset Param</label>
                  <input value={pg.offsetParam || ''} className="mono" onChange={e => patchPg({ offsetParam: e.target.value })} /></div>
                <div className="field"><label>Limit Param</label>
                  <input value={pg.limitParam || ''} className="mono" onChange={e => patchPg({ limitParam: e.target.value })} /></div>
                <div className="field"><label>Cursor Param</label>
                  <input value={pg.cursorParam || ''} className="mono" onChange={e => patchPg({ cursorParam: e.target.value })} /></div>
                <div className="field"><label>Next Token Path</label>
                  <input value={pg.nextPageTokenPath || ''} className="mono" onChange={e => patchPg({ nextPageTokenPath: e.target.value })} /></div>
                <div className="field"><label>Next URL Path</label>
                  <input value={pg.nextPageUrlPath || ''} className="mono" onChange={e => patchPg({ nextPageUrlPath: e.target.value })} /></div>
              </>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Auth Config ──────────────────────────────────────────────────────────────
export type AuthType = 'None' | 'BearerToken' | 'ApiKey' | 'OAuth2ClientCredentials' | 'BasicAuth';

export interface AuthConfig {
  authType: AuthType;
  baseUrl: string;
  // Bearer / ApiKey
  token?: string;
  apiKeyHeaderName?: string;
  // BasicAuth
  username?: string;
  password?: string;
  // OAuth2
  tokenUrl?: string;
  clientId?: string;
  clientSecret?: string;
  scope?: string;
  audience?: string;
}

function AuthConfigCard({ auth, onChange }: { auth: AuthConfig; onChange: (a: AuthConfig) => void }) {
  const set = (patch: Partial<AuthConfig>) => onChange({ ...auth, ...patch });

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header">
        <div className="card-title">
          <div className="card-title-icon">🔐</div>
          Authentication &amp; Base URL
        </div>
        <span className="step-badge">STEP 2</span>
      </div>

      <div className="grid-2" style={{ marginBottom: 14 }}>
        <div className="field">
          <label>Base URL <span className="opt">(prepended to all step endpoints if set)</span></label>
          <input
            value={auth.baseUrl}
            placeholder="https://api.example.com/v1"
            onChange={e => set({ baseUrl: e.target.value })}
            className="mono"
          />
        </div>
        <div className="field">
          <label>Auth Type</label>
          <select value={auth.authType} onChange={e => set({ authType: e.target.value as AuthType })}>
            <option value="None">None</option>
            <option value="BearerToken">Bearer Token</option>
            <option value="ApiKey">API Key (Header)</option>
            <option value="BasicAuth">Basic Auth</option>
            <option value="OAuth2ClientCredentials">OAuth 2.0 — Client Credentials</option>
          </select>
        </div>
      </div>

      {/* Bearer Token */}
      {auth.authType === 'BearerToken' && (
        <div className="field" style={{ marginBottom: 14 }}>
          <label>Bearer Token</label>
          <input
            type="password"
            value={auth.token || ''}
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            onChange={e => set({ token: e.target.value })}
            className="mono"
          />
        </div>
      )}

      {/* API Key */}
      {auth.authType === 'ApiKey' && (
        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div className="field">
            <label>Header Name</label>
            <input value={auth.apiKeyHeaderName || 'X-Api-Key'} className="mono"
              onChange={e => set({ apiKeyHeaderName: e.target.value })} />
          </div>
          <div className="field">
            <label>API Key Value</label>
            <input type="password" value={auth.token || ''} className="mono"
              onChange={e => set({ token: e.target.value })} />
          </div>
        </div>
      )}

      {/* Basic Auth */}
      {auth.authType === 'BasicAuth' && (
        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div className="field">
            <label>Username</label>
            <input value={auth.username || ''} onChange={e => set({ username: e.target.value })} />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={auth.password || ''} onChange={e => set({ password: e.target.value })} />
          </div>
        </div>
      )}

      {/* OAuth2 */}
      {auth.authType === 'OAuth2ClientCredentials' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div className="field col-2" style={{ gridColumn: '1 / -1' }}>
              <label>Token URL <span className="opt">(OAuth2 /token endpoint)</span></label>
              <input value={auth.tokenUrl || ''} className="mono"
                placeholder="https://auth.example.com/oauth2/token"
                onChange={e => set({ tokenUrl: e.target.value })} />
            </div>
            <div className="field">
              <label>Client ID</label>
              <input value={auth.clientId || ''} className="mono"
                onChange={e => set({ clientId: e.target.value })} />
            </div>
            <div className="field">
              <label>Client Secret</label>
              <input type="password" value={auth.clientSecret || ''} className="mono"
                onChange={e => set({ clientSecret: e.target.value })} />
            </div>
            <div className="field">
              <label>Scope <span className="opt">(optional)</span></label>
              <input value={auth.scope || ''} className="mono" placeholder="read:products write:products"
                onChange={e => set({ scope: e.target.value })} />
            </div>
            <div className="field">
              <label>Audience <span className="opt">(optional)</span></label>
              <input value={auth.audience || ''} className="mono" placeholder="https://api.example.com"
                onChange={e => set({ audience: e.target.value })} />
            </div>
          </div>
          <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 12px', fontSize: 12, color: 'var(--text-2)' }}>
            💡 The backend will automatically exchange these credentials for a bearer token before each retrieval run and cache it until expiry.
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function SupplierSetupPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [auth, setAuth] = useState<AuthConfig>({
    authType: 'None',
    baseUrl: '',
  });
  const [form, setForm] = useState<SupplierConfig>({
    supplierCode: '', supplierName: '', description: '',
    retrievalType: 'ApiOnly', isActive: true,
    authConfig: auth,
    apiSteps: [createEmptyApiStep(1)],
    excelConfig: { filePath: '', fileName: '', sheetName: 'Sheet1', lookupColumn: '', returnColumns: [] }
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAuthChange = (a: AuthConfig) => {
    setAuth(a);
    setForm(prev => ({ ...prev, authConfig: a }));
  };

  const updateStep = (i: number, patch: Partial<ApiStep>) => {
    const next = [...form.apiSteps];
    next[i] = { ...next[i], ...patch };
    setForm(prev => ({ ...prev, apiSteps: next }));
  };
  const removeStep = (i: number) =>
    setForm(prev => ({ ...prev, apiSteps: prev.apiSteps.filter((_, idx) => idx !== i) }));
  const addStep = () =>
    setForm(prev => ({ ...prev, apiSteps: [...prev.apiSteps, createEmptyApiStep(prev.apiSteps.length + 1)] }));
  const updateExcelField = (field: string, value: string) =>
    setForm(prev => ({
      ...prev,
      excelConfig: {
        filePath: '', fileName: '', sheetName: 'Sheet1', lookupColumn: '', returnColumns: [],
        ...prev.excelConfig,
        [field]: field === 'returnColumns' ? splitCsv(value) : value
      }
    }));

  const saveAndNext = async () => {
    setSaving(true);
    try {
      await supplierService.createSupplier(form);
      navigate(`/suppliers/${form.supplierCode}/mapping`);
    } finally {
      setSaving(false);
    }
  };

  const showExcel = form.retrievalType === 'ApiWithExcel' || form.retrievalType === 'CascadingApiWithExcel';

  // Dependency diagram summary
  const depSummary = form.apiSteps.some(s => s.dependencies?.length > 0);

  return (
    <div className="page">
      <div className="topbar">
        <div className="topbar-sep" />
        <div className="topbar-breadcrumb">
          <span>Suppliers</span>
          <span style={{ color: 'var(--text-3)' }}>›</span>
          <span className="current">New Supplier</span>
        </div>
        <div className="topbar-actions">
          <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Step 1 of 2</span>
          <div style={{ width: 120, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ width: '50%', height: '100%', background: 'var(--accent)', borderRadius: 2 }} />
          </div>
        </div>
      </div>

      <div className="content">
        <div className="page-header">
          <h1>Supplier Setup</h1>
          <p>Configure the supplier connection — API steps, authentication, dependencies, and data retrieval settings.</p>
        </div>

        {/* Basic Info */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">
            <div className="card-title"><div className="card-title-icon">◈</div>Basic Information</div>
            <span className="step-badge">STEP 1</span>
          </div>
          <div className="grid-2">
            <div className="field">
              <label>Supplier Name</label>
              <input name="supplierName" value={form.supplierName} onChange={handleChange} placeholder="e.g. Acme Corp" />
            </div>
            <div className="field">
              <label>Supplier Code</label>
              <input name="supplierCode" value={form.supplierCode} onChange={handleChange} placeholder="ACME_001" className="mono" />
            </div>
            <div className="field col-2">
              <label>Description</label>
              <input name="description" value={form.description || ''} onChange={handleChange}
                placeholder="Short description of this supplier integration" />
            </div>
            <div className="field">
              <label>Retrieval Type</label>
              <select name="retrievalType" value={form.retrievalType} onChange={handleChange}>
                <option value="ApiOnly">API Only</option>
                <option value="ApiWithExcel">API + Excel</option>
                <option value="CascadingApi">Cascading API</option>
                <option value="CascadingApiWithExcel">Cascading API + Excel</option>
              </select>
            </div>
          </div>
        </div>

        {/* Auth Config */}
        <AuthConfigCard auth={auth} onChange={handleAuthChange} />

        {/* API Steps */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">
            <div className="card-title">
              <div className="card-title-icon">⚡</div>
              API Steps
              <span style={{ marginLeft: 6, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 20, padding: '1px 8px', fontSize: 11, color: 'var(--text-2)', fontWeight: 600 }}>
                {form.apiSteps.length}
              </span>
              {depSummary && (
                <span style={{ marginLeft: 6, background: '#1a3a5c', border: '1px solid #2a5a9c', borderRadius: 20, padding: '1px 8px', fontSize: 11, color: '#7ab3ef', fontWeight: 600 }}>
                  chained
                </span>
              )}
            </div>
            <button className="btn btn-primary btn-sm" onClick={addStep}>+ Add Step</button>
          </div>

          {/* Dependency chain preview */}
          {depSummary && form.apiSteps.length > 1 && (
            <div style={{
              margin: '0 0 14px 0',
              padding: '10px 16px',
              background: 'var(--surface2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              fontSize: 12,
              color: 'var(--text-2)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap'
            }}>
              <span style={{ fontWeight: 600, color: 'var(--text-1)' }}>Execution chain:</span>
              {form.apiSteps.map((s, i) => (
                <React.Fragment key={s.stepId}>
                  <span style={{
                    background: 'var(--surface3, var(--border))',
                    borderRadius: 4,
                    padding: '2px 8px',
                    fontFamily: 'monospace',
                    fontSize: 11,
                    color: 'var(--accent)'
                  }}>
                    {i + 1}. {s.stepName || 'Unnamed'}
                  </span>
                  {i < form.apiSteps.length - 1 && <span style={{ color: 'var(--text-3)' }}>→</span>}
                </React.Fragment>
              ))}
            </div>
          )}

          {form.apiSteps.map((step, i) => (
            <StepCard
              key={step.stepId}
              step={step}
              index={i}
              allSteps={form.apiSteps}
              onUpdate={patch => updateStep(i, patch)}
              onRemove={() => removeStep(i)}
            />
          ))}
          {form.apiSteps.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">⚡</div>
              <p>No API steps yet.</p>
              <button className="btn btn-primary btn-sm" onClick={addStep} style={{ marginTop: 8 }}>+ Add First Step</button>
            </div>
          )}
        </div>

        {/* Excel */}
        {showExcel && (
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">📊</div>Excel Configuration</div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label>File Path</label>
                <input value={form.excelConfig?.filePath || ''} onChange={e => updateExcelField('filePath', e.target.value)} placeholder="/data/supplier.xlsx" className="mono" />
              </div>
              <div className="field">
                <label>Sheet Name</label>
                <input value={form.excelConfig?.sheetName || ''} onChange={e => updateExcelField('sheetName', e.target.value)} placeholder="Sheet1" />
              </div>
              <div className="field">
                <label>Lookup Column</label>
                <input value={form.excelConfig?.lookupColumn || ''} onChange={e => updateExcelField('lookupColumn', e.target.value)} placeholder="SKU" className="mono" />
              </div>
              <div className="field">
                <label>Return Columns <span className="opt">(comma separated)</span></label>
                <input value={(form.excelConfig?.returnColumns || []).join(', ')}
                  onChange={e => updateExcelField('returnColumns', e.target.value)} placeholder="price, stock, description" className="mono" />
              </div>
            </div>
          </div>
        )}

        <div className="actions-footer">
          <div className="spacer" />
          <button className="btn btn-primary" onClick={saveAndNext} disabled={saving}>
            {saving
              ? <><span className="spinner" style={{ width: 13, height: 13, borderWidth: 2 }} />Saving…</>
              : 'Save & Configure Mapping →'}
          </button>
        </div>
      </div>
    </div>
  );
}
