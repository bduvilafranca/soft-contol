import { reactive } from 'vue'
import { z } from 'zod'

// Composable centraliza validaciones de pasos del wizard.
// Parámetros: refs/reactive actuales del wizard.
// currentStep: computed con { key }
// mode: 'create' | 'edit'
export function useWizardValidation({ mode, currentStep, equipmentId, version, selectedModelIds, summary, control }) {
  // Schemas base
  // Acepta formato semántico Mayor.Minor.Patch (patch opcional) restringiendo números no negativos
  const semverRegex = /^(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\.(0|[1-9]\d*))?$/
  const schemaMetaBase = {
    equipmentId: z.string().min(1, 'Equipo requerido'),
    version: z.string().regex(semverRegex, 'Versión inválida (use Mayor.Minor o Mayor.Minor.Patch, ej: 1.0 o 2.3.4)')
  }
  const schemaMetaCreate = z.object({
    ...schemaMetaBase,
    models: z.array(z.string()).min(1, 'Seleccione al menos un modelo')
  })
  const schemaMetaEdit = z.object({
    ...schemaMetaBase,
    models: z.array(z.string()).optional()
  })
  const schemaSummary = z.object({ summary: z.string().min(10, 'Mínimo 10 caracteres de descripción') })
  const schemaControl = z.object({ control: z.string().optional() }).refine((d) => !d.control || d.control.length >= 5, {
    message: 'Mínimo 5 caracteres si se rellena',
    path: ['control']
  })

  const errors = reactive({})

  function clearErrors() {
    Object.keys(errors).forEach((k) => delete errors[k])
  }

  function validateCurrent() {
    clearErrors()
    const stepKey = currentStep.value.key
    if (stepKey === 'meta') {
      const schema = mode === 'edit' ? schemaMetaEdit : schemaMetaCreate
      const res = schema.safeParse({
        equipmentId: equipmentId.value,
        version: version.value,
        models: selectedModelIds.value
      })
      if (!res.success) {
        res.error.issues.forEach((i) => (errors[i.path[0]] = i.message))
        return false
      }
    }
    if (stepKey === 'summary') {
      const res = schemaSummary.safeParse({ summary: summary.value })
      if (!res.success) {
        res.error.issues.forEach((i) => (errors[i.path[0]] = i.message))
        return false
      }
    }
    if (stepKey === 'control') {
      const res = schemaControl.safeParse({ control: control.value })
      if (!res.success) {
        res.error.issues.forEach((i) => (errors[i.path[0]] = i.message))
        return false
      }
    }
    return true
  }

  return { errors, validateCurrent, clearErrors }
}
