# Contrato del API (v1)

Fuente de verdad de lo que `services/LocalAPI/` simula y `services/ServerConnection/` consume. Es lo que implementa el backend. Cualquier cambio se hace **aquí primero**.

Todas las operaciones son asíncronas. Los datos viajan como JSON. Los errores tienen siempre la forma `{ codigo, mensaje }` (`services/ApiError.js`).

## Convenciones

- Todos los timestamps son ISO 8601 UTC, asignados por el **servidor**.
- Todo registro modificable lleva `version` (entero, empieza en 1, +1 en cada cambio). Se usa para detectar conflictos.
- `id`, `creadoEn`, `creadoPor` y `modificadoEn` los asigna el servidor; el cliente nunca los envía.
- Los textos se guardan sin espacios sobrantes al inicio ni al final. La clave oficial `matricula` va en mayúsculas.
- Un campo opcional vacío se guarda como `""`.
- La identidad y el rol salen del token en el servidor, nunca del cliente.
- **Un solo plantel por instalación:** el plantel es un registro único del sistema; el personal y los estudiantes le pertenecen sin referirlo. Registrar personal o estudiantes exige que el plantel esté configurado.

## Catálogos

`listarCatalogos()` → `{ [nombre]: Elemento[] }`. Son **datos**, no código: cada elemento trae `id`, `nombre` y los atributos que llevan reglas.

| Catálogo | Atributos | Uso |
|---|---|---|
| `generos` | | Personal y estudiantes. |
| `roles` | `maximo` (int | null), `asignacion` (`registro` \| `entra-id`) | Roles del personal. `maximo`: cuántas personas pueden tenerlo a la vez (`null` = sin límite); hoy Director, 1. `asignacion`: `registro` se asigna en Personal; `entra-id` **no** se asigna a personas registradas: lo trae el token de Microsoft Entra ID al iniciar sesión (hoy Administrador TI, decisión del usuario). `permisos` (`{ [módulo \| '*']: 'ninguno' \| 'ver' \| 'propio' \| 'editar' }`, decisión del usuario; el módulo explícito gana a `'*'` dentro del mismo rol y entre roles gana el nivel más alto): Administrador TI y Coordinador educativo `{ '*': 'editar' }`; Director, Administrador escolar y Secretario `{ '*': 'ver', inicio: 'ninguno', planEstudios: 'ninguno' }` (Inicio y Plan de estudios solo para el coordinador y TI, por ahora); Docente `{ horarios: 'ver', evaluaciones: 'propio', bitacora: 'editar', planTrabajo: 'propio' }`. Bitácora (decisión del usuario): la editan Coordinador, Administrador escolar (`bitacora: 'editar'`) y Docente; Director y Secretario `bitacora: 'ninguno'`. `propio`: edita solo lo suyo; hoy en `guardarEvaluacion`, el servidor conserva las calificaciones de las materias que no imparte (las del docente de la inscripción) y rechaza con `PERMISO_DENEGADO` si no toca ninguna suya. Módulos: `inicio`, `matricula`, `horarios`, `evaluaciones`, `kardex`, `bitacora`, `cursos`, `planEstudios`, `asistencia`, `planTrabajo`, `panelControl`. |
| `programasEducativos` | | Programa educativo del grupo. |
| `tiempos` | | Duración del programa que cursa el estudiante. |
| `modalidades` | `horario` (`entre-semana` \| `sabado` \| `null`) | Modalidad del grupo. `horario` dice cómo se arma el horario de sus materias en la inscripción del ciclo: `entre-semana` (Semanal: día de lunes a viernes y horas), `sabado` (Sabatino: solo horas; el día es sábado) y `null` (Online: sin horario, solo materias y docentes). |
| `horasClase` | `modalidad` (id de `modalidades`), `numero` (1… o `null` en el receso), `inicio`, `fin` (`HH:MM`), `descanso` (boolean) | Horas de clase de cada modalidad, en orden (decisión del usuario). Semanal: 1ª 8:00–9:00, 2ª 9:00–9:50, Receso 9:50–10:10, 3ª 10:10–11:00, 4ª 11:00–12:00, 5ª 12:00–13:00. Sabatino: las mismas y 6ª 13:00–14:00. Online no tiene. El receso no se asigna a materias. |
| `semanasCiclo` | `numero` (1–8) | Semanas de trabajo de cada ciclo, en orden: Semana 1 … Semana 6, Periodo de exámenes (7), Cierre de ciclo (8). |
| `tiposReporte` | | Tipos de reporte disciplinario de la bitácora estudiantil. |
| `materias` | `programaEducativo` (id de `programasEducativos`), `clave` (ej. `P101`), `cuatrimestre` (1–9), `objetivo`, `temas` (`{ titulo, items[] }[]`), `actividadesDocente[]`, `actividadesIndependiente[]`, `evaluacion` (`{ concepto, porcentaje }[]`, porcentaje como texto) | Plan de estudios. El `id` es la clave en minúsculas (`p101`). La semilla es un archivo JSON del API (`planEstudios.json`; Licenciatura en Pedagogía, 52 materias en 9 cuatrimestres). Cada grupo se inscribe en 3 materias por ciclo (ver «Inscripción») y solo esas se evalúan y salen en la boleta de sus estudiantes. |

## Modelo

### Plantel (registro único)
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | UUID del servidor, asignado al crearlo. |
| `institucion` | string | Nombre de la institución, 1–150 (ej. «Instituto Comercial México»). Aparece en la boleta. |
| `nombre` | string | Nombre del plantel, 1–150. |
| `municipio` | string | 1–100. |
| `telefono` | string | Opcional, 10 dígitos. |
| `domicilio` | string | Opcional, máx. 250. |
| `acuerdo` | string | Opcional, máx. 50, en mayúsculas. Número de acuerdo ante la SEP (ej. «11FT539»). Aparece en la boleta. |
| `cct` | string | Opcional, Clave de Centro de Trabajo: 2 dígitos, 3 letras, 4 dígitos y 1 letra, en mayúsculas (ej. «09PBT0780Z»). Aparece en la boleta. |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | |

Decisión del usuario: el plantel solo lleva esos campos (se quitaron nivel educativo y turno, y sus catálogos; el CCT volvió, opcional y solo como dato de la boleta, junto con el número de acuerdo). Al guardarlo se reemplaza con los datos completos; los campos anteriores se descartan.

### Grupo
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | UUID del servidor. |
| `nombre` | string | 1–100, se guarda en **mayúsculas**. **Único** (sin distinguir mayúsculas ni espacios sobrantes). |
| `programaEducativo` | string | `id` de `programasEducativos`. |
| `modalidad` | string | `id` de `modalidades`. |
| `activo` | boolean | Estado del grupo. Por omisión `true`; los grupos anteriores al campo se leen como `true`. Se cambia con `editarGrupo(id, version, { activo })`. |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | |

El grupo **no pertenece a un ciclo escolar** (decisión del usuario): son independientes. La relación vendrá de las materias que cursa cada grupo en cada ciclo (tabla transitiva en la base de datos real). Los estudiantes toman del grupo su programa y su modalidad.

