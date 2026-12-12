import assert from 'node:assert/strict'
import { readInstalledReport, maxDiagnosticBytes } from '../src/data/installedReport.ts'
const legacy = { schemaVersion: 1, kind: 'installed-state', authority: 'DIAGNOSTIC_ONLY', readOnly: true,
  status: 'READY', runtime: { mcpVersion: '0.2.36+corp.1', pythonExecutable: 'private' },
  sources: { knowledgeV3: { status: 'READY', revision: 92, path: 'private' }, private: { status: 'hidden' } } }
const parse = report => readInstalledReport(JSON.stringify(report))
assert.equal(parse(legacy).sources.length, 1)
const withActions = parse({ ...legacy, nextActions: [{ code: 'CHECK_KNOWLEDGE_READER', action: 'private' },
  { code: 'UNKNOWN_ACTION' }, { code: 'CHECK_KNOWLEDGE_READER' }, null] })
assert.deepEqual(withActions.guidance, ['CHECK_KNOWLEDGE_READER'])
assert.equal(JSON.stringify(withActions).includes('private'), false)
assert.equal(parse(legacy).comparison, '—')
assert.equal(JSON.stringify(parse(legacy)).includes('private'), false)
assert.equal(parse({ ...legacy, knowledgeStates: { comparison: { status: 'BEHIND' } } }).comparison, 'BEHIND')
for (const bad of [{ status: null }, { readOnly: false }, { diagnosticVersion: 2 }, { authority: 'EXECUTE' },
  { sources: { osv: [] } }, { payload: 'ю'.repeat(maxDiagnosticBytes) }]) {
  assert.throws(() => parse({ ...legacy, ...bad }))
}
console.log('Installed diagnostics display contract passed')
