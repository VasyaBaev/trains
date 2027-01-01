import {copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync} from 'node:fs'
import {dirname, join} from 'node:path'

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
const files = new Set()

function visit(base, name, accept) {
  const path = join(base, name)
  const entry = lstatSync(path)
  if (entry.isFile()) return accept(name)
  if (!entry.isDirectory()) throw Error(`Нужен обычный файл или каталог: ${path}`)
  for (const child of readdirSync(path)) {
    if (base === root && child.startsWith('.')) continue
    visit(base, join(name, child), accept)
  }
}

// Сохраняем относительные пути, включая ссылки в уведомлении об авторстве звука.
for (const name of ['index.html', 'style.css', 'assets', 'game', 'LICENSE', 'CREDITS.md']) {
  visit(root, name, file => files.add(file))
}
// Не удаляем файлы пользователя и не включаем старые материалы в новую сборку.
if (existsSync(dist)) visit(dist, '', name => {
  if (!files.has(name)) throw Error(`В dist найден посторонний файл: ${name}`)
})
for (const name of files) {
  const output = join(dist, name)
  mkdirSync(dirname(output), {recursive:true})
  copyFileSync(join(root, name), output)
}
console.log(`В dist собрано файлов: ${files.size}`)
