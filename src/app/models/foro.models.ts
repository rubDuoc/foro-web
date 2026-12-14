// MODELO (MVC): mismas entidades (en formato JSON) que devuelven user-service, forum-service y moderation-service

export type Rol = 'USUARIO' | 'ADMIN';
export type TipoContenido = 'TEMA' | 'COMENTARIO';
export type EstadoReporte = 'PENDIENTE' | 'RESUELTO' | 'DESCARTADO';
export type TipoAccion = 'BANEAR' | 'DESBANEAR' | 'DESCARTAR';

// La API nunca devuelve la contraseña
export interface Usuario {
  id: number;
  username: string;
  email: string;
  nombre: string;
  rol: Rol;
  fechaRegistro: string;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  icono: string; // clase de Bootstrap Icons (se asigna en el frontend segun el nombre)
}

// Los temas y comentarios baneados no los devuelve forum-service
export interface Tema {
  id: number;
  titulo: string;
  contenido: string;
  usuarioId: number;
  categoriaId: number;
  categoria: string;
  fechaCreacion: string;
}

export interface Comentario {
  id: number;
  contenido: string;
  usuarioId: number;
  temaId: number;
  fechaCreacion: string;
}

export interface Reporte {
  id: number;
  tipoContenido: TipoContenido;
  contenidoId: number;
  usuarioId: number;
  motivo: string;
  extracto: string;
  estado: EstadoReporte;
  fechaReporte: string;
  fechaResolucion?: string;
}

export interface Moderacion {
  id: number;
  tipoContenido: TipoContenido;
  contenidoId: number;
  accion: TipoAccion;
  adminId: number;
  motivo: string;
  reporteId?: number;
  fecha: string;
}

// Respuesta de error comun de los tres microservicios
export interface ErrorApi {
  status: number;
  mensaje: string;
  detalles?: Record<string, string>;
}

// Icono de Bootstrap Icons para cada categoria (forum-service no guarda iconos)
const ICONOS: Record<string, string> = {
  tecnologia: 'bi-cpu',
  videojuegos: 'bi-controller',
  deportes: 'bi-trophy',
  musica: 'bi-music-note-beamed',
  'cine y series': 'bi-film',
  libros: 'bi-book',
  fotografia: 'bi-camera',
  viajes: 'bi-globe',
};

export function iconoCategoria(nombre: string): string {
  const clave = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  return ICONOS[clave] ?? 'bi-chat-square-text';
}
