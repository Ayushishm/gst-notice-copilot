import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function localApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '')
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY
      }

      server.middlewares.use(async (req, res, next) => {
        if (req.url !== '/api/extract' && req.url !== '/api/draft') {
          return next()
        }

        let rawBody = ''
        req.on('data', (chunk) => {
          rawBody += chunk
        })
        req.on('end', async () => {
          try {
            req.body = rawBody ? JSON.parse(rawBody) : {}
          } catch {
            req.body = {}
          }

          const wrappedRes = {
            statusCode: 200,
            headers: {},
            status(code) {
              this.statusCode = code
              return this
            },
            setHeader(k, v) {
              this.headers[k] = v
            },
            json(payload) {
              res.statusCode = this.statusCode
              res.setHeader('Content-Type', 'application/json')
              for (const [k, v] of Object.entries(this.headers)) {
                res.setHeader(k, v)
              }
              res.end(JSON.stringify(payload))
            },
          }

          try {
            const modPath = req.url === '/api/extract' ? './api/extract.js' : './api/draft.js'
            const mod = await server.ssrLoadModule(modPath)
            await mod.default(req, wrappedRes)
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err?.message || 'Internal API error' }))
          }
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
})