### Personal (administrativo)
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | UUID del servidor. |
| `nombre` | string | Nombre(s), 1–100. |
| `primerApellido` | string | Apellido paterno, 1–100. |
| `segundoApellido` | string | Apellido materno. Opcional, máx. 100. |
| `telefono` | string | Opcional, 10 dígitos. |
| `correo` | string | **Obligatorio y solo `@gmail.com`** (decisión del usuario: será la cuenta para iniciar sesión con Google). El usuario (lo que va antes del @) tiene de 6 a 30 caracteres: letras, números y puntos, sin empezar ni terminar en punto ni dos puntos seguidos. Se guarda en minúsculas y completo (`usuario@gmail.com`). Los registros anteriores sin correo de Gmail lo exigen al editarlos. |
| `genero` | string | `id` de `generos`. |
| `activo` | boolean | Estado de la persona. Por omisión `true` al registrarla; los anteriores al campo se leen como `true`. |
| `roles` | string[] | `id`s de `roles` con `asignacion: 'registro'` (un rol `entra-id` da `VALIDACION`), sin repetidos; **al menos uno**. Un rol con `maximo` no puede tenerlo más personas de las indicadas (`ROL_OCUPADO`). Registros anteriores al campo se leen como `[]` (se exige al guardarlos). |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | |

### Estudiante
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | UUID del servidor. |
| `matricula` | string | **La asigna el servidor** al crear y **nunca cambia** (ni al corregir el nombre). Ver "Matrícula". |
| `nombre`, `primerApellido`, `segundoApellido` | string | Igual que en Personal. |
| `telefono`, `correo` | string | Igual que en Personal. |
| `genero` | string | `id` de `generos`. Registros anteriores al campo se leen como `""` (se exige al guardarlos). |
| `grupo` | string | `id` de un grupo existente. El programa educativo y la modalidad del estudiante son los de su grupo. |
| `tiempo` | string | `id` de `tiempos`. |
| `activo` | boolean | Estado del estudiante. Por omisión `true` al registrarlo; los anteriores al campo se leen como `true`. |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | |

**Normalización de nombres** (personal y estudiantes): el servidor normaliza `nombre`, `primerApellido` y `segundoApellido`: espacios simples, todo en minúscula y mayúscula inicial en cada palabra (también después de un guion), p. ej. `maría  JOSÉ` → `María José`.

**Matrícula:** dos primeras letras del apellido paterno + primera del apellido materno + primera del primer nombre + 6 dígitos aleatorios (ej. Ana López Ruiz → `LORA482913`). Sin acentos; la Ñ se escribe `X`; sin apellido materno se usa `X` (como en la CURP); un apellido paterno de una letra se completa con `X`. Es **única**: si los dígitos coinciden con una existente, el servidor genera otros.

### Ciclo escolar
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `AAAA-N` (ej. `2026-1`): año y número del ciclo. Es la nomenclatura oficial y es **único**. |
| `anio` | int | Año del ciclo. |
| `numero` | int | 1 … 6. |
| `duracionMeses` | int | 2. |
| `fechaInicio` | string \| null | `AAAA-MM-DD`. Primer día de la Semana 1. `null` mientras el ciclo no se configura. Debe caer en `diaInicioSemana`. |
| `diaInicioSemana` | int \| null | 0 = domingo … 6 = sábado. Día en que empieza cada semana del ciclo. |
| `vacaciones` | `{ inicio, semanas }[]` | Periodos vacacionales de **semanas completas**: `inicio` (`AAAA-MM-DD`) debe ser el inicio de una semana del ciclo y `semanas` es un entero ≥ 1. **Recorren** las semanas de trabajo. |
| `asuetos` | string[] | Días de asueto (`AAAA-MM-DD`), dentro del ciclo, sin repetidos. **No recorren** las semanas. |
| `cerrado` | boolean | `true` cuando se **concluyó voluntariamente** con `concluirCiclo` (segundo paso obligatorio, aunque por fecha ya esté concluido). Libera la configuración del ciclo siguiente y deja el ciclo **inmutable**. Por omisión `false`. |
| `cerradoEn`, `cerradoPor` | string | Timestamp y usuario del cierre (servidor). |
| `version` | int | Empieza en 1; los ciclos anteriores al campo se leen con 1. |
| `creadoEn`, `creadoPor`, `modificadoEn` | | |

| `iniciado` | boolean | `true` cuando se **inició voluntariamente** con `iniciarCiclo`. Desde entonces el calendario y las inscripciones del ciclo quedan **fijos** (a futuro solo el Administrador TI podrá corregir). Por omisión `false`. |
| `iniciadoEn`, `iniciadoPor` | string | Timestamp y usuario del inicio (servidor). |

**Derivados al leer** (con el reloj del servidor; nunca se guardan):
| Campo | Notas |
|---|---|
| `semanas` | `{ numero, nombre, inicio, fin }[]`: las 8 semanas del catálogo `semanasCiclo`. La 1 empieza en `fechaInicio`; cada una dura 7 días y las vacaciones se saltan. `[]` sin configurar. |
| `periodosVacacionales` | `{ inicio, fin, semanas }[]` con su fecha de fin. |
| `fechaFin` | Último día de la semana 8 (Cierre de ciclo), o `null`. |
| `estado` | `sin-configurar`, `proximo` (hoy antes de `fechaInicio`), `en-curso` o `concluido` (hoy después de `fechaFin`). |
| `semanaActual` | Mientras está en curso: `{ numero, nombre }` de la semana de hoy, o `{ numero: null, nombre: 'Vacaciones' }`. Si no, `null`. |
| `asuetoHoy` | `true` si hoy es día de asueto. |
| `pendientesInicio` | `{ paso, grupoId, mensaje }[]`: lo que falta para poder iniciar el ciclo. `paso`: `calendario`, `grupos` (no hay grupos activos) o `grupo` (con su `grupoId`; en los otros, `null`). Vacío si el ciclo está completo, iniciado o cerrado. Pendientes: calendario sin configurar o con la fecha de inicio ya alcanzada, ningún grupo activo, y por cada **grupo activo**: menos de 3 materias inscritas, materia sin docente o con un docente inactivo o sin el rol `docente`, y (si su modalidad lleva horario) materia sin horas de clase (lleva 1 o 2; decisión del usuario). |

**Calendarización anual:** cada año tiene 3 cuatrimestres divididos en 2 módulos de 2 meses: **6 ciclos** (`2026-1` … `2026-6`). La regla (6 ciclos, 2 meses) es del servidor. Los ciclos se crean sin configurar; cada uno se configura (fecha de inicio, día de inicio de semana, vacaciones y asuetos) conforme va a comenzar (decisión del usuario, reemplazó a «ciclos sin fechas»). Dos ciclos configurados no pueden encimarse. **Cierre (decisión del usuario):** el `estado` por fecha es automático, pero para configurar un ciclo **todos los ciclos configurados anteriores deben estar `cerrado`**; cerrar es una acción voluntaria (`concluirCiclo`). A futuro: el cierre solo se ofrecerá en la semana 8 y solo el Administrador TI (Entra ID) podrá reabrir un ciclo.

