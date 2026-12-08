import { useEffect } from 'react'
import { X, ZoomIn } from 'lucide-react'

interface LightboxProps {
  url: string
  onClose: () => void
}

export default function Lightbox({ url, onClose }: LightboxProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/30 rounded-full p-2 transition-colors"
      >
        <X size={20} />
      </button>
      <img
        src={url}
        alt="Inspiration"
        className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
        onClick={e => e.stopPropagation()}
      />
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-4 right-4 flex items-center gap-1.5 text-white/70 hover:text-white text-xs bg-black/30 px-3 py-1.5 rounded-full transition-colors"
        onClick={e => e.stopPropagation()}
      >
        <ZoomIn size={12} />
        Ouvrir en plein écran
      </a>
    </div>
  )
}
