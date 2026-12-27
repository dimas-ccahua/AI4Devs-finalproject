# local-ai Specification

## Purpose

Define el entorno local de la IA de Nivelia: el servicio de Ollama en Docker Compose, su preparación con `make ai-setup`, su arranque con `make start` y el aislamiento que garantiza que, sin la IA, solo las sugerencias quedan indisponibles.

## Requirements

### Requirement: Ofrecer Ollama como servicio local de Compose
El Compose del proyecto SHALL definir un servicio de Ollama de una versión fija de su imagen, que guarde los modelos en un volumen persistente y use solo CPU. El servicio MUST NOT iniciarse sin el perfil de la IA (`make setup` y las pruebas no lo necesitan) y detenerlo MUST NOT borrar el volumen de modelos.

#### Scenario: Modelos persistentes
- **GIVEN** un modelo descargado
- **WHEN** se detiene y se vuelve a crear el contenedor
- **THEN** el modelo sigue disponible sin descargarse otra vez

#### Scenario: Sin perfil, sin Ollama
- **WHEN** se ejecuta `docker compose up -d --wait` sin el perfil de la IA
- **THEN** solo se levantan las bases de datos

### Requirement: Publicar Ollama solo en local y sin chocar con el del equipo
El servicio SHALL publicar su puerto únicamente en `127.0.0.1`, por defecto el **11435** del equipo (configurable con `OLLAMA_PORT`) hacia el 11434 del contenedor. MUST NOT usar ni detener un Ollama ya instalado en el equipo.

#### Scenario: Solo local
- **WHEN** se inspecciona la configuración del servicio
- **THEN** el puerto se publica únicamente en `127.0.0.1` y no en todas las interfaces

#### Scenario: Puerto distinto del Ollama del equipo
- **GIVEN** un Ollama del equipo escuchando en el 11434
- **WHEN** se levanta el servicio de Compose
- **THEN** usa el 11435 y el Ollama del equipo no se detiene ni se modifica

#### Scenario: Puerto configurable
- **WHEN** se define `OLLAMA_PORT`
- **THEN** el servicio publica ese puerto en `127.0.0.1`

### Requirement: Preparar la IA con `make ai-setup`
`make ai-setup` SHALL levantar Ollama, esperar a que responda y descargar el modelo configurado **solo si falta**. Repetirlo con el modelo ya presente MUST NOT descargarlo otra vez. Si Docker no está disponible o Ollama no responde, SHALL terminar con un mensaje claro y un código de salida distinto de cero. Debe ser la única orden del proyecto que descarga modelos.

#### Scenario: Primera preparación
- **GIVEN** que el modelo no está descargado
- **WHEN** se ejecuta `make ai-setup`
- **THEN** Ollama queda en marcha y el modelo queda descargado

#### Scenario: Repetir la preparación
- **GIVEN** que el modelo ya está descargado
- **WHEN** se ejecuta `make ai-setup` otra vez
- **THEN** no vuelve a descargarlo y termina correctamente

#### Scenario: Sin Docker
- **WHEN** Docker no está disponible
- **THEN** informa de lo que falta y termina con un código distinto de cero

### Requirement: Mantener el arranque actual con `make start`
`make start` SHALL conservar su comportamiento actual (backend en 3001 y frontend en 5173, con Ctrl+C que detiene ambos) y SHALL, además, intentar levantar Ollama ya preparado **sin descargar ningún modelo**. Si Docker, Ollama o el modelo no están listos, SHALL avisar con el paso de preparación (`make ai-setup`) y continuar: MUST NOT fallar ni impedir el arranque de Nivelia.

#### Scenario: IA preparada
- **GIVEN** Ollama y el modelo preparados con `make ai-setup`
- **WHEN** se ejecuta `make start`
- **THEN** arrancan backend, frontend y Ollama, y no se descarga nada

#### Scenario: Modelo sin descargar
- **GIVEN** que el modelo no está descargado
- **WHEN** se ejecuta `make start`
- **THEN** avisa de que las sugerencias no están listas y cómo prepararlas, no descarga nada y arranca backend y frontend

#### Scenario: Docker o Ollama no disponibles
- **WHEN** Ollama no puede levantarse
- **THEN** avisa y arranca backend y frontend igualmente

### Requirement: Aislar la IA del resto de Nivelia
Sin Ollama o sin el modelo, solo las sugerencias SHALL quedar indisponibles, con un mensaje y los pasos de preparación. El registro de formaciones, el temario y el avance (HU-01 a HU-03) MUST seguir funcionando, el backend MUST arrancar sin comprobar la IA, y las pruebas automáticas MUST NOT necesitar Ollama ni el modelo.

#### Scenario: Nivelia sin IA
- **GIVEN** que Ollama está apagado
- **WHEN** el usuario crea formaciones, edita el temario y marca lecciones
- **THEN** todo funciona con normalidad y solo las sugerencias informan de que no están disponibles

#### Scenario: Pruebas sin IA
- **WHEN** se ejecutan las pruebas automáticas sin Ollama
- **THEN** pasan usando una IA simulada

### Requirement: Documentar la configuración de la IA sin secretos
La configuración de la IA (dirección, modelo, tiempos de espera y límite) SHALL documentarse en los archivos `.env.example` y SHALL tener valores por defecto seguros. El proyecto MUST NOT requerir ni guardar claves de API para la IA.

#### Scenario: Variables documentadas
- **WHEN** se revisan `.env.example`, `backend/.env.example` y `frontend/.env.example`
- **THEN** figuran las variables de la IA (incluidas `OLLAMA_PORT`, el máximo de caracteres y el contexto) con su descripción y sin secretos

#### Scenario: Dirección por defecto
- **WHEN** no se define `AI_BASE_URL`
- **THEN** el backend usa `http://127.0.0.1:11435`, que coincide con el puerto por defecto de Compose
