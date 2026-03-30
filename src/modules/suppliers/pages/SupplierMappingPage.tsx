import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supplierService } from '../services/supplierService';
import { FieldMapping, MappingSchemaResponse } from '../types/supplier.types';
import '../../../styles.css';

const emptySchema: MappingSchemaResponse = {
  apiFields: [], excelFields: [], targetFields: [], apiFieldsByStep: {}, warnings: []
};

// ── Mapping row ──────────────────────────────────────────────────────────────
function MappingRow({ mapping, index, allSources, targetFields, onUpdate, onRemove }: {
  mapping: FieldMapping;
  index: number;
  allSources: string[];
  targetFields: string[];
  onUpdate: (field: keyof FieldMapping, value: string) => void;
  onRemove: () => void;
}) {
  const isConstant = mapping.sourceType === 'Constant';

  return (
    <div className="mapping-row-wrap" style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', marginBottom: 8,
      transition: 'border-color 0.15s',
      padding: '12px 16px',
    }}
    onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border-h)')}
    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      {/* ── Main row ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '130px 1fr 1fr 140px 1fr 32px',
        gap: 10,
        alignItems: 'end',
      }}>
        {/* Source type */}
        <div className="field">
          {index === 0 && <label>Source Type</label>}
          <select value={mapping.sourceType} onChange={e => onUpdate('sourceType', e.target.value)}>
            <option value="Api">API</option>
            <option value="Excel">Excel</option>
            <option value="Constant">Constant</option>
            <option value="Calculated">Calculated</option>
          </select>
        </div>

        {/* Source path */}
        <div className="field">
          {index === 0 && <label>Source Path</label>}
          <select value={mapping.sourcePath} onChange={e => onUpdate('sourcePath', e.target.value)}>
            <option value="">— select source —</option>
            {allSources.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Target path */}
        <div className="field">
          {index === 0 && <label>Target Path</label>}
          <select value={mapping.targetPath} onChange={e => onUpdate('targetPath', e.target.value)}>
            <option value="">— select target —</option>
            {targetFields.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Transformation */}
        <div className="field">
          {index === 0 && <label>Transform</label>}
          <select value={mapping.transformationType} onChange={e => onUpdate('transformationType', e.target.value)}>
            <option value="Direct">Direct</option>
            <option value="Concat">Concat</option>
            <option value="Format">Format</option>
            <option value="Expression">Expression</option>
          </select>
        </div>

        {/* Expression */}
        <div className="field">
          {index === 0 && <label>Expression</label>}
          <input value={mapping.expression || ''} className="mono"
            placeholder={mapping.transformationType === 'Expression' ? 'e.g. {0} + {1}' : '—'}
            onChange={e => onUpdate('expression', e.target.value)} />
        </div>

        {/* Remove */}
        <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 1 }}>
          <button className="btn btn-icon-danger" onClick={onRemove} title="Remove mapping">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── Constant-only extra row ── */}
      {isConstant && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: '130px 1fr 1fr 140px 1fr 32px',
          gap: 10,
          alignItems: 'end',
          marginTop: 10,
          paddingTop: 10,
          borderTop: '1px dashed var(--border)',
        }}>
          {/* Default Value spans cols 1–2 (sourceType + sourcePath columns) */}
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Default Value</label>
            <input
              value={mapping.defaultValue || ''}
              className="mono"
              placeholder="Enter constant value"
              onChange={e => onUpdate('defaultValue', e.target.value)}
            />
          </div>

          {/* Is Required — sits in targetPath column */}
          <div className="field" style={{ gridColumn: 'span 1' }}>
            <label>Required</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 34 }}>
              <input
                type="checkbox"
                id={`required-${index}`}
                checked={mapping.isRequired === 'true'}
                onChange={e => onUpdate('isRequired', e.target.checked ? 'true' : 'false')}
                style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--accent)' }}
              />
              <label
                htmlFor={`required-${index}`}
                style={{ fontSize: 12, color: 'var(--text-2)', cursor: 'pointer', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}
              >
                Required
              </label>
            </div>
          </div>

          {/* empty spacer cols to keep layout flush */}
          <div style={{ gridColumn: 'span 3' }} />
        </div>
      )}
    </div>
  );
}

