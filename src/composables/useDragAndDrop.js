// Composable para gestionar drag & drop de reordenación en listas reactivas
// Uso:
// const { beginDrag, dropOn } = useDragAndDrop()
// <el draggable @dragstart="beginDrag(list, index, $event)" @drop="dropOn(list, index, $event)">
export function useDragAndDrop() {
  let draggingList = null

  function beginDrag(list, index, e) {
    draggingList = list
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', index)
  }

  function dropOn(list, index, e) {
    if (!draggingList) return
    const from = Number(e.dataTransfer.getData('text/plain'))
    if (isNaN(from)) return
    if (list !== draggingList) return
    if (from === index) return
    const item = list.splice(from, 1)[0]
    list.splice(index, 0, item)
  }

  return { beginDrag, dropOn }
}
