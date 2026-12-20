import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type AppState = {
  studentId: string | null
  setStudentId: (studentId: string) => void
  clearStudent: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      studentId: null,
      setStudentId: (studentId) => set({ studentId }),
      clearStudent: () => set({ studentId: null }),
    }),
    {
      name: 'ojt-dtr-app',
    },
  ),
)
