// Display only the allowlisted fields of a user-selected diagnostic export.
export const maxDiagnosticBytes = 128 * 1024
type Row = Record<string, unknown>
const object = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value)
function label(value: unknown) {
  return typeof value === 'string' && /^[a-zA-Z0-9._+-]{1,96}$/.test(value) ? value : '—'
}
function revision(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? 'r' + value : '—'
}

export function readInstalledReport(raw: string) {
  if (new TextEncoder().encode(raw).length > maxDiagnosticBytes) throw Error('SIZE')
  const data: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''))
  if (!object(data) || data.kind !== 'installed-state' || data.schemaVersion !== 1 ||
      (data.diagnosticVersion !== undefined && data.diagnosticVersion !== 1) ||
      data.authority !== 'DIAGNOSTIC_ONLY' || data.readOnly !== true ||
      typeof data.status !== 'string' || !object(data.sources) || !object(data.runtime)) throw Error('FORMAT')
  const states = object(data.knowledgeStates) ? data.knowledgeStates : {}
  const comparison = object(states.comparison) ? states.comparison : {}
  const selected = object(data.selectedKnowledgeSnapshot) ? data.selectedKnowledgeSnapshot : {}
  const sources = data.sources
  const actions = Array.isArray(data.nextActions) ? data.nextActions : []
  const guidance = ['CHECK_KNOWLEDGE_READER', 'KNOWLEDGE_BEHIND_BASELINE', 'TYPED_READER_NOT_ACTIVATED']
    .filter(code => actions.some(item => object(item) && item.code === code))
  return {
    guidance,
    mcp: label(data.runtime.mcpVersion), core: label(data.runtime.coreVersion),
    cli: object(data.cli) ? label(data.cli.version) : '—', status: label(data.status),
    revision: revision(selected.revision), reader: label(comparison.typedReader),
    baseline: revision(comparison.referenceRevision), comparison: label(comparison.status),
    sources: ['osv', 'knowledgeV4', 'knowledgeV3', 'knowledgeV2', 'knowledgeV1', 'privateKnowledge']
      .filter(name => Object.hasOwn(sources, name)).map(name => {
        const row = sources[name]
        if (!object(row) || typeof row.status !== 'string') throw Error('SOURCE')
        return { name, status: label(row.status), revision: revision(row.revision),
          freshness: label(row.freshness ?? row.reason) }
      }),
  }
}
