// Tipos para el sistema de pedidos
export interface Pedido {
  id_pedido: number;
  folio: string;
  consecutivo_completo: string | null;
  id_tipo_documento_pedido: number;
  id_tipo_pedido: number | null;
  id_proveedor: number;
  id_procedimiento_adquisicion: number | null;
  fecha_pedido: string;
  numero_contrato: string | null;
  destinatario_factura: string | null;
  direccion_entrega: string | null;
  fecha_entrega: string | null;
  tiempo_entrega: string | null;
  persona_elaboro: string | null;
  persona_autorizo: string | null;
  iniciales: string | null;
  subtotal: number;
  total_iva: number;
  total_retenciones: number;
  monto_total: number;
  id_estado_pedido: number;
  id_estado_surtido: number | null;
  observaciones: string | null;
  fecha_registro: string;
  hora_registro: string;
  id_usuario_registro: number;
  fecha_modifica: string | null;
  hora_modifica: string | null;
  id_usuario_modifica: number | null;
  fecha_aprueba: string | null;
  hora_aprueba: string | null;
  id_usuario_aprueba: number | null;
  id_archivo_firma: number | null;
}

export interface PedidoDetalle {
  id_pedido_detalle: number;
  id_pedido: number;
  id_requisicion_detalle: string | null;
  id_requisicion: number | null;
  clave_presupuestal: string | null;
  nombre_partida: string | null;
  id_insumo: number;
  descripcion: string;
  numero_partida: string | null;
  anio: number | null;
  cantidad: number;
  cantidad_surtida: number | null;
  unidad: string;
  precio_unitario: number;
  subtotal: number;
  iva: number;
  retenciones: number;
  total: number;
}

export interface Proveedor {
  id_proveedor: number;
  razon_social: string;
  rfc: string;
  tipo_persona: string;
  nombre_contacto: string | null;
  correo_electronico: string | null;
  telefono: string | null;
  direccion: string | null;
  activo: boolean;
}

export interface PedidoExtendido extends Pedido {
  proveedor?: Proveedor;
  detalles?: PedidoDetalle[];
}

export interface FiltrosPedido {
  year: string;
  folio?: string;
  id_proveedor?: number;
  clave_presupuestal?: string;
  tipo_pedido?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  id_estado_surtido?: number;
}

export interface EstadisticasPedido {
  total_pedidos: number;
  monto_total: number;
  pedidos_completos: number;
  pedidos_pendientes: number;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}
