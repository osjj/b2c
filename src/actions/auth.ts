'use server'

import { signIn, signOut } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getPathname } from '@/i18n/navigation'
import type { CopyTranslator } from '@/i18n/messages'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

const registerSchema = (t: CopyTranslator<'Static'>) => z.object({
  name: z.string().min(2, t('shortName')),
  email: z.string().email(t('invalidEmail')),
  password: z.string().min(6, t('shortPassword')),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: t('passwordMismatch'),
  path: ['confirmPassword'],
})

export type LoginState = {
  error?: string
  success?: boolean
}

export type RegisterState = {
  error?: string
  errors?: Record<string, string[]>
  success?: boolean
}

export async function login(
  prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const callback = formData.get('callbackUrl')
  const callbackUrl = typeof callback === 'string' && callback.startsWith('/') && !callback.startsWith('//') && !callback.includes('\\')
    ? callback : getPathname({ href: '/', locale: await getLocale() })

  const t = await getTranslations('Static')
  const result = loginSchema.safeParse({ email, password })
  if (!result.success) {
    return { error: t('invalidCredentials') }
  }

  try {
    await signIn('credentials', {
      email,
      password,
      redirect: false,
    })
  } catch (error) {
    return { error: t('invalidCredentials') }
  }

  redirect(callbackUrl)
}

export async function register(
  prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirmPassword') as string

  const t = await getTranslations('Static')
  const result = registerSchema(t).safeParse({
    name,
    email,
    password,
    confirmPassword,
  })

  if (!result.success) {
    return {
      errors: result.error.flatten().fieldErrors,
    }
  }

  // Check if user exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  })

  if (existingUser) {
    return { error: t('emailExists') }
  }

  // Create user
  const hashedPassword = await hash(password, 12)
  await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: 'CUSTOMER',
    },
  })

  const locale = await getLocale()
  // Auto login
  try {
    await signIn('credentials', {
      email,
      password,
      redirect: false,
    })
  } catch {
    // If auto-login fails, just redirect to login page
    redirect(getPathname({ href: { pathname: '/login', query: { registered: 'true' } }, locale }))
  }

  redirect(getPathname({ href: '/', locale }))
}

export async function logout() {
  await signOut({ redirectTo: getPathname({ href: '/', locale: await getLocale() }) })
}
