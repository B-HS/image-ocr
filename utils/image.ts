import sharp from 'sharp'
import { API_MAX_WIDTH, API_MAX_HEIGHT, API_MAX_PIXELS } from '../config/constants'
import type { ResizedImageData } from '../types'

export const resizeImageForAPI = async (buffer: Buffer): Promise<ResizedImageData> => {
    const image = sharp(buffer)
    const metadata = await image.metadata()

    if (!metadata.width || !metadata.height) {
        throw new Error('Invalid image metadata')
    }

    const originalWidth = metadata.width
    const originalHeight = metadata.height
    const originalPixels = originalWidth * originalHeight

    const widthScale = originalWidth > API_MAX_WIDTH ? API_MAX_WIDTH / originalWidth : 1
    const heightScale = originalHeight > API_MAX_HEIGHT ? API_MAX_HEIGHT / originalHeight : 1
    const pixelScale = originalPixels > API_MAX_PIXELS ? Math.sqrt(API_MAX_PIXELS / originalPixels) : 1

    const scale = Math.min(widthScale, heightScale, pixelScale)

    if (scale >= 1) {
        const jpegBuffer = await image.jpeg({ quality: 85 }).toBuffer()
        return {
            resizedBuffer: jpegBuffer,
            resizedWidth: originalWidth,
            resizedHeight: originalHeight,
            originalWidth,
            originalHeight,
        }
    }

    const resizedWidth = Math.round(originalWidth * scale)
    const resizedHeight = Math.round(originalHeight * scale)

    const resizedBuffer = await image
        .resize(resizedWidth, resizedHeight, {
            fit: 'inside',
            withoutEnlargement: true,
        })
        .jpeg({ quality: 85 })
        .toBuffer()

    return {
        resizedBuffer,
        resizedWidth,
        resizedHeight,
        originalWidth,
        originalHeight,
    }
}
