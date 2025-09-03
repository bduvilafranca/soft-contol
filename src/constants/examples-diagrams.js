export const EXAMPLES_DIAGRAMS = {
  sequencial: `
  sequenceDiagram
    participant U as Técnico
    participant C as Control
    participant AC as Compresor
    participant S as Alarma

    box rgb(240, 240, 240) Sistema
        participant C
        participant AC
        participant S
    end

    %% --- Fase 1: Configuración de la Prueba ---
    U->>C: Configurar retardo de alarma de arranque (3s)
    C-->>U: OK, retardo de 3s aplicado
    U->>C: Configurar retardo de alarma en marcha (7s)
    C-->>U: OK, retardo de 7s aplicado
    Note over U,C: El técnico establece los tiempos para la prueba.

    %% --- Fase 2: Ejecución de la Prueba - Arranque ---
    U->>C: Arrancar compresor
    C->>S: Activar temporizador de inhibición de arranque (3s)
    Note right of S: La alarma ignorará fallos <br/> del compresor durante 3 segundos.
    C->>AC: Comando de Arranque
    activate AC
    
    AC-->>C: Compresor arrancando...
    
    loop Durante 3 segundos
        AC-->>C: Estado OK
    end
    
    S-->>C: Temporizador de 3s finalizado. Alarma no activada.
    Note right of S: ÉXITO: El compresor arrancó <br/>correctamente dentro del <br/>periodo mínimo de ON.
    
    %% --- Fase 3: Ejecución de la Prueba - Funcionamiento Normal ---
    C->>S: Monitorear con retardo en marcha (7s)
    Note right of S: Ahora, un fallo debe persistir <br/> 7 segundos para activar la alarma.

    Note over C,AC: El equipo funciona de forma estable.
    loop Durante el funcionamiento
        AC-->>C: Estado OK
    end
    
    Note right of S: ÉXITO: No se detectan fallos <br/>persistentes. La alarma de 7s <br/>no se activa.

    U->>C: Verificar estado final
    C-->>U: Prueba finalizada con éxito. Sistema operando sin alarmas.
    deactivate AC
  `
}
