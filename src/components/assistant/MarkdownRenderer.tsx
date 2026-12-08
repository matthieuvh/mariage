/** Minimal markdown renderer: **bold**, line breaks, code blocks */
interface MarkdownRendererProps {
  content: string
  className?: string
}

export default function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  // Split into code blocks and prose
  const parts = content.split(/(```[\s\S]*?```)/g)

  return (
    <div className={`space-y-2 ${className}`}>
      {parts.map((part, i) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const inner = part.replace(/^```[a-z]*\n?/, '').replace(/\n?```$/, '')
          return (
            <pre key={i} className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
              {inner}
            </pre>
          )
        }

        // Process inline bold and line breaks
        const lines = part.split('\n')
        return (
          <div key={i} className="space-y-1">
            {lines.map((line, li) => {
              if (!line.trim() && li > 0) return <br key={li} />

              // Parse **bold** inline
              const segments = line.split(/(\*\*[^*]+\*\*)/g)
              return (
                <p key={li} className="leading-relaxed">
                  {segments.map((seg, si) => {
                    if (seg.startsWith('**') && seg.endsWith('**')) {
                      return <strong key={si}>{seg.slice(2, -2)}</strong>
                    }
                    return <span key={si}>{seg}</span>
                  })}
                </p>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
