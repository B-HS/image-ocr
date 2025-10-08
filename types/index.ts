export interface BoundingBox {
    topLeft: { x: number; y: number }
    topRight: { x: number; y: number }
    bottomRight: { x: number; y: number }
    bottomLeft: { x: number; y: number }
}

export interface TranslationResult {
    originalText: string
    translatedText: string
    boundingBox: BoundingBox
    textDirection: 'horizontal' | 'vertical'
}

export interface ProcessedSizeInfo {
    processedImageWidth: number
    processedImageHeight: number
}

export interface ResizedImageData {
    resizedBuffer: Buffer
    resizedWidth: number
    resizedHeight: number
    originalWidth: number
    originalHeight: number
}

export interface GeminiAPIResponse {
    processedImageWidth: number
    processedImageHeight: number
    translations: TranslationResult[]
}
