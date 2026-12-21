"use client"
import { Ext, ask, useLoad } from '../host'
import { useCallback, useState } from 'react'
import {
  HardDrive, CheckCircle2, AlertCircle, Loader2, ExternalLink, RefreshCw, LogIn, Unplug, FolderOpen,
} from 'lucide-react'
import {
  getDriveStatus, setDriveAccount, connectDrive, chooseDriveFolder,
  disconnectDrive, syncAllToDrive, formatWhen, type DriveStatus,
} from '../data/video'

export default function VideoDrive() {
  const [status, setStatus] = useState<DriveStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setStatus(await getDriveStatus())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the Drive settings.')
    }
  }, [])

  useLoad(refresh)

  async function run(key: string, fn: () => Promise<unknown>, done?: string) {
    setBusy(key)
    setError(null)
    setNotice(null)
    try {
      await fn()
      if (done) setNotice(done)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  const connect = () => run('connect', connectDrive, 'Google Drive connected. The demo did this here, without opening Google.')

  if (!status) {
    return (
      <div className="animate-fade-in space-y-5">
        <Header />
        {error
          ? <Banner kind="error">{error}</Banner>
          : <div className="hub-card text-center py-12 text-sm text-(--c-muted-foreground)">
              <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading…
            </div>}
      </div>
    )
  }

  return (
    <div className="animate-fade-in space-y-5 max-w-3xl">
      <Header />

      {error && <Banner kind="error">{error}</Banner>}
      {notice && <Banner kind="ok">{notice}</Banner>}
      <div className="hub-card space-y-3">
        {status.connected ? (
          <div className="space-y-2">
            <div className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
              <p className="text-(--c-foreground)">
                <b>Connected</b> as <span className="font-mono">{status.account_email}</span>
                {status.connected_at && <> · since {formatWhen(status.connected_at)}</>}
                {status.connected_by_name && <> · by {status.connected_by_name}</>}
              </p>
            </div>
            {status.folder && (
              <div className="flex items-center gap-2 flex-wrap text-sm pl-6">
                <span className="text-(--c-muted-foreground)">Folder:</span>
                <b className="text-(--c-foreground)">{status.folder.name ?? status.default_folder_name}</b>
                {status.folder.url && (
                  <Ext href={status.folder.url} target="_blank" rel="noopener noreferrer"
                    className="text-xs px-2.5 py-1 rounded-[12px] bg-blue-100 text-blue-700 hover:opacity-80 inline-flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" /> Open in Drive
                  </Ext>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-start gap-2 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 text-amber-600 shrink-0" />
            <p className="text-(--c-foreground)">
              <b>Not connected yet.</b> Until it is, the video workflow cannot store uploads.
            </p>
          </div>
        )}

        <div className="text-[12px] text-(--c-muted-foreground) border-t border-(--c-border) pt-3">
          Inside the folder, every campaign gets the same layout:
          <pre className="mt-1.5 font-mono text-[11px] leading-5 text-(--c-foreground)/80">{`${status.folder?.name ?? status.default_folder_name}/
└── Social Media Campaigns/
    └── Winter Admissions/
        ├── Videos/      ← uploaded videos, until published
        ├── Captions/    ← one file per video: caption, description, every remark
        └── Published/   ← videos move here when they go out`}</pre>
        </div>
      </div>

      <AccountCard key={status.expected_email} status={status} busy={busy === 'account'}
        onSave={email => run('account', () => setDriveAccount(email), 'Saved.')} />

      <div className="hub-card space-y-3">
        <h2 className="text-sm font-semibold text-(--c-foreground)">
          {status.connected ? 'Reconnect' : 'Sign in with Google'}
        </h2>
        <p className="text-[12px] text-(--c-muted-foreground)">
          Sign in as <span className="font-mono text-(--c-foreground)">{status.expected_email}</span>.
          Google will ask to allow Drive access. Signing in with any other account is refused,
          so videos can never end up in the wrong Drive. In this demo nothing leaves your browser.
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={connect} disabled={busy !== null}
            className="px-4 py-2 rounded-[12px] bg-orange-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 inline-flex items-center gap-2">
            {busy === 'connect' ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            {status.connected ? 'Reconnect with Google' : 'Sign in with Google and connect Drive'}
          </button>
        </div>
      </div>

      {status.connected && (
        <>
          <FolderCard busy={busy === 'folder'} accountEmail={status.account_email}
            onUse={folder => run('folder', () => chooseDriveFolder(folder), 'Folder changed.')} />

          <div className="hub-card space-y-3">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Sync everything to Drive</h2>
            <p className="text-[12px] text-(--c-muted-foreground)">
              The workflow keeps Drive up to date by itself at every step. Use this after connecting,
              or if Drive was unreachable for a while: it rewrites every video’s caption file and
              puts each video in Videos/ or Published/ according to its status.
            </p>
            <button disabled={busy !== null}
              onClick={() => run('sync', async () => {
                const r = await syncAllToDrive()
                setNotice(r.failed.length
                  ? `Synced ${r.synced} video${r.synced === 1 ? '' : 's'}; ${r.failed.length} could not be: ${r.failed.map(f => f.title).join(', ')}.`
                  : `Synced ${r.synced} video${r.synced === 1 ? '' : 's'} to Drive.`)
              })}
              className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-foreground) hover:bg-(--c-accent) disabled:opacity-40 inline-flex items-center gap-2">
              {busy === 'sync' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Sync now
            </button>
          </div>

          <div className="hub-card space-y-3">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Disconnect</h2>
            <p className="text-[12px] text-(--c-muted-foreground)">
              The folder and everything in it stays in Drive. The workflow stops being able to
              store uploads until an account is connected again.
            </p>
            <button disabled={busy !== null}
              onClick={async () => {
                if (!(await ask('Disconnect Google Drive? Uploads will stop working until it is connected again.'))) return
                void run('disconnect', disconnectDrive, 'Disconnected. Nothing in Drive was deleted.')
              }}
              className="px-4 py-2 rounded-[12px] border border-rose-200 text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-40 inline-flex items-center gap-2">
              <Unplug className="w-4 h-4" /> Disconnect
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function Header() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
        <HardDrive className="w-5 h-5 text-orange-600" />
      </div>
      <div>
        <h1 className="text-xl text-(--c-foreground)">Google Drive</h1>
        <p className="text-sm text-(--c-muted-foreground)">
          Where every campaign’s videos, captions and published work are kept.
        </p>
      </div>
    </div>
  )
}

function Banner({ kind, children }: { kind: 'error' | 'ok'; children: React.ReactNode }) {
  const cls = kind === 'error' ? 'text-rose-600' : 'text-emerald-700'
  const Icon = kind === 'error' ? AlertCircle : CheckCircle2
  return (
    <div className={`hub-card flex items-start gap-2 text-sm ${cls}`}>
      <Icon className="w-4 h-4 mt-0.5 shrink-0" /> <span>{children}</span>
    </div>
  )
}

function AccountCard({ status, busy, onSave }: {
  status: DriveStatus; busy: boolean; onSave: (email: string) => void
}) {
  const [email, setEmail] = useState(status.expected_email)
  const changed = email.trim().toLowerCase() !== status.expected_email

  return (
    <div className="hub-card space-y-2">
      <h2 className="text-sm font-semibold text-(--c-foreground)">The outreach Google account</h2>
      <p className="text-[12px] text-(--c-muted-foreground)">
        The Drive that holds the workflow. Only this account can be connected.
      </p>
      <div className="flex items-center gap-2">
        <input className="hub-input font-mono" aria-label="Google account email" value={email} onChange={e => setEmail(e.target.value)} />
        <button onClick={() => onSave(email)} disabled={busy || !changed || !email.trim()}
          className="px-3 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-foreground) hover:bg-(--c-accent) disabled:opacity-40 shrink-0">
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
      {status.connected && changed && (
        <p className="text-[11px] text-amber-700">
          Changing this does not move anything already in Drive. Reconnect afterwards with the new account.
        </p>
      )}
    </div>
  )
}

function FolderCard({ busy, accountEmail, onUse }: {
  busy: boolean; accountEmail: string | null; onUse: (folder: string) => void
}) {
  const [folder, setFolder] = useState('')
  return (
    <div className="hub-card space-y-2">
      <h2 className="text-sm font-semibold text-(--c-foreground)">Use a different folder</h2>
      <p className="text-[12px] text-(--c-muted-foreground)">
        Paste the link of a folder {accountEmail ?? 'the account'} can open. New uploads go there from
        then on; nothing already in Drive is moved.
      </p>
      <div className="flex items-center gap-2">
        <input className="hub-input" aria-label="Drive folder link" value={folder} onChange={e => setFolder(e.target.value)}
          placeholder="https://drive.google.com/drive/folders/…" />
        <button onClick={() => onUse(folder)} disabled={busy || !folder.trim()}
          className="px-3 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-foreground) hover:bg-(--c-accent) disabled:opacity-40 shrink-0 inline-flex items-center gap-1.5">
          <FolderOpen className="w-4 h-4" /> {busy ? 'Checking…' : 'Use folder'}
        </button>
      </div>
    </div>
  )
}
