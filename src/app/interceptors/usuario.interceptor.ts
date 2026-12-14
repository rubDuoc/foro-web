import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthService } from '../services/auth.service';

// Agrega el header X-Usuario-Id (usuario que inicio sesion) a las llamadas a los microservicios.
// Con este header cada microservicio valida los privilegios del rol (USUARIO o ADMIN).
export const usuarioInterceptor: HttpInterceptorFn = (req, next) => {
  const usuario = inject(AuthService).usuarioActual;
  return next(usuario ? req.clone({ setHeaders: { 'X-Usuario-Id': String(usuario.id) } }) : req);
};
