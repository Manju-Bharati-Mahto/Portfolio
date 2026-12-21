"use client"
import { useCallback, useRef, useState } from 'react'
import { FileText, Trash2, Upload, X } from 'lucide-react'
import { Overlay, ask, useLoad } from '../host'
import { deleteDocument, listDocuments, openDocument, uploadDocument, type RagDocument } from '../data/rag'

export default function DocumentsModal({ onClose }: { onClose: () => void }) {
  const [docs, setDocs] = useState<RagDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(() => {
    listDocuments().then(setDocs)
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load documents'))
      .finally(() => setLoading(false))
  }, [])
  useLoad(load)

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true); setError(null)
    try {
      for (const f of Array.from(files)) await uploadDocument(f)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function remove(filename: string) {
    if (!(await ask(`Remove "${filename}" from the knowledge base?`))) return
    setDocs(prev => prev.filter(d => d.filename !== filename))
    await deleteDocument(filename)
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="hub-card w-full max-w-lg max-h-[80cqh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3 shrink-0">
          <h2 className="text-base text-(--c-foreground)">Knowledge base documents</h2>
          <button onClick={onClose} className="p-1 rounded-[12px] text-(--c-muted-foreground) hover:bg-(--c-accent)" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="flex flex-col items-center justify-center gap-1 border-2 border-dashed border-(--c-border) rounded-xl px-4 py-6 cursor-pointer hover:bg-(--c-accent)/40 transition-colors mb-3 shrink-0">
          <Upload className="w-5 h-5 text-(--c-muted-foreground)" />
          <span className="text-sm text-(--c-foreground)">{uploading ? 'Uploading…' : 'Click to upload a document'}</span>
          <span className="text-[11px] text-(--c-muted-foreground)">TXT, CSV or MD. The file is read in this browser and goes nowhere.</span>
          <input ref={fileRef} type="file" multiple accept=".txt,.csv,.md" className="sr-only"
            disabled={uploading} onChange={e => onFiles(e.target.files)} />
        </label>

        {error && <p className="text-xs text-(--c-destructive) mb-2 shrink-0">{error}</p>}

        <div className="flex-1 min-h-0 overflow-auto">
          {loading ? (
            <p className="text-xs text-(--c-muted-foreground) px-1 py-2">Loading…</p>
          ) : docs.length === 0 ? (
            <p className="text-xs text-(--c-muted-foreground) px-1 py-2">No documents yet. Upload one above.</p>
          ) : (
            <ul className="space-y-1">
              {docs.map(d => (
                <li key={d.filename} className="flex items-center gap-2 px-2 py-1.5 rounded-[12px] hover:bg-(--c-accent)/40">
                  <FileText className="w-3.5 h-3.5 shrink-0 text-(--c-muted-foreground)" />
                  <button onClick={() => { void openDocument(d.filename).catch((e: Error) => setError(e.message)) }}
                    className="flex-1 truncate text-left text-xs text-(--c-foreground) hover:underline" title={d.filename}>
                    {d.filename}
                  </button>
                  <button onClick={() => remove(d.filename)} className="text-(--c-muted-foreground) hover:text-(--c-destructive) shrink-0" aria-label={`Delete ${d.filename}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Overlay>
  )
}
