// Encapsula lógica de serialización/clonado de un release para reutilizar y testear aislado
export function useReleaseSerialization({ summary, control, images, datapoints, testing, selectedModelIds, version, versionSuggestion }) {
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj))
  }
  function serializeTestingSection(section) {
    return section.enabled
      ? {
          description: section.description,
          images: clone(section.images),
          diagrams: section.diagrams.filter((d) => !d.error).map(({ id, code, title }) => ({ id, code, title }))
        }
      : undefined
  }
  function serializeTesting() {
    return {
      simulator: serializeTestingSection(testing.simulator),
      unit: serializeTestingSection(testing.unit)
    }
  }
  function buildCommonPayload() {
    return {
      summary: summary.value,
      control: control.value,
      images: clone(images),
      datapoints: clone(datapoints),
      testing: serializeTesting(),
      models: clone(selectedModelIds.value)
    }
  }
  function resolveVersionForCreate() {
    return version.value || versionSuggestion.value || '1.0.0'
  }
  return { buildCommonPayload, resolveVersionForCreate }
}