### Inscripción (grupo en un ciclo)
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `<cicloId>:<grupoId>`: hay **una inscripción por grupo y ciclo**. |
| `cicloId` | string | Ciclo existente, ni iniciado ni cerrado. |
| `grupoId` | string | Grupo existente y **activo**. |
| `materias` | `{ materia, docenteId, horario }[]` | Máximo **3**, sin repetir materia. `materia`: `id` de `materias` del programa del grupo (cualquiera; puede repetir una que sus estudiantes ya cursaron). `docenteId`: persona activa con el rol `docente`, o `null` mientras no se asigna. `horario`: `{ dia, hora }[]` (`dia` 0 domingo … 6 sábado; `hora`: `id` de `horasClase` de la modalidad del grupo, sin receso), sin repetir día y hora. Una materia ocupa **máximo 2 horas** (seguidas o en distintos días; decisión del usuario). Según `modalidades.horario`: `entre-semana`, `dia` de 1 a 5; `sabado`, el servidor fija `dia` = 6; `null`, se guarda `[]`. |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | |

Se puede guardar incompleta (menos de 3 materias, sin docente o sin horario): lo que falta aparece en `pendientesInicio` del ciclo. Reglas del servidor: un grupo no puede tener dos materias a la misma hora y un docente no puede estar en dos grupos a la misma hora en el mismo ciclo, comparando las horas reales de `horasClase` (`VALIDACION`). El docente queda ligado al grupo por la inscripción (ya no por el registro de personal).

### Evaluación
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `<cicloId>:<estudianteId>`: hay **una evaluación por estudiante y ciclo**. |
| `estudianteId` | string | Estudiante existente. |
| `cicloId` | string | Ciclo existente. |
| `calificaciones` | `{ materia, calificacion }[]` | `materia`: `id` de una materia **inscrita por el grupo del estudiante en ese ciclo**, sin repetidos, en el orden del catálogo. `calificacion`: entero 5–10. Puede ir **vacía**: las materias inscritas sin calificación son **NP** (boleta toda en NP, promedio 0). |
| `observaciones` | string | Opcional, máx. 1000. |
| `promedio` | number | **Derivado al leer**, sin redondear; nunca se guarda. Se divide entre **todas las materias inscritas** por el grupo del estudiante en el ciclo, menos las que el estudiante **ya tenía acreditadas** fuera de este ciclo (no se califican aquí; la boleta las muestra como «Registrada en kárdex»), y cada materia inscrita sin calificación (NP) **cuenta como 0** (decisión del usuario). |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | |

La boleta de calificaciones se arma en el cliente con estos datos (el tratamiento «Alumna»/«Alumno» sale del `genero` del estudiante; sin género, «Alumno(a)»; lista las materias **inscritas** por el grupo del estudiante en el ciclo las ya acreditadas fuera del ciclo salen como «Registrada en kárdex» sin contar en el promedio y las no capturadas salen como **NP**, que cuenta como 0 en el promedio; el 5 se imprime en rojo) (`utils/boleta.js`); si llega a ser un documento que se guarde o envíe, la armará el servidor.

### Reporte disciplinario (bitácora estudiantil)
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | UUID del servidor. |
| `estudianteId` | string | Estudiante existente. |
| `fecha` | string | `AAAA-MM-DD`. Obligatoria; no puede ser posterior a hoy (reloj del servidor). |
| `tipo` | string | `id` de `tiposReporte`. |
| `descripcion` | string | Obligatoria, máx. 2000. |
| `acciones` | string | Acciones tomadas. Opcional, máx. 1000. |
| `cicloId` | string \| null | Lo asigna el servidor: el ciclo configurado cuyas fechas contienen `fecha` (o `null`). |
| `creadoEn`, `creadoPor` | | Del servidor. |

Decisión del usuario: los reportes **no se editan ni se eliminan**; solo se agregan (si hubo un error, se levanta otro aclarándolo). A futuro, el Administrador TI podría anular.

### Calificación de kárdex (captura manual)
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | UUID del servidor. |
| `estudianteId` | string | Estudiante existente. |
| `materia` | string | `id` de `materias` del programa del grupo del estudiante. **Una por estudiante y materia** (`VALIDACION` si se repite: se edita la existente). |
| `calificacion` | number | Entero 5–10. |
| `observaciones` | string | Opcional, máx. 500. |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | |

**Materia acreditada** (decisión del usuario): una materia con calificación de 7 o más, capturada o de la evaluación de un ciclo iniciado, no se vuelve a registrar para ese estudiante (`MATERIA_ACREDITADA`), sin importar el grupo. Con NP o reprobada (5 o 6) sí: se recursa y el registro nuevo la reemplaza en el kárdex.

Historial académico capturado a mano (decisión del usuario: traslada los datos de SGKardex). El cuatrimestre no se guarda: es el de la materia en el plan de estudios.

### Kárdex (derivado al leer)
| Campo | Tipo | Notas |
|---|---|---|
| `estudianteId` | string | |
| `cuatrimestres` | `{ numero, materias, promedio }[]` | Del 1 al 9, solo los que tienen calificaciones. `materias`: `{ materia, calificacion, observaciones, origen, registroId, cicloId }` en el orden del catálogo, **una por materia**; `origen` es `captura` (calificación de kárdex, `registroId` su `id`) o `ciclo` (evaluación de un ciclo **iniciado**, `cicloId`). `calificacion` es `null` (**NP**) para una materia inscrita por el grupo en un ciclo con evaluación guardada del estudiante que quedó sin calificar (salvo que ya estuviera acreditada). Si una materia tiene varios registros, queda el más reciente con calificación (capturas primero, luego ciclos en orden); NP solo si no hay ninguno con calificación. |
| `promedioGeneral` | number \| null | Suma ÷ número de materias (NP cuenta 0; sin redondear); `null` sin materias. |
| `totalMaterias` | number | |

Nunca se guarda: lo calcula el servidor con las calificaciones de kárdex, las evaluaciones y los cursos extracurriculares.

**Recuperación por curso extracurricular:** si el estudiante quedó **acreditado** como alumno obligatorio en un curso con `materia`, la fila de esa materia (si está reprobada o en NP) suma 2 puntos (NP parte de 5; máximo 10), lleva `observaciones: 'RECUPERADA'` y `recuperadaEn` (id del curso). Con eso la materia cuenta como acreditada (`MATERIA_ACREDITADA` en capturas y evaluaciones posteriores).

### Curso extracurricular
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | Servidor. |
| `nombre` | string | Obligatorio, máx. 120, único en el ciclo (sin distinguir mayúsculas ni espacios). |
| `docenteId` | string | Persona activa con rol Docente. |
| `materia` | string \| null | Materia que recupera; `null` = curso voluntario. |
| `horaInicio` | string | `HH:MM`, por omisión `10:00`; dura **3 horas** y termina el mismo día. |
| `cicloId` | string | Lo asigna el servidor: el ciclo **iniciado y sin concluir**; si hay varios, el en curso y si no, el de fecha de inicio más cercana (decisión del usuario: se planean antes de que empiece; si no hay, `VALIDACION`). Se imparte en la semana 8 (Cierre de ciclo). |
| `voluntarios` | string[] | Estudiantes inscritos a mano (activos, que no sean obligatorios). |
| `acreditados` | string[] | Inscritos (obligatorios o voluntarios) que acreditaron. |
| `version`, `creadoEn`, `creadoPor`, `modificadoEn` | | Servidor. |
| `obligatorios` | string[] | **Derivado:** estudiantes activos cuyo kárdex (sin contar este curso) tiene `materia` reprobada (5 o 6) o en NP. |
| `semana` | `{ inicio, fin }` \| null | **Derivado:** la semana 8 del ciclo. |
| `horaFin` | string | **Derivado:** `horaInicio` + 3 h. |

