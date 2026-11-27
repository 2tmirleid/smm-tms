import { TOAST } from '@/utils/consts'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const PASSWORD_RULES = [
    { message: TOAST.DESCRIPTIONS.AUTH.PASSWD_LENGTH,    test: (v) => v.length >= 8 && v.length <= 16 },
    { message: TOAST.DESCRIPTIONS.AUTH.PASSWD_UPPERCASE, test: (v) => /[A-Z]/.test(v) },
    { message: TOAST.DESCRIPTIONS.AUTH.PASSWD_SPECIAL,   test: (v) => /[!@#$%^&*]/.test(v) },
    { message: TOAST.DESCRIPTIONS.AUTH.PASSWD_LATIN,     test: (v) => /^[A-Za-z0-9!@#$%^&*]+$/.test(v) },
]

export const isValidEmail = (v) => EMAIL_RE.test(v)

export function validatePassword(v) {
    return PASSWORD_RULES.filter((rule) => !rule.test(v)).map((rule) => rule.message)
}