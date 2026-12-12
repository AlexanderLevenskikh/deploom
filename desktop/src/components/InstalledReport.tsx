import { Activity } from 'lucide-react'
import { useRef, useState } from 'react'
import { useLanguage } from '../i18n'
import { maxDiagnosticBytes, readInstalledReport } from '../data/installedReport'
import './InstalledReport.css'

export function InstalledReport() {
  const { text } = useLanguage()
  const modal = useRef<HTMLDialogElement>(null)
  const request = useRef(0)
  const [report, setReport] = useState<ReturnType<typeof readInstalledReport>>()
  const [invalid, setInvalid] = useState(false)
  const title = text('Локальная диагностика DepLoom', 'Local DepLoom diagnostics')
  function clear() {
    request.current++
    setReport(undefined)
    setInvalid(false)
  }
  async function load(file: File) {
    clear()
    const id = request.current
    try {
      if (file.size > maxDiagnosticBytes) throw Error('SIZE')
      const data = readInstalledReport(await file.text())
      if (id === request.current) setReport(data)
    } catch {
      if (id === request.current) setInvalid(true)
    }
  }
  return <>
    <button className="icon-button" title={title} aria-label={title} onClick={() => modal.current?.showModal()}><Activity size={17} /></button>
    <dialog ref={modal} className="installed-report" aria-labelledby="installed-title" onClose={clear}>
      <h2 id="installed-title">{title}</h2>
      <p>{text('Отчёт описывает установку на момент экспорта. Актуальность публикации и работа проекта здесь не проверяются.',
        'This local export describes the installation at export time. Publisher freshness and project checks are outside its scope.')}</p>
      <code>deploom diagnose --json &gt; deploom-diagnostics.json</code>
      <p><label>{text('Открыть JSON до 128 КиБ', 'Open JSON up to 128 KiB')}<br />
        <input type="file" accept=".json,application/json" onChange={event => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void load(file)
        }} />
      </label></p>
      {invalid && <p role="alert">{text('Проверьте размер и формат отчёта.', 'Check the file size and report format.')}</p>}
      {report && <div aria-live="polite">
        <p>CLI {report.cli} · MCP {report.mcp} · Core {report.core} · {report.status}</p>
        <p>{text('Выбранная ревизия', 'Selected revision')} {report.revision} · {text('Контрольная', 'Baseline')} {report.baseline} · {report.comparison} · v4 {report.reader}</p>
        {report.guidance.includes('CHECK_KNOWLEDGE_READER') && <p>{text(
          'Проверьте выбранный профиль и поддержку v4. После обновления перезапустите клиент.',
          'Check the selected profile and v4 support. Restart the client after upgrading.',
        )}</p>}
        {report.guidance.includes('KNOWLEDGE_BEHIND_BASELINE') && <p>{text(
          'Проверьте результат последнего обновления базы и сетевую политику.',
          'Review the last knowledge refresh and the network policy.',
        )}</p>}
        {report.guidance.includes('TYPED_READER_NOT_ACTIVATED') && <p>{text(
          'Поддержка v4 доступна. Для активации требуется отдельное разрешённое обновление базы.',
          'This reader supports v4. Activation requires a separate authorized refresh.',
        )}</p>}
        <table><thead><tr><th>{text('Источник', 'Source')}</th><th>{text('Состояние', 'Status')}</th><th>{text('Ревизия', 'Revision')}</th><th>{text('Свежесть или причина', 'Freshness or reason')}</th></tr></thead>
          <tbody>{report.sources.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{row.status}</td><td>{row.revision}</td><td>{row.freshness}</td></tr>)}</tbody>
        </table>
      </div>}
      <form method="dialog"><button className="button">{text('Закрыть', 'Close')}</button></form>
    </dialog>
  </>
}