Con el ciclo del curso cerrado, el curso ya no se modifica (`VALIDACION`).

## Operaciones

| Operación | Devuelve | Notas |
|---|---|---|
| `iniciarSesionEntra(token)` | `Sesion` | `token`: token de acceso de Microsoft Entra ID (ámbito `api://<cliente>/acceso`). El servidor **debe** validar firma (llaves públicas del inquilino), emisor (`tid` del inquilino), audiencia (`api://<cliente>`), vigencia y que el claim `roles` incluya un rol con `asignacion: 'entra-id'` (`NO_AUTORIZADO` / `PERMISO_DENEGADO`). Devuelve `{ usuario, nombre, correo, roles, proveedor: 'entra-id' }`. `LocalAPI` solo lee los claims (no puede verificar la firma). |
| `iniciarSesionGoogle(credencial)` | `Sesion` | `credencial`: token de identidad (JWT) de Google Identity Services. El servidor **debe** validar firma (llaves públicas de Google), emisor (`accounts.google.com`), audiencia (ID de cliente de SIGESED), vigencia y `email_verified` (`NO_AUTORIZADO`). Busca el correo en el personal **activo** y entrega sus roles del registro: `{ usuario, nombre, correo, roles, proveedor: 'google' }`. Si no es personal, un **estudiante activo** entra con el rol `estudiante` (`usuario` = id del estudiante); un correo no registrado o inactivo, `NO_REGISTRADO`. `LocalAPI` solo lee los claims (no puede verificar la firma). |
| `cerrarSesion()` | `{ cerrada: true }` | |

**Permisos (decisión del usuario):** la `Sesion` incluye `permisosPorRol` (los `permisos` de cada uno de sus roles; el servidor los usa para decidir y el cliente para ocultar lo que no permite cada rol activo). Toda operación que modifica datos exige sesión (`NO_AUTORIZADO`) y nivel `editar` en su módulo (`PERMISO_DENEGADO`): Matrícula (grupos, personal, estudiantes) `matricula`; configurar e iniciar ciclo e inscripciones `inicio`; plantel, crear y concluir ciclos `panelControl`; `evaluaciones`, `kardex`, `bitacora` (reportes), `cursos`; materias manuales `planEstudios`. Respaldos: solo Administrador TI y Coordinador educativo. «Solo lo suyo» del docente (que el servidor no le envíe datos ajenos) es la etapa 2.
| `exportarRespaldo()` | `Respaldo` | Solo **Administrador TI** y **Coordinador educativo** (`NO_AUTORIZADO` sin sesión, `PERMISO_DENEGADO` sin el rol). `{ app: 'SIGESED', version, generadoEn, generadoPor, datos: { [almacén]: registro[] } }` con todos los datos (catálogos, plantel, personal, estudiantes, ciclos, evaluaciones, grupos, reportes, inscripciones, kárdex, cursos). |
| `restaurarRespaldo(respaldo)` | `{ restaurado: true, generadoEn }` | Solo **Administrador TI** y **Coordinador educativo**. Valida `app`, que `version` esté entre la 17 y la de la base actual (uno anterior se restaura con el catálogo `roles` vigente; los almacenes que no traiga quedan vacíos), que cada almacén sea una lista con su clave y sin repetidos y que haya catálogos (`VALIDACION`); reemplaza **todos** los datos de forma atómica. |
| `listarCatalogos()` | `{ [nombre]: Elemento[] }` | |
| `obtenerPlantel()` | `Plantel \| null` | `null` mientras no se haya configurado. |
| `guardarPlantel(version, datos)` | `Plantel` | Si no existe lo crea (`version` = `null`); si existe lo reemplaza con los `datos` completos y exige su `version` (`CONFLICTO`). |
| `crearMateria(datos)` | `Materia` | Alta manual en el catálogo `materias` para programas sin plan de estudios completo (decisión del usuario): `{ programaEducativo, cuatrimestre (1–9), nombre }`. El servidor genera `clave` (3 letras del programa + cuatrimestre + consecutivo de 2 dígitos, ej. `BAC101`) e `id` (la clave en minúsculas), marca `manual: true` y deja vacíos objetivo, temas, actividades y evaluación. `VALIDACION` si el nombre se repite en el programa. Las actualizaciones del catálogo semilla deben **conservar** las materias `manual`. |
| `listarGrupos()` | `Grupo[]` | Ordenados por nombre. |
| `crearGrupo(datos)` | `Grupo` | `PLANTEL_NO_CONFIGURADO` si aún no hay plantel. |
| `editarGrupo(id, version, cambios)` | `Grupo` | |
| `eliminarGrupo(id)` | `{ id }` | `EN_USO` si tiene estudiantes o inscripciones en algún ciclo. |
| `listarPersonal()` | `Personal[]` | Ordenados por apellidos y nombre. |
| `crearPersonal(datos)` | `Personal` | `PLANTEL_NO_CONFIGURADO` si aún no hay plantel. |
| `editarPersonal(id, version, cambios)` | `Personal` | Solo los campos enviados. Valida `roles` igual que al crear (sin contarse a sí misma). |
| `eliminarPersonal(id)` | `{ id }` | `EN_USO` si es docente de alguna materia inscrita o imparte cursos extracurriculares. |
| `listarEstudiantes()` | `Estudiante[]` | Ordenados por apellidos y nombre. |
| `crearEstudiante(datos)` | `Estudiante` | Asigna `matricula`. `PLANTEL_NO_CONFIGURADO` si aún no hay plantel. |
| `editarEstudiante(id, version, cambios)` | `Estudiante` | `matricula` no se puede enviar (`VALIDACION`). |
| `eliminarEstudiante(id)` | `{ id }` | `CON_EVALUACIONES` si tiene evaluaciones o calificaciones de kárdex registradas, o está inscrito como voluntario o acreditó cursos extracurriculares. |
| `listarCiclos()` | `Ciclo[]` | Ordenados por año y número, con sus derivados. |
| `crearCiclosAnuales(anio)` | `Ciclo[]` | Crea los 6 ciclos de `anio` (entero, 2000–2100; si no, `VALIDACION`). Idempotente: solo crea los que falten. Devuelve **todos** los ciclos. |
| `configurarCiclo(id, version, datos)` | `Ciclo` | `datos`: `{ fechaInicio, diaInicioSemana, vacaciones, asuetos }` completos. Valida fechas, que `fechaInicio` caiga en `diaInicioSemana`, que cada vacación empiece al inicio de una semana del ciclo, que los asuetos estén dentro del ciclo y que no se encime con otro ciclo (`VALIDACION`). Exige `version` (`CONFLICTO`). Un ciclo `cerrado` no se puede configurar, y no se puede configurar uno nuevo mientras haya un ciclo configurado anterior sin cerrar (`VALIDACION`). **Administrador TI (superusuario):** omite estas reglas de negocio (también en `guardarInscripcion`: ciclo iniciado o concluido y grupo inactivo, con el mismo rastro) (ciclo iniciado o cerrado, anteriores sin cerrar), nunca las de integridad, y si el ciclo estaba iniciado o cerrado guarda `modificadoPorTI: { en, por }`. |
| `concluirCiclo(id, version)` | `Ciclo` | Marca `cerrado`. Exige que el ciclo esté configurado y no cerrado (`VALIDACION`) y su `version` (`CONFLICTO`). |
| `iniciarCiclo(id, version)` | `Ciclo` | Marca `iniciado`. Exige `version` (`CONFLICTO`), que el ciclo no esté iniciado ni cerrado, que los anteriores configurados estén cerrados y que hoy sea **antes de `fechaInicio`** (`VALIDACION`), y que no tenga `pendientesInicio` (`CICLO_INCOMPLETO`, con los pendientes en el mensaje). Un ciclo iniciado ya no se configura (`VALIDACION`). |
| `listarInscripciones()` | `Inscripcion[]` | |
| `guardarInscripcion(cicloId, grupoId, version, datos)` | `Inscripcion` | `datos`: `{ materias }`. Si no existe la crea (`version` = `null`); si existe la reemplaza y exige su `version` (`CONFLICTO`). `NO_ENCONTRADO` si el ciclo o el grupo no existen; `VALIDACION` si el ciclo está iniciado o cerrado, el grupo inactivo o algún dato no cumple las reglas. |
| `listarCalificacionesKardex()` | `CalificacionKardex[]` | |
| `crearCalificacionKardex(datos)` | `CalificacionKardex` | `datos`: `{ estudianteId, materia, calificacion, observaciones }`. |
| `editarCalificacionKardex(id, version, cambios)` | `CalificacionKardex` | `cambios`: `{ materia, calificacion, observaciones }`. |
| `eliminarCalificacionKardex(id)` | `{ id }` | |
| `listarKardex()` | `Kardex[]` | Uno por estudiante con calificaciones. |
| `listarCursos()` | `Curso[]` | Del ciclo más reciente al más antiguo y por nombre, con sus derivados. |
| `crearCurso(datos)` | `Curso` | `datos`: `{ nombre, docenteId, materia, horaInicio }`. |
| `editarCurso(id, version, cambios)` | `Curso` | Mismos campos. Quita de `acreditados` a quien deje de estar inscrito. |
| `eliminarCurso(id)` | `{ id }` | `EN_USO` si ya tiene acreditados. |
| `inscribirEnCurso(id, version, estudianteId)` | `Curso` | Agrega un voluntario. `VALIDACION` si está inactivo o ya inscrito. |
| `quitarDeCurso(id, version, estudianteId)` | `Curso` | Solo voluntarios (`VALIDACION`). |
| `marcarAcreditado(id, version, estudianteId, acreditado)` | `Curso` | `acreditado` booleano; el estudiante debe estar inscrito. |
| `listarReportes()` | `Reporte[]` | Del más reciente al más antiguo (`fecha`, luego `creadoEn`). |
| `crearReporte(datos)` | `Reporte` | `datos`: `{ estudianteId, fecha, tipo, descripcion, acciones }`. `NO_ENCONTRADO` si el estudiante no existe; `VALIDACION` si está inactivo. |
| `listarEvaluaciones()` | `Evaluacion[]` | Con `promedio`. |
| `guardarEvaluacion(estudianteId, cicloId, version, datos)` | `Evaluacion` | `datos`: `{ calificaciones: [{ materia, calificacion, motivo? }], observaciones }`. Si la calificación no coincide con la **sugerida** del plan de trabajo (calculada en ese momento por el servidor), `motivo` es obligatorio (máx. 300; `VALIDACION`); cada calificación nueva o cambiada guarda `sugeridaAlGuardar` (entero, `'NP'` o `null`), `motivo`, `capturadaPor` y `capturadaEn`; las que no cambian conservan su rastro. Si no existe la crea (`version` = `null`); si existe la reemplaza y exige su `version` (`CONFLICTO`). `NO_ENCONTRADO` si el estudiante o el ciclo no existen; `VALIDACION` si el ciclo no está iniciado. |

