import { Hono } from 'hono'
import { handleImageUpload } from './routes/image'

const app = new Hono()

app.post('/image', handleImageUpload)

if (!Bun.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set')
}

export default {
    port: 3000,
    fetch: app.fetch,
}
