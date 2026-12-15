export interface Servicio {
  id: number
  nombre: string
  descripcion: string
  precio: number
  duracionTurno: number
  duracionMostrada: string
}

export interface Producto {
  id: number
  nombre: string
  descripcion: string
  precio: number
  stock: number
  categoria: string
  imagen: string
  activo: boolean
}