Al editar se valida el registro completo resultante.

## Plan de trabajo (datos operativos en Google Sheets)

Decisión del usuario: los datos **operativos** del trabajo docente (criterios, actividades, entregas y puntajes) los guarda el servidor en **una sola hoja de cálculo de Google**, en una cuenta aislada del Administrador TI; los datos administrativos y oficiales (kárdex, evaluaciones, personal, estudiantes…) siguen en la base de datos. El cliente **nunca** se conecta a la hoja: todo pasa por estas operaciones, que validan las reglas y filtran lo que cada quien puede ver. La credencial (cuenta de servicio) es una variable **secreta del backend**, nunca `VITE_*`. Nadie más tiene acceso a la hoja; TI no la edita a mano (saltaría las validaciones). El servidor debe guardar en memoria una copia temporal de la hoja: Google limita las lecturas (≈ 60 por minuto por usuario).

**Pestañas** (columnas fijas; una fila por dato; las columnas con nombres son solo para que TI lea la hoja, el API usa los ids):

| Pestaña | Una fila por | Columnas |
|---|---|---|
| `Criterios` (fija, permanente) | criterio de un docente | `docenteId · docente · alcance · tipo · criterio · porcentaje · cantidad · justificable · entregaProgramada · semanaInicio · version · actualizado · modificadoPorTI` |
| `Registros AAAA-N` (una por ciclo, la crea el servidor al primer uso) | alumno × registro de un criterio | `docenteId · grupoId · materia · criterio · numero · estudianteId · matricula · alumno · grupo · estatus · aciertos · fecha · capturadaPor · modificadoPorTI · actualizado` |
| `Sin tarea AAAA-N` (una por ciclo) | registro de un criterio marcado **ST** en una clase | `docenteId · grupoId · materia · criterio · numero · capturadaPor · actualizado` |
| `Programación AAAA-N` (una por ciclo) | semana reprogramada de un registro, o día de entrega de una clase (fila con `criterio` vacío) | `docenteId · grupoId · materia · criterio · numero · semana · dia · capturadaPor · actualizado` |

**Criterios (decisión del usuario):** los define **solo Coordinación** (y TI; `editar` en `planTrabajo`), para rendición de cuentas; el docente los consulta. Globales y **permanentes** por docente (sin ciclo); `alcance` = `global` o el id de una materia (**excepción**, que reemplaza a los globales en esa materia; exige que existan los globales). Cada conjunto lleva **un examen fijo** (`tipo: 'examen'`, nombre «Examen», porcentaje entero 0–100 y `cantidad` = **número de preguntas**, 1–200; no se borra ni se renombra) y de 1 a 10 criterios normales con nombre único (máx. 40; no «Examen»), `porcentaje` entero 1–100 y `cantidad` de registros 1–30. Suman 100. Cada registro de un criterio vale `porcentaje / cantidad` (ej. Tareas 20 % con 5 → 4 puntos c/u).

**Registros (decisión del usuario: evaluación automática clase a clase):** ya no hay actividades a mano: las casillas salen de los criterios (Tareas 1 … 5). El docente registra cada casilla con una `fecha` (no futura, dentro del ciclo; por omisión la del día) y el estatus de cada alumno, del catálogo `estatusEntrega` (`factor`): Entregada (1, vale completo), Justificada (0.5), Sin entrega (0). **Examen (decisión del usuario):** se registra una sola vez (`numero` 1) con los **aciertos** de cada alumno que presentó (Entregada; 0 a `cantidad`), Justificada (50 % del examen) o Sin entrega (no presentó); vale `aciertos / preguntas × porcentaje`. **Tiempo de examen (regla de negocio):** solo durante la semana de exámenes del ciclo (catálogo `semanasCiclo`, id `examenes`) y con fecha dentro de ella; el Administrador TI no está sujeto a esta regla y su captura fuera de la semana deja rastro en `modificadoPorTI`. Solo en ciclos **iniciados** y sin concluir (TI, también concluidos). **Asistencia (decisión del usuario):** sin asistencia registrada del alumno en esa fecha no se le puede registrar nada; la regla está en el API y la enciende `reglasPlanTrabajo.asistenciaRequerida` (hoy `false`, porque el módulo de Asistencia aún no existe).

