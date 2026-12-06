import { revalidatePath, revalidateTag } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

/**
 * Creates afterChange and afterDelete hooks that revalidate Next.js cache.
 *
 * @param paths Function returning the URLs to revalidate for this document
 * @param tag Optional cache tag to revalidate
 */
export const revalidateCollection = (
  paths: (doc: any) => string[],
  tag?: string,
): {
  afterChange: [CollectionAfterChangeHook]
  afterDelete: [CollectionAfterDeleteHook]
} => {
  const handler = ({ doc }: { doc: any }) => {
    try {
      try {
        const { clearCmsMemoryCache } = require('@/lib/cms')
        if (typeof clearCmsMemoryCache === 'function') clearCmsMemoryCache()
      } catch {}

      if (tag) {
        revalidateTag(tag)
      }
      const targetPaths = paths(doc)
      for (const p of targetPaths) {
        // Revalidate both default English and /ur routes
        revalidatePath(p)
        if (!p.startsWith('/ur')) {
          revalidatePath(`/ur${p === '/' ? '' : p}`)
        }
      }
    } catch (err) {
      // Graceful fallback when invoked outside Next.js request context (e.g. CLI seed scripts)
      console.warn(`[Payload Hook] Revalidation notice for ${tag ?? 'collection'}:`, (err as Error)?.message)
    }
    return doc
  }

  return {
    afterChange: [handler],
    afterDelete: [handler],
  }
}

/**
 * Creates afterChange hook for Payload Globals (SiteSettings, EmergencyBanner, Homepage, Navigation)
 */
export const revalidateGlobal = (
  paths: string[],
  tag?: string,
): {
  afterChange: [GlobalAfterChangeHook]
} => {
  return {
    afterChange: [
      ({ doc }) => {
        try {
          try {
            const { clearCmsMemoryCache } = require('@/lib/cms')
            if (typeof clearCmsMemoryCache === 'function') clearCmsMemoryCache()
          } catch {}

          if (tag) {
            revalidateTag(tag)
          }
          for (const p of paths) {
            revalidatePath(p)
            if (!p.startsWith('/ur')) {
              revalidatePath(`/ur${p === '/' ? '' : p}`)
            }
          }
        } catch (err) {
          console.warn(`[Payload Hook] Global revalidation notice for ${tag ?? 'global'}:`, (err as Error)?.message)
        }
        return doc
      },
    ],
  }
}
