import { readFile } from 'node:fs/promises';
import app from '@adonisjs/core/services/app';
export default class DocsController {
    async openapi({ response }) {
        const yamlContent = await readFile(app.makePath('docs/openapi.yaml'), 'utf8');
        response.header('Content-Type', 'application/yaml; charset=utf-8');
        return response.send(yamlContent);
    }
}
//# sourceMappingURL=docs_controller.js.map