**Calificación sugerida (derivada al leer, nunca se guarda; acumulable, por alumno):** cada alumno suma sobre el 100 % configurado, sin que lo de un alumno afecte a otro. En cada criterio, los registros activos son `cantidad` menos los marcados **ST** (sin tarea) en la clase y cada uno vale `porcentaje` ÷ activos (el valor de los ST se reparte entre los demás); obtenido = valor × `factor` de cada registro del alumno (sin registro, 0). Examen: aciertos ÷ preguntas × `porcentaje` (Justificada 50 %, Sin entrega 0). `acumulado` = suma de lo obtenido (0–100) y sugerida = acumulado ÷ 10, redondeada (hasta .5 baja, de .51 sube; 8.5 → 8, 8.6 → 9) dentro de 5–10; `null` mientras la clase no tiene ningún registro. **Penalizaciones globales** (`reglasPlanTrabajo`): `faltasParaNP` (3) faltas **por materia** dan `'NP'`, y una falta anula los registros de ese día. Es **solo sugerencia**: la oficial la captura el docente en Registro de evaluaciones, que sigue siendo manual, con motivo si no coincide y la bitácora.

| Operación | Devuelve | Reglas |
|---|---|---|
| `listarPlanTrabajo(cicloId)` | `{ cicloId, criterios, clases: [{ id, grupoId, materia, docenteId, alumnos }], registros, sinTarea: [{ docenteId, grupoId, materia, criterio, numero }], sugeridas: [{ estudianteId, materia, grupoId, docenteId, sugerida, exacta, acumulado, faltas, porCriterio: [{ criterio, tipo, porcentaje, cantidad, activas, valor, obtenido }] }], bitacora }` | Exige sesión y `ver` en `planTrabajo`. Con `propio` (docente) solo entrega lo suyo. `bitacora` solo para Coordinador educativo y Administrador TI (si no, `null`). |
| `guardarCriterios(docenteId, alcance, version, criterios)` | filas guardadas | Exige `editar` (Coordinación y TI). `criterios`: `[{ tipo: 'examen', porcentaje }, { tipo: 'normal', nombre, porcentaje, cantidad }, …]`. Docente activo con rol Docente. `version` del conjunto (`null` si no existe; `CONFLICTO`). |
| `eliminarExcepcionCriterios(docenteId, alcance)` | `{ docenteId, alcance }` | Exige `editar`. Los globales no se eliminan. |
| `registrarEntregas(cicloId, datos)` | registros guardados | `datos`: `{ grupoId, materia, docenteId, criterio, numero, fecha, registros: [{ estudianteId, estatus, aciertos? }] }` (`aciertos` solo en el examen y con Entregada). Con `propio`, solo en sus materias. Solo alumnos de la clase, sin repetir; reemplaza los de esos alumnos en esa casilla y fija su fecha. Un registro marcado ST no acepta entregas (`VALIDACION`). |
| | | **Examen:** sin `fecha` (el servidor pone la de hoy) y sin Justificada: Entregada (presentó, con `aciertos`) o Sin entrega. **Porcentajes:** números con hasta dos decimales (examen 0–100, los demás mayores que 0 y hasta 100); la suma, redondeada a centésimas, debe ser 100. **Semana de inicio:** cada criterio normal lleva `semanaInicio` (entero 1–6; los anteriores se leen como 1): el reparto automático usa solo las semanas desde ella hasta la 6 y `programarCasilla` no programa antes de ella. Con un ciclo iniciado y sin concluir no se cambia (`VALIDACION`); el Administrador TI sí, y la fila guarda `modificadoPorTI`. **Justificable:** cada criterio normal lleva `justificable` (booleano; los anteriores se leen como `true`); si es `false`, Justificada da `VALIDACION`. **Vencimiento:** un registro de un criterio normal vence al terminar la semana del ciclo que contiene su `fecha` (`venceCasilla`); vencido, quien no tiene registro se lee como Sin entrega (cuenta 0) y ya no se modifica; lo mismo aplica a la primera captura con una `fecha` de una semana ya terminada (solo se registra en la semana en curso), salvo pasar de Sin entrega a Justificada si el criterio es justificable (la fecha se conserva). El Administrador TI no está sujeto y deja `modificadoPorTI`. |
| `marcarSinTarea(cicloId, datos)` | `{ docenteId, grupoId, materia, criterio, numero, sinTarea }` | `datos`: `{ grupoId, materia, docenteId, criterio, numero, sinTarea }` (booleano). Mismo permiso y clase que `registrarEntregas`. El examen no se marca; para marcar, el registro no debe tener entregas y el criterio debe conservar al menos uno activo (`VALIDACION`). Quitar la marca siempre se puede. |
| `programarCasilla(cicloId, datos)` | `{ docenteId, grupoId, materia, criterio, numero, semana }` | Solo Coordinador educativo o TI. `semana` 1–6. Solo si el registro aún no se abre y la semana destino no ha empezado (TI no está sujeto). |
| `programarDiaEntrega(cicloId, datos)` | `{ grupoId, materia, docenteId, dia }` | Solo Coordinador educativo o TI. `dia` 0 (domingo) a 6 (sábado), o `null` para volver al del horario. |
| | | **Programación (derivada al leer):** cada registro de un criterio normal tiene semana (por omisión reparto parejo en las semanas 1–6: `semana = ⌊(numero − 1) × 6 ÷ cantidad⌋ + 1`) y plazo: sin entrega programada, de inicio a fin de su semana; con `entregaProgramada`, desde el día de entrega de esa semana (el primer día de clase de la materia en el horario, o el que fije Coordinación; Online, el último día de la semana) hasta 7 días después. `registrarEntregas` no recibe `fecha` (la pone el servidor), rechaza antes de abrir y, vencido, solo admite justificar. `listarPlanTrabajo` agrega `programacion: [{ docenteId, grupoId, materia, criterio, numero, semana, abre, cierra, reprogramada, entregaProgramada }]` y en cada clase `diaEntrega` y `diaPersonalizado`. |

**Bitácora de calificaciones (derivada, rendición de cuentas):** por cada calificación capturada del ciclo: `estudianteId`, `materia`, `grupoId`, `docenteId`, `oficial`, `sugeridaAlGuardar`, `sugeridaActual`, `motivo`, `capturadaPor`, `capturadaEn` y `difiere`.

## Espacio del estudiante

Rol `estudiante` del catálogo `roles` (`asignacion: 'google-estudiante'`: no se asigna en Personal; permisos `propio` en `horarios`, `planTrabajo`, `asistencia` y `kardex`). Todo es de **solo lectura** y **solo lo suyo**: el servidor nunca le envía datos de otros alumnos, listas de grupo, criterios, porcentajes, puntajes, sugeridas ni la bitácora.

