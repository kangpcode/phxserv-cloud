import type { CloudModule, CloudRequestContext } from '../types'

export class ModuleRegistry {
  private readonly modules: CloudModule[] = []

  register(mod: CloudModule): this {
    if (this.modules.some((m) => m.id === mod.id)) {
      throw new Error(`Duplicate cloud module id: ${mod.id}`)
    }
    this.modules.push(mod)
    return this
  }

  list(): Array<Pick<CloudModule, 'id' | 'name' | 'version' | 'description'>> {
    return this.modules.map((m) => ({
      id: m.id,
      name: m.name,
      version: m.version,
      description: m.description
    }))
  }

  async dispatch(ctx: CloudRequestContext): Promise<Response | null> {
    for (const mod of this.modules) {
      const res = await mod.handle(ctx)
      if (res) return res
    }
    return null
  }
}
