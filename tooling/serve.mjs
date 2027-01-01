import {createServer} from 'node:http'
import {readFile, realpath} from 'node:fs/promises'
import {extname, join} from 'node:path'

const root = await realpath(join(import.meta.dirname, '..'))
const port = Number(process.argv[2] ?? 4173)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Нужен порт от 1 до 65535')
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2'
}

createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    return res.writeHead(405, {Allow:'GET, HEAD'}).end()
  }
  try {
    const url = decodeURIComponent(req.url.split('?')[0])
    const name = url === '/' ? '/index.html' : url
    if (!/^\/(?:index\.html$|style\.css$|(?:game|assets|docs)\/)/.test(name) ||
        /[\\:\x00-\x1f]|\/\./.test(name)) return res.writeHead(404).end()

    // Не раздаём скрытые файлы и ссылки на другие каталоги проекта.
    const file = join(root, name)
    const type = types[extname(file).toLowerCase()]
    if (!type || await realpath(file) !== file) return res.writeHead(404).end()
    const data = await readFile(file)
    res.writeHead(200, {'Content-Type':type, 'Content-Length':data.length,
      'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'})
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch (error) {
    res.writeHead(error instanceof URIError ? 400 : 404).end()
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`))
