import { apiService } from './api.service';
import type { Pedido, PedidoExtendido, FiltrosPedido } from '../types/pedido.types';

class PedidoService {
  private readonly endpoint = '/api/pedido';

  async listarPedidos(
    filtros: FiltrosPedido,
    startRow: number = 1,
    maxRows: number = 100
  ): Promise<Pedido[]> {
    try {
      // Asegurar autenticación
      if (!apiService.getToken()) {
        await apiService.authenticate();
      }

      // Construir la cláusula WHERE
      let whereClause = '1=1';

      if (filtros.year) {
        whereClause += ` AND YEAR(pedido.fecha_pedido)=${filtros.year}`;
      }

      if (filtros.folio) {
        whereClause += ` AND pedido.folio LIKE '%${filtros.folio}%'`;
      }

      if (filtros.id_proveedor) {
        whereClause += ` AND pedido.id_proveedor=${filtros.id_proveedor}`;
      }

      if (filtros.fecha_desde) {
        whereClause += ` AND pedido.fecha_pedido>='${filtros.fecha_desde}'`;
      }

      if (filtros.fecha_hasta) {
        whereClause += ` AND pedido.fecha_pedido<='${filtros.fecha_hasta}'`;
      }

      if (filtros.id_estado_surtido) {
        whereClause += ` AND pedido.id_estado_surtido=${filtros.id_estado_surtido}`;
      }

      console.log('WHERE Clause:', whereClause);

      const response = await apiService.getApi().get<any>(`${this.endpoint}/ListaSelAll`, {
        params: {
          startRowIndex: startRow,
          maximumRows: maxRows,
          Where: whereClause,
          OrderBy: 'pedido.fecha_pedido DESC',
        },
      });

      // La API devuelve un objeto con la estructura: {pedidos: Array, RowCount: number}
      if (response.data && response.data.pedidos) {
        return response.data.pedidos;
      }

      // Si la estructura es diferente, devolver array vacío
      return [];
    } catch (error) {
      console.error('Error al listar pedidos:', error);
      throw error;
    }
  }

  async obtenerPedido(id: number): Promise<Pedido> {
    try {
      if (!apiService.getToken()) {
        await apiService.authenticate();
      }

      const response = await apiService.getApi().get<Pedido>(`${this.endpoint}/Get`, {
        params: { id },
      });

      return response.data;
    } catch (error) {
      console.error('Error al obtener pedido:', error);
      throw error;
    }
  }

  async crearPedido(pedido: Partial<Pedido>): Promise<Pedido> {
    try {
      if (!apiService.getToken()) {
        await apiService.authenticate();
      }

      const response = await apiService.getApi().post<Pedido>(`${this.endpoint}/Post`, pedido);

      return response.data;
    } catch (error) {
      console.error('Error al crear pedido:', error);
      throw error;
    }
  }

  async actualizarPedido(id: number, pedido: Partial<Pedido>): Promise<Pedido> {
    try {
      if (!apiService.getToken()) {
        await apiService.authenticate();
      }

      const response = await apiService.getApi().put<Pedido>(`${this.endpoint}/Put`, pedido, {
        params: { Id: id },
      });

      return response.data;
    } catch (error) {
      console.error('Error al actualizar pedido:', error);
      throw error;
    }
  }
}

export const pedidoService = new PedidoService();
export default pedidoService;
