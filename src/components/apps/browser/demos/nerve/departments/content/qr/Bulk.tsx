"use client";
import { useState } from 'react'
import { Download, FileSpreadsheet } from 'lucide-react'
import { commitBulk, readBulk, type BulkOp, type BulkRow } from '@/lib/demos/nerve-dept-content-qrrules'
import { parseSpreadsheet } from '@/lib/demos/nerve-main-sheet'
import { saveFile } from '../../../main/host'
import { say } from '../../../main/store'
import { useData, useStep } from '../hooks'
import { plain, solid, tiny } from './bits'

const TEMPLATE = 'external_reference_id,name,url,lifetime,expires,usage,limit,reset\nPOSTER-001,Open day poster,https://nerve.demo/open-day,permanent,,unlimited,,\nLUNCH-014,Lunch coupon,https://nerve.demo/lunch,permanent,,recurring,1,day\n'
const MOST = 500
const DO: Record<BulkOp, string> = { create: 'Create', upsert: 'Create or update', update: 'Update' }

export function BulkImport() {
  const { qr } = useData()
  const { runQr, error, setError } = useStep()
  const [op, setOp] = useState<BulkOp>('create')
  const [file, setFile] = useState<File | null>(null)
  const [rows, setRows] = useState<BulkRow[] | null>(null)
  const [made, setMade] = useState<{ done: number; manifest: string } | null>(null)
  const clear = () => { setRows(null); setMade(null); setError(null) }
  const good = rows?.filter(r => !r.errors.length).length ?? 0
  const bad = rows?.filter(r => r.errors.length) ?? []

  async function validate() {
    if (!file) return
    clear()
    if (!/\.csv$/i.test(file.name)) return setError('The demo reads .csv files. Save your spreadsheet as CSV first.')
    const sheet = parseSpreadsheet(await file.text())
    if (!sheet.rows.length) return setError('No rows were found in that file.')
    if (sheet.rows.length > MOST) return setError(`The demo takes up to ${MOST} rows in one file. This one has ${sheet.rows.length}.`)
    setRows(readBulk(sheet.rows, qr, new Date().toISOString()))
  }
  function commit() {
    if (!rows) return
    let result = { done: 0, manifest: '' }
    if (runQr((q, s) => { const r = commitBulk(q, s, rows, op); result = r; return r.data })) { setMade(result); say(`${result.done} of ${rows.length} rows done.`) }
  }

  return (
    <div className="hub-card space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-(--c-foreground) flex items-center gap-1.5"><FileSpreadsheet className="w-4 h-4" /> Bulk create from spreadsheet</h2>
        <button type="button" onClick={() => saveFile('qr-template.csv', TEMPLATE, 'text/csv')} className="text-xs text-indigo-600 inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Template</button>
      </div>
      <p className="text-[11px] text-(--c-muted-foreground)">Columns: external_reference_id, name, url, lifetime, expires, usage, limit, reset. Up to {MOST} link codes per .csv file. The file is read in this browser only.</p>
      <div className="flex items-center gap-2 flex-wrap">
        <select aria-label="What to do with the rows" className="hub-input !w-44" value={op} onChange={e => { setOp(e.target.value as BulkOp); clear() }}>
          <option value="create">Create new</option><option value="upsert">Create or update</option><option value="update">Update only</option>
        </select>
        <input aria-label="Spreadsheet" type="file" accept=".csv,text/csv" className="hub-input flex-1 min-w-52" onChange={e => { setFile(e.target.files?.[0] ?? null); clear() }} />
      </div>
      {op !== 'create' && <p className="text-[11px] text-(--c-muted-foreground)">Rows are matched on <b>external_reference_id</b>. Each code keeps its printed address.</p>}
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" onClick={() => void validate()} disabled={!file} className={plain}>Validate</button>
        <button type="button" onClick={commit} disabled={!good || !!made} className={solid}>{made ? 'Done' : `${DO[op]} ${good || ''} valid`}</button>
        {made && <button type="button" onClick={() => saveFile('qr-manifest.csv', made.manifest, 'text/csv')} className={tiny}><Download className="w-3.5 h-3.5" /> Manifest</button>}
      </div>
      {rows && (
        <div className="text-xs">
          <p className="text-(--c-muted-foreground) mb-2">{made ? <><b className="text-emerald-600">{made.done}</b> done, </> : <><b>{good}</b> valid, </>}<b className={bad.length ? 'text-rose-600' : ''}>{made ? rows.length - made.done : bad.length}</b> {made ? 'not done' : 'with errors'} of {rows.length} rows.{made && made.done < good && ' The manifest says why.'}</p>
          {bad.length > 0 && (
            <div className="max-h-40 overflow-auto border border-(--c-border) rounded-lg">
              <table className="w-full"><tbody>{bad.map(r => <tr key={r.row} className="border-b border-(--c-border)/60"><td className="px-2 py-1 text-(--c-muted-foreground) whitespace-nowrap">Row {r.row}</td><td className="px-2 py-1">{r.name || '-'}</td><td className="px-2 py-1 text-rose-600">{r.errors.join('; ')}</td></tr>)}</tbody></table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
