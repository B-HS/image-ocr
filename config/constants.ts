export const GEMINI_API_KEY = Bun.env.GEMINI_API_KEY
export const GEMINI_MODEL = 'gemini-2.5-flash-lite'

export const MAX_IMAGE_SIZE_MB = 7
export const API_MAX_WIDTH = 600
export const API_MAX_HEIGHT = 600
export const API_MAX_PIXELS = 400000

export const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`