| Operación | Devuelve | Reglas |
|---|---|---|
| `miEspacioEstudiante()` | `{ estudiante: { id, nombre, grupo }, ciclo: { id, estado, cerrado, semanaActual } \| null, clases, calificaciones }` | Solo rol `estudiante` y estudiante activo (`PERMISO_DENEGADO`). `ciclo`: el ciclo **iniciado** más reciente que ya comenzó. `clases` sale de su inscripción del ciclo (si tiene horario personalizado, solo ese): `{ materia, docente, horario: [{ dia, hora, inicio, fin }], avance }`; `docente` es el segundo nombre de pila (o el único) y el apellido paterno. `avance` por criterio: `{ criterio, tipo, casillas: [{ numero, semana, estado }] }` con `estado` `entregada`, `justificada`, `sin-entrega` (incluida la automática al vencer el plazo), `pendiente` o `st`; el examen, `{ criterio, tipo: 'examen', examen: null \| { presento, calificacion } }` con la calificación sobre 10 con 2 decimales (aciertos ÷ preguntas × 10), solo cuando ya se capturó. `calificaciones`: `null` mientras su acta del ciclo no esté guardada o el ciclo no esté **concluido** (cerrado); después, `[{ materia, calificacion \| null }]` (null = NP) de las materias inscritas en ese ciclo. |

## Asistencia general (primera entrega; datos en Google Sheets)

Pestaña `Asistencia AAAA-N` de la hoja (columnas `tipo` —`ingreso` | `clase`—, `fecha`, `estudianteId`, `matricula`, `alumno`, `grupoId`, `materia`, `docenteId`, `estatus` —`asistencia` | `retardo`—, `confirmacion` —`pendiente` | `confirmada` | `denegada`—, `solicitadoEn`, `confirmadoPor`, `confirmadoEn`, `manual`, `motivo`). Reglas en el registro único `asistencia` de la base: `{ protocoloIngreso: boolean, desde: 'AAAA-MM-DD' }` (`desde` = primer día en que se contaron faltas).

| Operación | Quién | Reglas |
|---|---|---|
| `obtenerReglasAsistencia()` | sesión | Devuelve `{ protocoloIngreso, desde }`. |
| `cambiarProtocoloAsistencia(activo)` | Administrador TI | Enciende o apaga el protocolo de ingreso y salida; deja rastro `modificadoPorTI`. |
| `registrarIngreso()` | estudiante | Ciclo en curso, sin asueto, protocolo activo y con clases hoy. Ventana desde el inicio de su primera clase: minutos 0–15 `asistencia`, 16–30 `retardo`, después rechazado. Una vez por día. Queda `pendiente` hasta que un docente confirme su asistencia de clase. |
| `solicitarAsistencia(materia)` | estudiante | Con protocolo activo exige el ingreso del día. Ventana desde el inicio continuo de la clase (horas seguidas cuentan como una). El retardo de ingreso pasa a la primera clase del día. Una por clase y día. |
| `confirmarAsistencias(cicloId, { grupoId, materia, docenteId, fecha, decisiones: [{ estudianteId, confirmar }] })` | docente de la clase (solo el día de la clase); Coordinación y TI (cualquier día) | Confirma o deniega; confirmar también confirma el ingreso del día. |
| `registrarIngresoManual(cicloId, estudianteId, motivo)` | Coordinación y TI | Ingreso de hoy confirmado, `manual`, motivo obligatorio (máx. 300). |

**Faltas (derivadas al leer):** cada sesión de una materia (sus días de clase en las semanas 1–6, sin asuetos, desde `desde`) que ya pasó sin asistencia **confirmada** es falta (también la denegada y la del día sin ingreso). Entran a `calificacionSugerida`: 3 faltas = NP y la falta anula los registros de ese día. Los retardos no suman faltas (ilustrativos). `listarPlanTrabajo` agrega `asistencia` (filas con el mismo alcance) y `protocoloIngreso`; `miEspacioEstudiante` agrega por clase `sesiones` (`{ fecha, estado }`: `asistencia`, `retardo`, `falta`, `denegada`, `pendiente`, `hoy`, `futura`) y `solicitudHoy`, y `asistencia: { protocoloIngreso, ingresoHoy }`.

**Segunda entrega (pendiente):** salida anticipada (motivo y matrícula; menores, autorización del tutor —en local la marca Coordinación—), reporte automático en Bitácora al denegar con 0.5 menos en la sugerida y, con 2 reportes, solo la sugerida en el acta; resumen de escritorio por grupo.

## Errores

| Código | Cuándo |
|---|---|
| `VALIDACION` | Campo faltante, con formato inválido, con un `id` que no existe en su catálogo o un nombre de grupo repetido. |
| `NO_ENCONTRADO` | El registro no existe. |
| `CONFLICTO` | `version` distinta de la actual: alguien más lo cambió. El cliente recarga. |
| `PLANTEL_NO_CONFIGURADO` | Se intenta dar de alta personal o estudiantes sin plantel configurado. |
| `ROL_OCUPADO` | Se asigna un rol que ya alcanzó su `maximo` en otras personas. El mensaje dice quién lo tiene. |
| `EN_USO` | Se intenta eliminar un grupo con estudiantes o inscripciones, o a un docente con materias inscritas. |
| `CICLO_INCOMPLETO` | Se intenta iniciar un ciclo con pendientes. |
| `MATERIA_ACREDITADA` | Se registra (en kárdex o en una evaluación) una materia que el estudiante ya acreditó con 7 o más. |
| `CON_EVALUACIONES` | Se intenta eliminar un estudiante que tiene evaluaciones o calificaciones de kárdex. |
| `NO_AUTORIZADO` | El rol no permite escribir. |
| `NO_REGISTRADO` | El correo de la cuenta de Google no pertenece a ninguna persona activa del registro. |
| `NO_DISPONIBLE` | El almacenamiento no está disponible (en `LocalAPI`: otra pestaña con una versión anterior). |
| `NO_IMPLEMENTADO` | `ServerConnection` mientras no haya backend. |

## Seguridad (obligatorio para el backend)

- Cada operación valida la sesión y el rol en el servidor; la interfaz solo oculta lo que el usuario no puede hacer. Sin sesión válida: `NO_AUTORIZADO`; sin permiso: `PERMISO_DENEGADO`. Nunca se envían datos que el usuario no puede ver.
- Consultas a la base siempre parametrizadas (nunca SQL armado con texto).
- Sitio público (etapa 2): leer el contenido es público; editarlo solo **Administrador TI**. Bloques de tipos cerrados, texto con formato limitado (nunca HTML), longitudes máximas, enlaces solo `https://`, imágenes con tipo y tamaño validados.

## Pendiente (próximas versiones del contrato)

- **Exportar / importar JSON:** historias académicas, reportes y respaldos de registros. Los documentos oficiales los arma el servidor; el cliente solo los descarga o envía.
- **Datos de captura frecuente** (asistencias, tareas asignadas): pasan por el API como todo lo demás, con escritura **offline primero** (cola en `SesionIndexedDB` y estado `local` del `IndicadorSync` hasta sincronizar). Decisión del usuario (opción A).


### Cursos: fecha personalizada y folio de constancia

