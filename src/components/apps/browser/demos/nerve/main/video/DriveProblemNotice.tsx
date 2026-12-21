"use client"
import { Link, useAuth } from '../host'
import { AlertCircle, HardDrive } from 'lucide-react'
import type { DriveErrorCode } from '../data/video'

const CAN_OPEN_DRIVE_PAGE = ['super_admin', 'admin', 'outreach_manager']

export default function DriveProblemNotice({ message, code }: { message: string; code: DriveErrorCode | null }) {
  const { role } = useAuth()
  const canReconnect = !!role && CAN_OPEN_DRIVE_PAGE.includes(role)
  return (
    <div className="hub-card bg-rose-50 border-rose-200 flex items-start gap-2 text-sm text-rose-900">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <div className="space-y-2 min-w-0">
        <p>{message}</p>
        {code && canReconnect && (
          <Link to="/outreach/video/drive"
            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-[12px] bg-rose-600 text-white hover:opacity-90">
            <HardDrive className="w-3.5 h-3.5" /> Open Video Workflow → Google Drive
          </Link>
        )}
        {code && !canReconnect && <p className="text-xs">{whoToAsk(code)}</p>}
      </div>
    </div>
  )
}

function whoToAsk(code: DriveErrorCode): string {
  if (code === 'drive_not_connected') return 'Ask an outreach Admin or Manager to connect Google Drive.'
  if (code === 'drive_unavailable') return 'Try again in a moment. If it keeps happening, ask an outreach Admin or Manager to reconnect Google Drive.'
  return 'Ask an outreach Admin or Manager to reconnect Google Drive.'
}
