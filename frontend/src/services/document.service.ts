import { api } from './api'
import { supabase } from '../lib/supabase'

const BUCKET_ID = 'dtr-documents'

function safeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
}

export const documentService = {
  async upload(file: File): Promise<void> {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      throw new Error('Authentication required')
    }

    const storagePath = `${session.user.id}/${crypto.randomUUID()}-${safeFileName(
      file.name,
    )}`
    const { error } = await supabase.storage
      .from(BUCKET_ID)
      .upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      })

    if (error) {
      throw error
    }

    await api.post('/documents', {
      storagePath,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    })
  },
}
