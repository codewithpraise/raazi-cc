import type { Access } from 'payload'

/**
 * Access checks for Raazi CMS Role-Based Access Control (RBAC).
 * Roles:
 * - super_admin: Full system control, user management, deletions.
 * - content_admin: Can create, edit, approve, publish, and unpublish content.
 * - editor: Can draft and edit content (cannot delete or manage users).
 * - viewer: Read-only access to drafts and entries.
 */

export const isSuperAdmin: Access = ({ req }) => {
  if (!req.user) return false
  return req.user.role === 'super_admin'
}

export const isContentAdminOrAbove: Access = ({ req }) => {
  if (!req.user) return false
  return req.user.role === 'super_admin' || req.user?.role === 'content_admin'
}

export const isEditorOrAbove: Access = ({ req }) => {
  if (!req.user) return false
  const role = req.user.role
  return role === 'super_admin' || role === 'content_admin' || role === 'editor'
}

export const canReadPublishedOrStaff: Access = ({ req }) => {
  // Authenticated CMS staff can view drafts
  if (req.user) return true
  // Public visitors can only view active/published records
  return { isActive: { equals: true } }
}