- **Fecha personalizada (solo Administrador TI, superusuario):** `crearCurso`/`editarCurso` aceptan `datos.fecha` (`AAAA-MM-DD`, un día). El API valida la fecha (integridad) y asigna `cicloId` = el ciclo configurado que la contiene, o `null` («fuera de ciclo»); omite `cicloParaCurso`. Guarda `modificadoPorTI`. Otros roles: `fecha` se ignora. Derivado: con `fecha`, `semana` = `{ inicio: fecha, fin: fecha }`. TI también omite: ciclo concluido (modificar, eliminar), eliminar con acreditados e inscribir inactivos.
- **`emitirConstancias(id, destinatarios)` → `Curso`:** `destinatarios` = ids de estudiante o `'docente'`. Exige `editar` en `cursos`; un alumno debe estar acreditado (TI lo omite). Asigna a cada uno un **folio oficial** único y consecutivo, `CE-<ciclo>-NNNN` (o `CE-SC-<año>-NNNN` fuera de ciclo), y lo guarda en `Curso.folios` (`{ [estudianteId | 'docente:<docenteId>']: { folio, emitidoEn, emitidoPor } }`). Reimprimir conserva el folio. La constancia lleva el folio y un QR con él (a futuro, enlace de verificación del servidor).


### Mención honorífica

- **Dato (`MencionHonorifica`, almacén `menciones`, `DB_VERSION` 24):** `{ id, estudianteId, motivo: 'titulacion', fecha (AAAA-MM-DD), folio, version, creadoEn, creadoPor }`. Una por estudiante y motivo (`VALIDACION`). **Folio oficial** `MH-<año de la fecha>-NNNN`, consecutivo y único (no se reutiliza al revocar). Se otorga a mano (no hay criterio automático).
- **Operaciones:** `listarMenciones()`; `otorgarMencion({ estudianteId, fecha })` y `revocarMencion(id)`: **solo Administrador TI y Coordinador educativo** (`PERMISO_DENEGADO`). Otorgar exige promedio general del kárdex de **9.50 o más** (`PROMEDIO_INSUFICIENTE`); el Administrador TI está exento. Eliminar un estudiante con mención da `CON_EVALUACIONES`.
- **Rol `director`:** su nombre oficial es **«Director Administrativo»** (`DB_VERSION` 24 reescribe el catálogo `roles`). Es quien firma la mención.


### Horario personalizado

- **Dato:** una `Inscripcion` con `personalizada: true`, `estudiantes: [ids]` (al menos uno, de **cualquier grupo** —decisión del usuario—, activos salvo los que ya estaban o para TI; cada alumno en **un solo** horario personalizado por ciclo) y `id` = `<ciclo>:<grupo>:p:<uuid>`. Mismo almacén `inscripciones`. Un grupo puede tener varios.
- **Regla:** las materias de un alumno en un ciclo son las de **su** horario personalizado si lo tiene; si no, las del horario normal del grupo (`inscripcionDeEstudiante`). Lo usan `guardarEvaluacion`, el promedio (`listarEvaluaciones`), el kárdex y los obligatorios de los cursos. El horario normal (`guardarInscripcion`) sigue con máximo 3 materias y 2 horas por materia, y los pendientes de inicio solo lo miran a él.
- **Sin límite:** el personalizado no tiene máximo de materias ni de horas por materia. Se respeta la integridad: materias del programa, sin repetir, sin dos materias a la misma hora, horario de la modalidad, docente activo con rol Docente y sin choque con otro grupo (una misma materia con el mismo docente en el horario normal y en uno personalizado del **mismo grupo** es la misma clase: no es choque; tampoco lo es la misma materia con el mismo docente y **exactamente las mismas horas** en otro grupo —clase compartida, p. ej. una alumna de PE02 que toma una materia en PE01; decisión del usuario, provisional—).
- **Operaciones:** `guardarHorarioPersonalizado(cicloId, grupoId, id | null, version, { materias, estudiantes })` (crea con `id` nulo o reemplaza; `CONFLICTO`) y `eliminarHorarioPersonalizado(id)`. Exigen `editar` en `inicio` (Coordinador y TI), **también en ciclos iniciados**; en ciclos concluidos solo TI (rastro `modificadoPorTI`). Eliminar un estudiante que está en un horario personalizado da `EN_USO`.


## Rendimiento del ciclo

Derivado al leer, nunca se guarda. `rendimiento` = promedio del `acumulado` de cada alumno en cada clase con registros del Plan de trabajo, con dos decimales, y su `nivel`: `excelente` (≥ 90), `bueno` (≥ 80), `regular` (≥ 70) o `malo` (< 70); `null` sin registros.

- `listarPlanTrabajo(cicloId)` agrega `rendimiento: { porcentaje, alumnos, nivel } | null`, con el mismo alcance del plan (todo el plantel, o solo las clases del docente con `propio`).
- `miEspacioEstudiante()` agrega `rendimiento: { nivel } | null`: el servidor no envía el porcentaje al estudiante.

- `miEspacioEstudiante()`: `ciclo` incluye además `fechaInicio`, `fechaFin`, `semanas`, `periodosVacacionales` y `asuetos` (para su calendario), y cada criterio de `avance` lleva su `porcentaje` (cuánto vale; nunca los puntos obtenidos).

## Cuatrimestre del estudiante

`Estudiante` tutor: `tutorPropio` (booleano, por omisión `false`); si es `false` son obligatorios `tutorNombre` (máx. 200, capitalizado), `tutorParentesco` (catálogo `parentescos`), `tutorTelefono` (10 dígitos) y `tutorCorreo` (correo válido de cualquier dominio, minúsculas, máx. 150); si es `true` se guardan vacíos. `VALIDACION` si faltan o no tienen formato.

`Estudiante.cuatrimestre`: entero 1–9 (por omisión 1; los registros anteriores se leen como 1), editable con `crearEstudiante`/`editarEstudiante`. `concluirCiclo` de un ciclo iniciado suma un módulo (`modulosCuatrimestre`, interno) a cada estudiante activo inscrito en él (horario del grupo o personalizado) y cada 2 módulos sube `cuatrimestre` en 1, hasta 9. `miEspacioEstudiante().estudiante` incluye `cuatrimestre` y `matricula`.

- `miEspacioEstudiante()`: `calificaciones` se reemplazó por `boletas: [{ cicloId, anio, calificaciones: [{ materia, calificacion | null }], promedio, observaciones }]`, una por cada ciclo **concluido** con acta guardada del estudiante (sin las materias registradas en kárdex fuera del ciclo), del más reciente al más antiguo.

## Examen reprogramado y acta

- Catálogo `estatusEntrega` agrega `{ id: 'reprogramar', nombre: 'Reprogramar', factor: 0, soloExamen: true }`: solo vale en el examen (en otro criterio, `VALIDACION`).
- `registrarEntregas` del examen: en la semana de exámenes, cualquier estatus; en la semana de cierre (8), solo cambios de alumnos cuyo estatus previo es `reprogramar` hacia otro estatus; fuera de ambas, `VALIDACION`. El Administrador TI no está sujeto.
- `guardarEvaluacion`: para cada calificación nueva o cambiada (salvo TI), si el examen del alumno en esa clase es `reprogramar`, `VALIDACION`; además exige que todos los alumnos de la clase tengan estatus de examen (docente y Coordinación).
- `miEspacioEstudiante`: el examen reprogramado llega como `examen: { reprogramado: true, presento: false, calificacion: null }`.
