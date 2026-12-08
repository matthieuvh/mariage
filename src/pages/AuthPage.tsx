import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, Lock, Loader2, Leaf, Heart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const loginSchema = z.object({
  email: z.string().email('Adresse email invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
})

const forgotSchema = z.object({
  email: z.string().email('Adresse email invalide'),
})

type LoginFormValues = z.infer<typeof loginSchema>
type ForgotFormValues = z.infer<typeof forgotSchema>

// ---------------------------------------------------------------------------
// Tab type
// ---------------------------------------------------------------------------

type Tab = 'login' | 'forgot'

// ---------------------------------------------------------------------------
// LoginForm
// ---------------------------------------------------------------------------

function LoginForm() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null)
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    })
    if (error) {
      if (error.message.toLowerCase().includes('invalid')) {
        setServerError('Email ou mot de passe incorrect.')
      } else if (error.message.toLowerCase().includes('email')) {
        setServerError('Adresse email non reconnue.')
      } else {
        setServerError('Une erreur est survenue. Veuillez réessayer.')
      }
      return
    }
    navigate('/')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {/* Email */}
      <div>
        <label htmlFor="login-email" className="block text-sm font-medium text-olive-700 mb-1.5">
          Adresse email
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-olive-400 pointer-events-none" />
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            className={`w-full pl-10 pr-4 py-2.5 rounded-lg border bg-white/60 text-sm text-olive-900 placeholder-olive-300 focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive transition ${
              errors.email ? 'border-red-400' : 'border-olive-200'
            }`}
            placeholder="matthieu@email.com"
          />
        </div>
        {errors.email && (
          <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
        )}
      </div>

      {/* Password */}
      <div>
        <label htmlFor="login-password" className="block text-sm font-medium text-olive-700 mb-1.5">
          Mot de passe
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-olive-400 pointer-events-none" />
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
            className={`w-full pl-10 pr-4 py-2.5 rounded-lg border bg-white/60 text-sm text-olive-900 placeholder-olive-300 focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive transition ${
              errors.password ? 'border-red-400' : 'border-olive-200'
            }`}
            placeholder="••••••••"
          />
        </div>
        {errors.password && (
          <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
        )}
      </div>

      {/* Server error */}
      {serverError && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600"
        >
          {serverError}
        </motion.div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-terracotta text-white text-sm font-medium hover:bg-terracotta-600 focus:outline-none focus:ring-2 focus:ring-terracotta/50 transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Connexion en cours…
          </>
        ) : (
          'Se connecter'
        )}
      </button>
    </form>
  )
}

// ---------------------------------------------------------------------------
// ForgotPasswordForm
// ---------------------------------------------------------------------------

function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
  })

  const onSubmit = async (values: ForgotFormValues) => {
    setServerError(null)
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/#/reset-password`,
    })
    if (error) {
      setServerError('Impossible d\'envoyer le lien. Vérifiez l\'adresse email.')
      return
    }
    setSuccess(true)
  }

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-3 py-4"
      >
        <div className="w-12 h-12 rounded-full bg-olive-100 flex items-center justify-center mx-auto">
          <Mail className="w-6 h-6 text-olive" />
        </div>
        <p className="text-sm text-olive-700 font-medium">Lien envoyé !</p>
        <p className="text-xs text-olive-500">
          Vérifiez votre boîte mail et cliquez sur le lien pour réinitialiser votre mot de passe.
        </p>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <p className="text-sm text-olive-600">
        Saisissez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
      </p>

      {/* Email */}
      <div>
        <label htmlFor="forgot-email" className="block text-sm font-medium text-olive-700 mb-1.5">
          Adresse email
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-olive-400 pointer-events-none" />
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            className={`w-full pl-10 pr-4 py-2.5 rounded-lg border bg-white/60 text-sm text-olive-900 placeholder-olive-300 focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive transition ${
              errors.email ? 'border-red-400' : 'border-olive-200'
            }`}
            placeholder="matthieu@email.com"
          />
        </div>
        {errors.email && (
          <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
        )}
      </div>

      {/* Server error */}
      {serverError && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600"
        >
          {serverError}
        </motion.div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-olive text-white text-sm font-medium hover:bg-olive-600 focus:outline-none focus:ring-2 focus:ring-olive/50 transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Envoi en cours…
          </>
        ) : (
          'Envoyer le lien'
        )}
      </button>
    </form>
  )
}

// ---------------------------------------------------------------------------
// AuthPage
// ---------------------------------------------------------------------------

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState<Tab>('login')

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center px-4">
      {/* Background */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(160deg, #E8E0CC 0%, #F6F0E4 40%, #EDE8D8 70%, #DDD5C2 100%)',
        }}
      />

      {/* Botanical decoration — top-right */}
      <div
        aria-hidden
        className="absolute top-0 right-0 w-96 h-96 opacity-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at top right, #747D50 0%, transparent 70%)',
        }}
      />
      {/* Botanical decoration — bottom-left */}
      <div
        aria-hidden
        className="absolute bottom-0 left-0 w-72 h-72 opacity-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at bottom left, #C17950 0%, transparent 70%)',
        }}
      />

      {/* Decorative leaves (SVG-free, CSS only) */}
      <Leaf
        aria-hidden
        className="absolute top-8 right-12 w-16 h-16 text-olive-300 opacity-30 rotate-45 pointer-events-none"
      />
      <Leaf
        aria-hidden
        className="absolute bottom-12 left-8 w-12 h-12 text-olive-400 opacity-20 -rotate-12 pointer-events-none"
      />
      <Leaf
        aria-hidden
        className="absolute top-1/3 left-6 w-8 h-8 text-terracotta opacity-10 rotate-90 pointer-events-none"
      />

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="bg-white/70 backdrop-blur-md rounded-2xl shadow-xl border border-white/80 overflow-hidden">
          {/* Header */}
          <div className="px-8 pt-8 pb-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Heart className="w-5 h-5 text-terracotta fill-terracotta" />
              <Heart className="w-3 h-3 text-terracotta/60 fill-terracotta/60" />
            </div>
            <h1 className="font-serif text-3xl text-olive-800 tracking-wide mb-1">
              La Dolce Vita
            </h1>
            <p className="text-sm text-olive-500 tracking-widest uppercase font-light">
              Notre mariage
            </p>
          </div>

          {/* Tabs */}
          <div className="px-8">
            <div className="flex border-b border-olive-100">
              {(['login', 'forgot'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 pb-3 text-sm font-medium transition-all focus:outline-none ${
                    activeTab === tab
                      ? 'text-olive border-b-2 border-olive -mb-px'
                      : 'text-olive-400 hover:text-olive-600'
                  }`}
                >
                  {tab === 'login' ? 'Se connecter' : 'Mot de passe oublié'}
                </button>
              ))}
            </div>
          </div>

          {/* Form area */}
          <div className="px-8 py-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: activeTab === 'login' ? -16 : 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: activeTab === 'login' ? 16 : -16 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'login' ? <LoginForm /> : <ForgotPasswordForm />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer note */}
          <div className="px-8 pb-6 text-center">
            <p className="text-xs text-olive-400">
              Accès réservé à Matthieu et Stéphanie
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
