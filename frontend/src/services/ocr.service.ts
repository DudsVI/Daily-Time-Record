import { createWorker } from 'tesseract.js'
import {
  getDocument,
  GlobalWorkerOptions,
} from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = pdfWorkerUrl

async function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('Unable to create OCR image'))
      }
    }, 'image/png')
  })
}

async function recognizeImage(
  image: File | Blob | HTMLCanvasElement,
  worker: Awaited<ReturnType<typeof createWorker>>,
): Promise<string> {
  const result = await worker.recognize(image)
  return result.data.text
}

export async function ocrFile(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<string> {
  const worker = await createWorker('eng', 1, {
    logger: (message) => {
      if (message.status === 'recognizing text') {
        onProgress?.(Math.round(message.progress * 100))
      }
    },
  })

  try {
    if (file.type === 'application/pdf') {
      const pdf = await getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
      }).promise
      const texts: string[] = []

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')

        if (!context) {
          throw new Error('Unable to create PDF OCR canvas')
        }

        canvas.width = viewport.width
        canvas.height = viewport.height
        await page.render({
          canvasContext: context,
          viewport,
          canvas,
        }).promise
        const blob = await canvasToBlob(canvas)
        texts.push(await recognizeImage(blob, worker))
        onProgress?.(
          Math.round((pageNumber / pdf.numPages) * 100),
        )
      }

      return texts.join('\n')
    }

    return recognizeImage(file, worker)
  } finally {
    await worker.terminate()
  }
}
