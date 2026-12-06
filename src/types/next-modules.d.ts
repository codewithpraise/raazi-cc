declare module 'next/server.js' {
  export * from 'next/server'
}

declare module 'next/types.js' {
  export type { Metadata, ResolvingMetadata, Viewport, ResolvingViewport } from 'next/dist/lib/metadata/types/metadata-interface'
}

declare module 'next' {
  export type { Metadata, ResolvingMetadata, Viewport, ResolvingViewport } from 'next/dist/lib/metadata/types/metadata-interface'
  export type { MetadataRoute } from 'next/dist/lib/metadata/types/manifest-types'
  export { default } from 'next/dist/types'
}
