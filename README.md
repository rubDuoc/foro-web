# Foro Conecta (foro-web)

Frontend en **Angular 21** del Sistema de Foros en Línea (Desarrollo Full Stack III - DSY2205).
Consume las APIs REST de los tres microservicios (Spring Boot + Oracle Cloud) con `HttpClient`:

| Microservicio | URL local | Uso en el frontend |
|---|---|---|
| [user-service](https://github.com/rubDuoc/user-service) | `http://localhost:8083/api` | Login, registro, perfil, recuperar contraseña y gestión de usuarios |
| [forum-service](https://github.com/rubDuoc/forum-service) | `http://localhost:8084/api` | Categorías, temas, búsqueda y comentarios |
| [moderation-service](https://github.com/rubDuoc/moderation-service) | `http://localhost:8085/api` | Reportes, banear/desbanear y historial de moderación |

Las URLs locales están en `src/environments/environment.ts` (`ng serve` y pruebas). El build de producción
(`npm run build` y la imagen Docker) usa `src/environments/environment.prod.ts`, con las URLs públicas de los
contenedores en el Cloud (Render):

| Microservicio | URL pública |
|---|---|
| user-service | `https://foro-user-service-1-0.onrender.com/api` |
| forum-service | `https://foro-forum-service-1-0.onrender.com/api` |
| moderation-service | `https://foro-moderation-service-1-0.onrender.com/api` |

Frontend en el Cloud: `https://foro-web-1-0.onrender.com`. Cada microservicio debe tener esa URL en su
variable `CORS_ORIGENES`.

Un *interceptor* agrega el header `X-Usuario-Id` del usuario en sesión, con el que cada microservicio valida
los privilegios del rol.

## Tecnologías y diseño

- Angular 21 (componentes standalone, rutas con carga diferida, formularios reactivos)
- **Bootstrap 5.3** y Bootstrap Icons, con la **grilla de 12 columnas** (celular, tablet y escritorio)
- Identidad propia: nombre *Foro Conecta*, logo SVG, ilustración de portada y paleta índigo `#3F3D9E` / coral `#FF6B5B`

## Patrones de diseño

- **MVC** (arquetipo):
  - **Modelo**: `models/` (interfaces) y `services/` (llamadas a las APIs; guardan los datos en listas de Angular).
  - **Vista**: plantillas `.html`.
  - **Controlador**: clases de los componentes en `pages/` y `layout/`.
- **Observer**: cada servicio publica sus datos con `BehaviorSubject`, y las vistas se suscriben con el pipe
  `async`. Al publicar, comentar, reportar o moderar se vuelve a consultar la API y todas las pantallas se actualizan solas.
- **Singleton**: servicios con `providedIn: 'root'` (una sola instancia de los datos y de la sesión).

## Roles

| Funcionalidad | Invitado | USUARIO | ADMIN |
|---|---|---|---|
| Ver inicio, temas, búsqueda y comentarios | Sí | Sí | Sí |
| Publicar temas y comentar | No | Sí | Sí |
| Editar o eliminar temas y comentarios | No | Solo los propios | Todos |
| Reportar contenido | No | Sí | Sí |
| Modificar perfil | No | Sí | Sí |
| Moderación (reportes, banear, historial) | No | No | Sí |
| Gestión de usuarios (roles, eliminar) y categorías | No | No | Sí |

Las rutas privadas están protegidas con *guards* (`authGuard` y `adminGuard`).

## Páginas

- **Inicio**: portada, estadísticas, categorías y temas recientes.
- **Inicio de sesión**, **Registro de usuarios** y **Recuperar contraseña** (código de verificación de user-service en 2 pasos; sin servidor de correo, el código se muestra en pantalla).
- **Modificación de perfil**: datos personales, cambio de contraseña, mis temas y mis reportes.
- **Temas**: búsqueda y filtro por categoría. **Detalle de tema**: comentarios, editar, eliminar y reportar.
- **Publicar y editar tema**.
- **Administración**: moderación, usuarios y categorías.

### Validaciones de contraseña (6)
Entre 8 y 20 caracteres, al menos una mayúscula, una minúscula, un número y un carácter especial,
y sin espacios. Además, la confirmación debe coincidir. Todos los formularios validan cada campo.

## Usuarios de prueba

| Usuario | Contraseña | Rol |
|---|---|---|
| admin_foro, carla_mod | Admin1234 | ADMIN |
| maria_dev, juan_gamer, sofia_music | Usuario1234 | USUARIO |

## Ejecutar (local)

1. Levantar los microservicios en este orden: user-service (8083), forum-service (8084) y moderation-service (8085).
2. Frontend:

```
npm install
ng serve
```

Abrir `http://localhost:4200`.

## Pruebas unitarias y cobertura (Karma + Jasmine + SonarQube)

Las pruebas no necesitan los microservicios: las respuestas de las APIs se simulan con `HttpTestingController`.

```
npm test                  (Karma en Chrome, modo interactivo)
npm run test:cobertura    (sin interfaz; genera coverage/foro-web/lcov.info, minimo 80%)
```

Análisis en SonarQube (servidor local en `http://localhost:9000`, configuración en `sonar-project.properties`):

```
set SONAR_TOKEN=token_generado_en_sonarqube
npm run test:cobertura
npm run sonar
```
