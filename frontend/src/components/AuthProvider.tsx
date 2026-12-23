import axios from 'axios'
import { useEffect } from 'react'
import { toast } from 'sonner'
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
    .catch(async (error: unknown) => {
      useAppStore.getState().clearStudent()

      if (
        axios.isAxiosError(error) &&
        (error.response?.status === 401 || error.response?.status === 403)
      ) {
        await supabase.auth.signOut()
        useAuthStore.getState().setSession(null)
        toast.error(
          error.response?.status === 403
            ? 'This account is not authorized'
            : 'Session expired. Please sign in again.',
        )
      }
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
    } = supabase.auth.onAuthStateChange((event, session) => {
      // On sign-out or account switch, clear persisted state immediately so
      // the previous user's studentId is never sent with the new session.
      if (event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        useAppStore.getState().clearStudent()
      }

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
