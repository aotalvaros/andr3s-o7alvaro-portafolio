"use client"

import { useCallback, useSyncExternalStore } from "react"

const STORAGE_KEY = 'has-visited'

// localStorage no avisa cambios en la misma pestaña: se notifica a mano en markAsVisited.
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): boolean {
  try {
    return !localStorage.getItem(STORAGE_KEY)
  } catch {
    // Almacenamiento bloqueado (modo privado, etc.): no mostrar la intro.
    return false
  }
}

// null = aún no se sabe (render del servidor e hidratación). Evita mostrar
// contenido solo-cliente antes de tiempo.
function getServerSnapshot(): null {
  return null
}

/**
 * Hook para manejar la primera visita del usuario
 *
 * @description
 * Este hook detecta si es la primera vez que un usuario visita la aplicación
 * usando localStorage para persistir el estado entre sesiones.
 * En el servidor y durante la hidratación devuelve `isFirstVisit: null`.
 *
 * @example
 * ```tsx
 * const { isFirstVisit, markAsVisited } = useFirstVisit()
 *
 * // Mostrar tutorial solo en primera visita
 * if (isFirstVisit) {
 *   return <WelcomeTutorial onComplete={markAsVisited} />
 * }
 *
 * // Mostrar onboarding
 * {isFirstVisit && (
 *   <OnboardingModal onClose={markAsVisited} />
 * )}
 * ```
 *
 * @returns {Object} Objeto con isFirstVisit (boolean | null) y función markAsVisited
 *
 * @future-use
 * - Tutorial de primera visita
 * - Onboarding de usuarios nuevos
 * - Analytics de nuevos usuarios
 * - Tours guiados de la interfaz
 */
export function useFirstVisit() {
  const isFirstVisit: boolean | null = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const markAsVisited = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, 'true')
    } catch {
      // Si no se puede guardar, la intro se volverá a mostrar en la próxima visita.
    }
    listeners.forEach((listener) => listener())
  }, [])

  return {
    isFirstVisit,
    markAsVisited
  }
}
