import { describe, expect, it, vi } from 'vitest'
import { useFormatAuthError } from '@/components/auth/use-auth-error'

vi.mock('react', () => ({ useCallback: (callback: unknown) => callback }))
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => 'localized:' + key }))

describe('auth feedback never renders unrecognized provider details', () => {
  const synthetic = 'PRIVATE_SYNTHETIC_PROVIDER_DETAIL'
  const format = useFormatAuthError()

  it.each([
    synthetic,
    { message: synthetic },
    { error_description: synthetic },
    { msg: synthetic },
    { details: [{ synthetic }] },
    { details: { synthetic } },
    undefined,
    '',
  ])('uses trusted caller fallback for unknown or empty inputs', (err) => {
    expect(format(err, 'caller fallback')).toBe('caller fallback')
  })

  it('uses localized default when caller fallback absent', () => {
    expect(format(synthetic)).toBe('localized:default')
  })

  it.each([
    ['invalid login credentials', 'invalidCredentials'],
    ['email not confirmed', 'emailNotConfirmed'],
    ['user already registered', 'alreadyRegistered'],
    ['weak_password', 'weakPassword'],
    ['signup requires a valid password', 'passwordRequired'],
    ['invalid email', 'invalidEmail'],
    ['database error saving new user', 'profileCreation'],
    ['too many requests', 'rateLimit'],
    ['session expired', 'sessionExpired'],
    ['fetch failed', 'network'],
  ])('preserves recognized feedback and discards extra details', (message, key) => {
    expect(format({ message: message + ' ' + synthetic })).toBe('localized:' + key)
  })
})
