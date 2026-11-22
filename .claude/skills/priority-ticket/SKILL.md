---
name: priority-ticket
description: Trae el ticket de mayor prioridad asignado al usuario logeado en Jira (vía MCP) y arranca el trabajo sobre él. Usar al empezar una tarea nueva.
---

# Priority ticket
1. Consulta Jira vía MCP: busca los tickets asignados al usuario actual en estado "Por hacer". No consideres tickets ya en "En curso", "En revisión" o terminados. Antes de seleccionar, excluye los tickets que estén bloqueados por otro ticket aún no terminado; comprueba la dirección de los vínculos de bloqueo. Entre los tickets disponibles, ordénalos por prioridad y toma el de mayor prioridad. Si ninguno está disponible, informa del motivo. Selecciona tareas ejecutables; excluye historias o épicas que únicamente agrupen otras tareas.
2. Resume sus criterios de aceptación.
3. Resume el alcance y propone el siguiente paso. Sigue AGENTS.md y CLAUDE.md si existen. El usuario dirigirá manualmente el flujo de OpenSpec; no invoques sus workflows ni encadenes etapas automáticamente.
4. En cuanto el usuario apruebe el plan: mueve el ticket a "En curso".
5. Cuando el usuario indique que el trabajo del ticket está listo para revisión, comprueba sus criterios y las evidencias disponibles, muévelo a "En revisión" y comenta los resultados y pendientes. Si existe un PR autorizado según CLAUDE.md, incluye su enlace. No lo marques como finalizado ni inicies otra tarea automáticamente.

## Notas sobre los estados de Jira

- El nombre que muestra Jira puede no coincidir con el que acepta JQL. Si una búsqueda falla porque un valor de `status` no existe, comprueba los estados con `listJiraStatuses` y usa el nombre que acepte JQL. Hoy, en JQL, "En curso" se llama "In Progress".
- Para cambiar de estado, usa `listJiraIssueTransitions` y elige la transición por su estado de destino, no por el nombre de la transición.
