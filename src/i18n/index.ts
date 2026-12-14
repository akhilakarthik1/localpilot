import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Language } from '@/types'
import { en } from './en'
import { te } from './te'

export const LANGUAGE_STORAGE_KEY = 'localpilot_language'

function initialLanguage(): Language {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (stored === 'en' || stored === 'te') return stored
  } catch {
    // localStorage can be unavailable in private browsing — fall back to English.
  }
  return 'en'
}

const startLanguage = initialLanguage()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    te: { translation: te },
  },
  lng: startLanguage,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
})

export function setLanguage(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // ignore
  }
  void i18n.changeLanguage(language)
  document.documentElement.lang = language === 'te' ? 'te' : 'en'
}

document.documentElement.lang = startLanguage === 'te' ? 'te' : 'en'

export function getLanguage(): Language {
  return i18n.language === 'te' ? 'te' : 'en'
}

export default i18n
