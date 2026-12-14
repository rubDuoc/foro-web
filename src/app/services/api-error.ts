import { HttpErrorResponse } from '@angular/common/http';

import { ErrorApi } from '../models/foro.models';

// Convierte un error HTTP en un mensaje para mostrar en pantalla
export function mensajeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica que los microservicios esten en ejecucion.';
    }
    const cuerpo = error.error as ErrorApi | null;
    if (cuerpo?.detalles && Object.keys(cuerpo.detalles).length) {
      return Object.values(cuerpo.detalles).join('. ');
    }
    if (cuerpo?.mensaje) {
      return cuerpo.mensaje;
    }
    return `Error ${error.status} en la solicitud`;
  }
  return error instanceof Error ? error.message : 'Ocurrio un error inesperado';
}
