import { API_URL } from '../config/constants'
import { getPromptWithImageSize } from '../prompts/ocr-prompt'
import type { GeminiAPIResponse, ProcessedSizeInfo, TranslationResult } from '../types'

export const callGeminiAPI = async (imageBuffer: Buffer, imageWidth: number, imageHeight: number): Promise<GeminiAPIResponse> => {
    const base64Image = imageBuffer.toString('base64')
    const promptWithSize = getPromptWithImageSize(imageWidth, imageHeight)

    const requestBody = {
        contents: [
            {
                parts: [
                    {
                        inline_data: {
                            mime_type: 'image/jpeg',
                            data: base64Image,
                        },
                    },
                    { text: promptWithSize },
                ],
            },
        ],
        generationConfig: {
            responseMimeType: 'application/json',
        },
    }

    console.time('⏱️  Gemini API 호출 시간')
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
        console.timeEnd('⏱️  Gemini API 호출 시간')
        throw new Error(`Gemini API error: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    console.timeEnd('⏱️  Gemini API 호출 시간')

    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error('Invalid Gemini API response structure')
    }

    let resultText = data.candidates[0].content.parts[0].text

    if (resultText.startsWith('```json')) {
        resultText = resultText.replace(/^```json\s*\n?/, '').replace(/\n?```\s*$/, '')
    } else if (resultText.startsWith('```')) {
        resultText = resultText.replace(/^```\s*\n?/, '').replace(/\n?```\s*$/, '')
    }

    const parsedResult = JSON.parse(resultText)

    if (!Array.isArray(parsedResult) || parsedResult.length === 0) {
        throw new Error('API response is not a valid array')
    }

    const sizeInfo = parsedResult[0] as ProcessedSizeInfo

    if (!sizeInfo.processedImageWidth || !sizeInfo.processedImageHeight) {
        throw new Error('Missing processedImageWidth or processedImageHeight in response')
    }

    const translations = parsedResult.slice(1).map((item: TranslationResult) => {
        if (!item.textDirection) {
            const bbox = item.boundingBox
            const width = Math.abs(bbox.topRight.x - bbox.topLeft.x)
            const height = Math.abs(bbox.bottomLeft.y - bbox.topLeft.y)
            item.textDirection = height > width * 1.5 ? 'vertical' : 'horizontal'
        }

        return item
    })

    return {
        processedImageWidth: sizeInfo.processedImageWidth,
        processedImageHeight: sizeInfo.processedImageHeight,
        translations,
    }
}
