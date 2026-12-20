// URLs de los microservicios en el Cloud (contenedores Docker en Render).
// Se usa en el build de produccion (npm run build / imagen Docker) en lugar de environment.ts
export const environment = {
  apiUsuarios: 'https://foro-user-service-1-0.onrender.com/api',
  apiForo: 'https://foro-forum-service-1-0.onrender.com/api',
  apiModeracion: 'https://foro-moderation-service-1-0.onrender.com/api',
};
