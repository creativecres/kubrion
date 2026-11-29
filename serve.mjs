import { createServer } from 'vite'

try {
  const server = await createServer({
    configFile: './vite.config.ts',
    root: process.cwd(),
    server: {
      port: 5173,
      host: '0.0.0.0',
      strictPort: true
    }
  })

  await server.listen()
  server.printUrls()
  console.log('KUBRION_LOCAL_READY_PORT_5173')
} catch (err) {
  console.error('SERVER_START_ERROR:', err)
}
