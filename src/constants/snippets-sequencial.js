export const snippetGroups = [
  {
    name: 'Base',
    items: [
      { label: 'Encabezado', code: 'sequenceDiagram\n' },
      { label: 'Configuración', code: '---\nconfig:\n  theme: default\n---\n' }
    ]
  },
  {
    name: 'Participantes',
    items: [
      { label: 'Participant', code: 'participant Service\n' },
      { label: 'Actor', code: 'actor User as U\n' },
      { label: 'Box', code: 'box Servidores\n  participant API\n  participant DB\nend\n' }
    ]
  },
  {
    name: 'Mensajes',
    items: [
      { label: 'Sync', code: 'A->>B: mensaje\n' },
      { label: 'Async', code: 'A-->>B: async\n' },
      { label: 'Dotted', code: 'A-)-B: dotted\n' },
      { label: 'Return', code: 'B-->>A: respuesta\n' },
      { label: 'Activate', code: 'activate A\nA->>B: acción\ndeactivate A\n' }
    ]
  },
  {
    name: 'Notas',
    items: [
      { label: 'Note over', code: 'Note over A,B: comentario\n' },
      { label: 'Note right', code: 'Note right of A: detalle\n' },
      { label: 'Note left', code: 'Note left of B: info\n' }
    ]
  },
  {
    name: 'Control',
    items: [
      { label: 'Alt', code: 'alt condición\n  A->>B: camino 1\nelse\n  A->>B: camino 2\nend\n' },
      { label: 'Opt', code: 'opt condición\n  A->>B: acción opcional\nend\n' },
      { label: 'Loop', code: 'loop 3 veces\n  A->>B: iteración\nend\n' },
      { label: 'Par', code: 'par tarea 1\n  A->>B: mensaje 1\nand tarea 2\n  A->>C: mensaje 2\nend\n' },
      { label: 'Critical', code: 'critical sección crítica\n  A->>B: mensaje\noption alternativa\n  A->>C: otro\nend\n' }
    ]
  },
  {
    name: 'Estados Vida',
    items: [
      { label: 'Activate', code: 'activate A\n' },
      { label: 'Deactivate', code: 'deactivate A\n' },
      { label: 'Destroy', code: 'destroy A\n' }
    ]
  },
  {
    name: 'Anotaciones',
    items: [
      { label: 'Rect', code: 'rect rgb(200,200,255)\n  A->>B: dentro de rect\nend\n' },
      { label: 'Breakpoint', code: 'A-xB: fallo\n' }
    ]
  }
]
