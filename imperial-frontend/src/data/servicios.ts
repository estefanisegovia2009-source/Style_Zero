import type { Servicio } from '../types'

export const servicios: Servicio[] = [
  {
    id: 1,
    nombre: 'Corte clásico',
    descripcion: 'Corte clásico personalizado según tu estilo.',
    precio: 20000,
    duracionTurno: 45,
    duracionMostrada: '45 min',
  },

  {
    id: 2,
    nombre: 'Corte Y Barba',
    descripcion: 'Corte personalizado con diseño.',
    precio: 23000,
    duracionTurno: 45,
    duracionMostrada: '45 min',
  },

  {
    id: 3,
    nombre: 'Barba',
    descripcion: 'Servicio profesional de barba.',
    precio: 11000,
    duracionTurno: 30,
    duracionMostrada: '30 min',
  },
]