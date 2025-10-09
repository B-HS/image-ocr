import type { Context } from 'hono'
import { MAX_IMAGE_SIZE_MB } from '../config/constants'
import { resizeImageForAPI } from '../utils/image'
import { callGeminiAPI } from '../services/gemini'
import { renderTextOnImage } from '../services/renderer'

export const handleImageUpload = async (c: Context) => {
    try {
        const formData = await c.req.formData()
        const imageFile = formData.get('image')

        if (!imageFile || !(imageFile instanceof File)) {
            return c.json({ error: 'No image file provided' }, 400)
        }

        console.log('API Started', imageFile)

        const arrayBuffer = await imageFile.arrayBuffer()
        const originalBuffer = Buffer.from(arrayBuffer)

        const fileSizeMB = originalBuffer.length / (1024 * 1024)
        if (fileSizeMB > MAX_IMAGE_SIZE_MB) {
            return c.json({ error: `File size exceeds ${MAX_IMAGE_SIZE_MB}MB limit` }, 413)
        }

        const { resizedBuffer, resizedWidth, resizedHeight, originalWidth, originalHeight } = await resizeImageForAPI(originalBuffer)

        const { processedImageWidth, processedImageHeight, translations } = await callGeminiAPI(resizedBuffer, resizedWidth, resizedHeight)

        const renderedImageBuffer = await renderTextOnImage(originalBuffer, translations, originalWidth, originalHeight)

        return new Response(new Uint8Array(renderedImageBuffer), {
            status: 200,
            headers: {
                'Content-Type': 'image/png',
            },
        })
    } catch (error) {
        return c.json(
            {
                error: 'Failed to process image',
                details: error instanceof Error ? error.message : 'Unknown error',
            },
            500,
        )
    }
}
