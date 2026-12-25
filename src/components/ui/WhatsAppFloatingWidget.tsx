'use client'

import { cn } from '@/lib/utils'
import { useLiveStudioContent, formatWhatsAppHref } from '@/lib/cms/live-studio-client'

interface WhatsAppFloatingWidgetProps {
  locale?: string
}

export function WhatsAppFloatingWidget({ locale = 'en' }: WhatsAppFloatingWidgetProps) {
  const isUrdu = locale === 'ur'
  const studio = useLiveStudioContent()
  const whatsappUrl = formatWhatsAppHref(
    studio?.whatsappOfficialUrl || studio?.contactWhatsApp || 'https://wa.me/923005551943'
  )

  return (
    <div id="raazi-quick-hotline-container" className="raazi-widget-wrapper">
      <a
        id="raazi-floating-hotline"
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'raazi-direct-hotline-btn floating-whatsapp-btn floating-whatsapp-beacon print:hidden select-none cursor-pointer',
          'flex items-center justify-center',
          'w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white',
          'shadow-[0_4px_24px_rgba(37,211,102,0.55)] hover:shadow-[0_6px_32px_rgba(37,211,102,0.85)]',
          'transition-all duration-200 hover:scale-110 active:scale-95'
        )}
        style={{
          position: 'fixed',
          ...(isUrdu
            ? { left: 'clamp(0.75rem, 2.5vw, 2rem)', right: 'auto' }
            : { right: 'clamp(0.75rem, 2.5vw, 2rem)', left: 'auto' }),
          bottom: 'var(--raazi-hotline-bottom, 20px)',
          zIndex: 2147483647,
          display: 'flex',
          visibility: 'visible',
          opacity: 1,
        }}
        aria-label={isUrdu ? 'واٹس ایپ رابطہ' : 'Chat on WhatsApp'}
        title={isUrdu ? 'واٹس ایپ پر رابطہ کریں' : 'Chat on WhatsApp'}
      >
        {/* Official WhatsApp Logo (Speech Bubble + Handset) in Crisp White */}
        <svg
          viewBox="0 0 24 24"
          className="w-8 h-8 fill-white select-none drop-shadow-sm"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.371l-.361-.214-3.732.978.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c0-5.445 4.43-9.874 9.878-9.874 2.64 0 5.122 1.029 6.987 2.894a9.825 9.825 0 012.89 6.98c0 5.446-4.43 9.876-9.878 9.876m8.447-18.318A11.9 11.9 0 0012.049 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.71 1.458h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.49-8.421z" />
        </svg>
      </a>
    </div>
  )
}