// ── Fields panel (left / right columns) ─────────────────────────────────────
function FieldsPanel({ title, icon, groups, singleList }: {
  title: string;
  icon: string;
  groups?: Record<string, string[]>;
  singleList?: string[];
}) {
  return (
    <div className="fields-panel">
      <div className="fields-panel-header">
        <span>{icon} {title}</span>
        <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>
          {singleList ? singleList.length : Object.values(groups || {}).flat().length} fields
        </span>
      </div>
      <div className="fields-panel-body">
        {groups && Object.entries(groups).map(([step, fields]) => (
          <div className="field-group" key={step}>
            <div className="field-group-label">{step}</div>
            <div className="field-list">
              {fields.map(f => <div className="field-item" key={f} title={f}>{f}</div>)}
            </div>
          </div>
        ))}
        {singleList && (
          <div className="field-list">
            {singleList.map(f => <div className="field-item" key={f} title={f}>{f}</div>)}
          </div>
        )}
        {!singleList && (!groups || Object.keys(groups).length === 0) && (
          <div className="empty-state" style={{ padding: '24px 0' }}>
            <p style={{ fontSize: 12 }}>No fields discovered yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function SupplierMappingPage() {
  const { supplierCode = '' } = useParams();
  const navigate = useNavigate();
  const [schema, setSchema] = useState<MappingSchemaResponse>(emptySchema);
  const [mappings, setMappings] = useState<FieldMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [discovering, setDiscovering] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSchema = async () => {
    setLoading(true);
    try {
      const data = await supplierService.getMappingSchema(supplierCode);
      setSchema(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSchema(); }, [supplierCode]);

  const addMapping = () => {
    setMappings(prev => [...prev, {
      sourceType: 'Api', sourcePath: '', targetPath: '',
      transformationType: 'Direct', expression: ''
    }]);
  };

  const updateMapping = (index: number, field: keyof FieldMapping, value: string) => {
    const next = [...mappings];
    next[index] = { ...next[index], [field]: value };
    setMappings(next);
  };

  const removeMapping = (index: number) =>
    setMappings(prev => prev.filter((_, i) => i !== index));

  const saveMappings = async () => {
    setSaving(true);
    try {
      await supplierService.saveMappings(supplierCode, mappings);
    } finally {
      setSaving(false);
    }
  };

  const allSources = useMemo(() => [...schema.apiFields, ...schema.excelFields], [schema]);

  const hasExcelFields = schema.excelFields.length > 0;
  const sourceGroups = {
    ...schema.apiFieldsByStep,
    ...(hasExcelFields ? { 'Excel': schema.excelFields } : {})
  };

  return (
    <div className="page">
      {/* Top bar */}
      <div className="topbar">
        <div className="topbar-sep" />
        <div className="topbar-breadcrumb">
          <span>Suppliers</span>
          <span style={{ color: 'var(--text-3)' }}>›</span>
          <span style={{ cursor: 'pointer', color: 'var(--text-2)' }} onClick={() => navigate(-1)}>
            {supplierCode}
          </span>
          <span style={{ color: 'var(--text-3)' }}>›</span>
          <span className="current">Field Mapping</span>
        </div>
        <div className="topbar-actions">
          <button
            className="btn btn-ghost btn-sm"
            disabled={discovering}
            onClick={async () => { setDiscovering(true); try { await loadSchema(); } finally { setDiscovering(false); } }}
          >
            {discovering
              ? <><span className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} />Refreshing…</>
              : <>↻ Refresh Schema</>}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={addMapping}>+ Add Mapping</button>
          <button className="btn btn-primary btn-sm" onClick={saveMappings} disabled={saving}>
            {saving ? <><span className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} />Saving…</> : '✓ Save Mappings'}
          </button>
        </div>
      </div>

      <div className="content">
        <div className="page-header">
          <h1>Field Mapping</h1>
          <p>Map source fields from <strong style={{ color: 'var(--accent)' }}>{supplierCode}</strong> to target schema fields.</p>
        </div>

        {/* Warnings */}
        {schema.warnings?.length > 0 && (
          <div className="warning-banner">
            <span style={{ fontSize: 16 }}>⚠</span>
            <div>
              <strong>Schema Warnings</strong>
              <ul>{schema.warnings.map(w => <li key={w}>{w}</li>)}</ul>
            </div>
          </div>
        )}

        {loading ? (
          <div className="loading-row">
            <span className="spinner" />
            Loading mapping schema…
          </div>
        ) : (
          <div className="mapping-layout">
            {/* LEFT — source fields */}
            <div>
              <FieldsPanel
                title="Source Fields"
                icon="⚡"
                groups={sourceGroups}
              />
            </div>

            {/* CENTER — mapping rows */}
            <div>
              <div className="card">
                <div className="card-header">
                  <div className="card-title">
                    <div className="card-title-icon">⇄</div>
                    Mappings
                    <span style={{ marginLeft: 6, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 20, padding: '1px 8px', fontSize: 11, color: 'var(--text-2)', fontWeight: 600 }}>
                      {mappings.length}
                    </span>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={addMapping}>+ Add Row</button>
                </div>

                {mappings.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">⇄</div>
                    <p>No mappings configured yet.</p>
                    <p style={{ fontSize: 12 }}>Add a row to map source fields to target fields.</p>
                    <button className="btn btn-secondary btn-sm" onClick={addMapping} style={{ marginTop: 10 }}>
                      + Add First Mapping
                    </button>
                  </div>
                ) : (
                  <div>
                    {mappings.map((m, i) => (
                      <MappingRow
                        key={i}
                        mapping={m}
                        index={i}
                        allSources={allSources}
                        targetFields={schema.targetFields}
                        onUpdate={(field, value) => updateMapping(i, field, value)}
                        onRemove={() => removeMapping(i)}
                      />
                    ))}
                  </div>
                )}

                {mappings.length > 0 && (
                  <div className="actions-footer" style={{ paddingTop: 16, marginTop: 4 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-2)' }}>
                      {mappings.filter(m => m.sourcePath && m.targetPath).length} of {mappings.length} rows complete
                    </span>
                    <div className="spacer" />
                    <button className="btn btn-ghost btn-sm" onClick={() => setMappings([])}>Clear All</button>
                    <button className="btn btn-primary" onClick={saveMappings} disabled={saving}>
                      {saving ? <><span className="spinner" style={{ width: 13, height: 13, borderWidth: 2 }} />Saving…</> : '✓ Save Mappings'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — target fields */}
            <div>
              <FieldsPanel
                title="Target Fields"
                icon="◎"
                singleList={schema.targetFields}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
