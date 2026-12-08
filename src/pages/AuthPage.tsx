import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, Leaf, Heart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const USERS = [
  {
    key: 'matthieu',
    label: 'Matthieu',
    initial: 'M',
    color: 'bg-olive',
    hoverColor: 'hover:bg-olive/90',
    ringColor: 'focus-visible:ring-olive',
  },
  {
    key: 'stephanie',
    label: 'Stéphanie',
    initial: 'S',
    color: 'bg-terracotta',
    hoverColor: 'hover:bg-terracotta/90',
    ringColor: 'focus-visible:ring-terracotta',
  },
] as const

export default function AuthPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (userKey: string) => {
    setLoading(userKey)
    setError(null)

    try {
      const { data, error: fnError } = await supabase.functions.invoke('user-auth', {
        body: { user: userKey },
      })

      if (fnError || !data?.access_token) {
        setError('Connexion impossible. Réessaie dans un instant.')
        setLoading(null)
        return
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      })

      if (sessionError) {
        setError('Connexion impossible. Réessaie dans un instant.')
        setLoading(null)
        return
      }

      navigate('/')
    } catch {
      setError('Connexion impossible. Réessaie dans un instant.')
      setLoading(null)
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center px-4">
      {/* Background */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(160deg, #E8E0CC 0%, #F6F0E4 40%, #EDE8D8 70%, #DDD5C2 100%)',
        }}
      />
      <div
        aria-hidden
        className="absolute top-0 right-0 w-96 h-96 opacity-10 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at top right, #747D50 0%, transparent 70%)' }}
      />
      <div
        aria-hidden
        className="absolute bottom-0 left-0 w-72 h-72 opacity-10 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at bottom left, #C17950 0%, transparent 70%)' }}
      />
      <Leaf aria-hidden className="absolute top-8 right-12 w-16 h-16 text-olive opacity-20 rotate-45 pointer-events-none" />
      <Leaf aria-hidden className="absolute bottom-12 left-8 w-12 h-12 text-olive opacity-15 -rotate-12 pointer-events-none" />
      <Leaf aria-hidden className="absolute top-1/3 left-6 w-8 h-8 text-terracotta opacity-10 rotate-90 pointer-events-none" />

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-sm"
      >
        <div className="bg-white/70 backdrop-blur-md rounded-2xl shadow-xl border border-white/80 overflow-hidden">
          {/* Header */}
          <div className="px-8 pt-10 pb-8 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Heart className="w-5 h-5 text-terracotta fill-terracotta" />
              <Heart className="w-3 h-3 text-terracotta/60 fill-terracotta/60" />
            </div>
            <h1 className="font-serif text-3xl text-gray-800 tracking-wide mb-1">
              La Dolce Vita
            </h1>
            <p className="text-xs text-gray-400 tracking-widest uppercase font-light mt-1">
              Matthieu &amp; Stéphanie · 2026
            </p>
          </div>

          {/* Profile picker */}
          <div className="px-8 pb-10 space-y-3">
            <p className="text-center text-sm text-gray-500 mb-6">Qui es-tu&nbsp;?</p>

            {USERS.map((user) => (
              <motion.button
                key={user.key}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleLogin(user.key)}
                disabled={loading !== null}
                className={`
                  w-full flex items-center gap-4 px-5 py-4 rounded-xl
                  ${user.color} ${user.hoverColor}
                  text-white font-medium transition-all duration-150
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${user.ringColor}
                  disabled:opacity-60 disabled:cursor-not-allowed
                  shadow-sm hover:shadow-md
                `}
              >
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-lg font-bold shrink-0">
                  {loading === user.key
                    ? <Loader2 className="w-5 h-5 animate-spin" />
                    : user.initial
                  }
                </div>
                <span className="text-base">{user.label}</span>
              </motion.button>
            ))}

            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-xs text-red-500 pt-2"
              >
                {error}
              </motion.p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
