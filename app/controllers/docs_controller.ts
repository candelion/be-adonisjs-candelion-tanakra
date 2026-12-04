import { readFile } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'

export default class DocsController {
  async openapi({ response }: HttpContext) {
    const yamlContent = await readFile(app.makePath('docs/openapi.yaml'), 'utf8')
    response.header('Content-Type', 'application/yaml; charset=utf-8')
    return response.send(yamlContent)
  }
}
