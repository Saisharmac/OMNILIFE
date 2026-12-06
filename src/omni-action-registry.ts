/** Shared local-first action contract for OMNI. Domain services register validated operations here. */
export type OmniConfirmation = 'none' | 'review' | 'explicit'
export type OmniActionInput = Record<string, unknown>
export type OmniActionResult = { ok: true; message: string; recordIds?: string[]; undoToken?: string } | { ok: false; message: string; missing?: string[] }
export type OmniActionContext = { sourceText: string; initiatedAt: string; idempotencyKey: string; confirmed: boolean }
export type OmniField = { key: string; label: string; required?: boolean; validate?: (value: unknown) => string | null }
export type OmniActionDefinition = { id: string; description: string; fields: OmniField[]; confirmation: OmniConfirmation; execute: (input: OmniActionInput, context: OmniActionContext) => Promise<OmniActionResult> }
export class OmniActionRegistry {
  private readonly actions = new Map<string, OmniActionDefinition>()
  register(action: OmniActionDefinition): void { if (!action.id.trim()) throw new Error('OMNI action id is required.'); if (this.actions.has(action.id)) throw new Error(`OMNI action already registered: ${action.id}`); this.actions.set(action.id, action) }
  describe(): Pick<OmniActionDefinition, 'id' | 'description' | 'fields' | 'confirmation'>[] { return [...this.actions.values()].map(({ id, description, fields, confirmation }) => ({ id, description, fields, confirmation })) }
  async execute(id: string, input: OmniActionInput, context: OmniActionContext): Promise<OmniActionResult> {
    const action = this.actions.get(id)
    if (!action) return { ok: false, message: `Unknown OMNI action: ${id}` }
    if (action.confirmation === 'explicit' && !context.confirmed) return { ok: false, message: 'This action requires explicit confirmation.' }
    const missing = action.fields.filter(field => field.required && (input[field.key] === undefined || input[field.key] === null || input[field.key] === '')).map(field => field.label)
    if (missing.length) return { ok: false, message: 'Required information is missing.', missing }
    for (const field of action.fields) { if (input[field.key] === undefined) continue; const error = field.validate?.(input[field.key]); if (error) return { ok: false, message: `${field.label}: ${error}` } }
    return action.execute(input, context)
  }
}
export const omniActionRegistry = new OmniActionRegistry()
