import type { AppRole } from '@/lib/demos/nerve-main'
import { useAuth } from '../host'
import { canUseTab, useOutreachAccess } from '../portal'
import type { VideoRole } from '../data/video'

export const NERVE_ROLE_FOR_VIDEO_ROLE: Record<VideoRole, AppRole> = {
  admin: 'admin',
  manager: 'outreach_manager',
  editor: 'outreach_editor',
  publisher: 'outreach_publisher',
}

export const MANAGER_GRANTABLE_ROLES: VideoRole[] = ['editor', 'publisher', 'manager']

export const ALL_VIDEO_ROLES: VideoRole[] = ['admin', 'manager', 'editor', 'publisher']

export function grantableVideoRoles(actorNerveRole: AppRole | null): VideoRole[] {
  if (actorNerveRole === 'super_admin') return ALL_VIDEO_ROLES
  return MANAGER_GRANTABLE_ROLES
}

export function mayAssignVideoRole(actorNerveRole: AppRole | null, target: VideoRole): boolean {
  return grantableVideoRoles(actorNerveRole).includes(target)
}

export function videoRoleOf(nerveRole: AppRole | null): VideoRole | null {
  if (nerveRole === 'super_admin' || nerveRole === 'admin') return 'admin'
  if (nerveRole === 'outreach_manager') return 'manager'
  if (nerveRole === 'outreach_editor') return 'editor'
  if (nerveRole === 'outreach_publisher') return 'publisher'
  return null
}

export const UPLOAD_ROLES: VideoRole[] = ['editor', 'admin']
export const PUBLISH_ROLES: VideoRole[] = ['publisher', 'admin']

export function mayUploadVideos(nerveRole: AppRole | null): boolean {
  const role = videoRoleOf(nerveRole)
  return !!role && UPLOAD_ROLES.includes(role)
}

export function mayPublishVideos(nerveRole: AppRole | null): boolean {
  const role = videoRoleOf(nerveRole)
  return !!role && PUBLISH_ROLES.includes(role)
}

export function useVideoTabEdit(tabs: string | string[], legacy: boolean): boolean {
  const { access } = useOutreachAccess()
  if (!access?.configured) return legacy
  return (Array.isArray(tabs) ? tabs : [tabs]).some(t => canUseTab(access, t, 'edit'))
}

export function hasVideoRole(nerveRole: AppRole | null, roles: VideoRole[]): boolean {
  const role = videoRoleOf(nerveRole)
  return !!role && roles.includes(role)
}

export function useMayUploadVideos(): boolean {
  const { role } = useAuth()
  return useVideoTabEdit('my_videos', mayUploadVideos(role))
}

export function useMayPublishVideos(): boolean {
  const { role } = useAuth()
  return useVideoTabEdit('queue', mayPublishVideos(role))
}
