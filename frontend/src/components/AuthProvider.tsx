import { useEffect } from 'react'
import { api } from '../services/api'
import { supabase } from '../lib/supabase'
import { useAppStore } from '../store/useAppStore'
import { useAuthStore } from '../store/useAuthStore'
import type { CurrentUser } from '../types/auth'

function syncCurrentUser() {
  return api
    .get<CurrentUser>('/me')
    .then((response) => {
      const studentId = response.data.studentId

      if (studentId) {
        useAppStore.getState().setStudentId(studentId)
      } else {
        useAppStore.getState().clearStudent()
      }
    })
    .catch(() => {
      useAppStore.getState().clearStudent()
    })
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setSession = useAuthStore((state) => state.setSession)
  const setInitialized = useAuthStore((state) => state.setInitialized)

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) {
          return
        }

        setSession(data.session)

        if (data.session) {
          await syncCurrentUser()
        }

        setInitialized(true)
      })
      .catch(() => {
        if (active) {
          setSession(null)
          setInitialized(true)
        }
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)

      if (session) {
        void syncCurrentUser()
      } else {
        useAppStore.getState().clearStudent()
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [setInitialized, setSession])

  return children
}
