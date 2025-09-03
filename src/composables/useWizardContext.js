import { provide, inject } from 'vue'

export const WizardContextSymbol = Symbol('WizardContext')

export function provideWizardContext(context) {
  provide(WizardContextSymbol, context)
}

export function useWizardContext() {
  const ctx = inject(WizardContextSymbol)
  if (!ctx) throw new Error('WizardContext no disponible')
  return ctx
}
