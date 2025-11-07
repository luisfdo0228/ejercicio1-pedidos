<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { pedidoService } from './services/pedido.service';
import type { Pedido, FiltrosPedido, EstadisticasPedido } from './types/pedido.types';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Estado reactivo
const pedidos = ref<Pedido[]>([]);
const loading = ref(false);
const showResults = ref(false);
const selectedPedido = ref<Pedido | null>(null);
const showModal = ref(false);
const showAdvancedModal = ref(false);
const sortColumn = ref<string>('');
const sortDirection = ref<'asc' | 'desc'>('asc');

// Filtros básicos
const filtros = reactive<FiltrosPedido>({
  year: '',
  folio: '',
  fecha_desde: '',
  fecha_hasta: '',
});

// Filtros avanzados
const filtrosAvanzados = reactive({
  monto_desde: '',
  monto_hasta: '',
  palabras_clave: '',
});

// Estadísticas computadas
const estadisticas = computed<EstadisticasPedido>(() => {
  if (!Array.isArray(pedidos.value)) {
    return {
      total_pedidos: 0,
      monto_total: 0,
      pedidos_completos: 0,
      pedidos_pendientes: 0,
    };
  }

  return {
    total_pedidos: pedidos.value.length,
    monto_total: pedidos.value.reduce((sum, p) => sum + (p.monto_total || 0), 0),
    pedidos_completos: pedidos.value.filter(p => p.id_estado_surtido === 1).length,
    pedidos_pendientes: pedidos.value.filter(p => p.id_estado_surtido === 3).length,
  };
});

// Funciones
const buscarPedidos = async () => {
  // Comentado temporalmente para probar si hay datos
  // if (!filtros.year) {
  //   alert('Por favor seleccione un año para realizar la búsqueda.');
  //   return;
  // }

  loading.value = true;
  showResults.value = false;

  try {
    const resultados = await pedidoService.listarPedidos(filtros);
    console.log('Resultados de la API:', resultados);

    // Asegurarse de que sea un array
    if (Array.isArray(resultados)) {
      pedidos.value = resultados;
    } else {
      pedidos.value = [];
      console.warn('La API no devolvió un array:', resultados);
    }

    showResults.value = true;
  } catch (error) {
    console.error('Error al buscar pedidos:', error);
    alert('Error al consultar pedidos. Verifique la conexión con el servidor.');
  } finally {
    loading.value = false;
  }
};

const limpiarFiltros = () => {
  filtros.folio = '';
  filtros.id_proveedor = undefined;
  filtros.clave_presupuestal = '';
  filtros.tipo_pedido = '';
  filtros.fecha_desde = '2024-01-01';
  filtros.fecha_hasta = '2024-12-31';
  filtros.id_estado_surtido = undefined;
};

const verDetalle = (pedido: Pedido) => {
  selectedPedido.value = pedido;
  showModal.value = true;
};

const mostrarFiltrosAvanzados = () => {
  showAdvancedModal.value = true;
};

const limpiarFiltrosAvanzados = () => {
  filtrosAvanzados.monto_desde = '';
  filtrosAvanzados.monto_hasta = '';
  filtrosAvanzados.palabras_clave = '';
};

const aplicarFiltrosAvanzados = () => {
  showAdvancedModal.value = false;
  // Los filtros se aplicarán en la computed property pedidosFiltrados
};

// Pedidos filtrados con filtros avanzados
const pedidosFiltrados = computed(() => {
  let resultado = Array.isArray(pedidos.value) ? [...pedidos.value] : [];

  // Filtro por monto
  if (filtrosAvanzados.monto_desde) {
    const montoDesde = parseFloat(filtrosAvanzados.monto_desde);
    resultado = resultado.filter(p => p.monto_total >= montoDesde);
  }

  if (filtrosAvanzados.monto_hasta) {
    const montoHasta = parseFloat(filtrosAvanzados.monto_hasta);
    resultado = resultado.filter(p => p.monto_total <= montoHasta);
  }

  // Filtro por palabras clave
  if (filtrosAvanzados.palabras_clave) {
    const keywords = filtrosAvanzados.palabras_clave.toLowerCase().split(' ');
    resultado = resultado.filter(p => {
      const searchText = `${p.descripcion_articulo} ${p.observaciones} ${p.nombre_proveedor}`.toLowerCase();
      return keywords.some(keyword => searchText.includes(keyword));
    });
  }

  return resultado;
});

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-MX', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(amount);
};

const exportToExcel = () => {
  if (pedidos.value.length === 0) {
    alert('No hay datos para exportar.');
    return;
  }

  // Preparar datos para exportar
  const dataToExport = pedidos.value.map((pedido) => ({
    'Folio': pedido.folio,
    'Fecha Pedido': formatDate(pedido.fecha_pedido),
    'Iniciales': pedido.iniciales,
    'Proveedor': pedido.nombre_proveedor || '-',
    'RFC': pedido.rfc_proveedor || '-',
    'Clave Presupuestal': pedido.clave_presupuestal || '-',
    'Cantidad': pedido.cantidad_pedida || 0,
    'Precio': pedido.precio_unitario || 0,
    'Monto Total': pedido.monto_total,
    'Observaciones': pedido.observaciones || '-',
  }));

  // Crear libro de Excel
  const worksheet = XLSX.utils.json_to_sheet(dataToExport);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Pedidos');

  // Descargar archivo
  const fileName = `Pedidos_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(workbook, fileName);
};

const exportToPDF = () => {
  if (pedidos.value.length === 0) {
    alert('No hay datos para exportar.');
    return;
  }

  const doc = new jsPDF('landscape');

  // Título
  doc.setFontSize(16);
  doc.text('Reporte de Pedidos', 14, 15);

  // Fecha del reporte
  doc.setFontSize(10);
  doc.text(`Fecha: ${new Date().toLocaleDateString('es-MX')}`, 14, 22);

  // Estadísticas
  doc.setFontSize(12);
  doc.text(`Total de Pedidos: ${estadisticas.value.total_pedidos}`, 14, 30);
  doc.text(`Monto Total: ${formatCurrency(estadisticas.value.monto_total)}`, 100, 30);

  // Tabla
  const tableData = pedidos.value.map((pedido) => [
    pedido.folio,
    formatDate(pedido.fecha_pedido),
    pedido.iniciales,
    pedido.nombre_proveedor || '-',
    pedido.cantidad_pedida || 0,
    formatCurrency(pedido.precio_unitario || 0),
    formatCurrency(pedido.monto_total),
  ]);

  autoTable(doc, {
    head: [['Folio', 'Fecha', 'Iniciales', 'Proveedor', 'Cantidad', 'Precio', 'Total']],
    body: tableData,
    startY: 35,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [13, 75, 118] },
  });

  // Descargar PDF
  const fileName = `Pedidos_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};

const printReport = () => {
  window.print();
};

// Función de ordenamiento
const sortTable = (column: string) => {
  if (sortColumn.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortColumn.value = column;
    sortDirection.value = 'asc';
  }
};

// Pedidos ordenados (usa pedidosFiltrados)
const pedidosOrdenados = computed(() => {
  if (!sortColumn.value) {
    return pedidosFiltrados.value;
  }

  const sorted = [...pedidosFiltrados.value].sort((a: any, b: any) => {
    let aVal = a[sortColumn.value];
    let bVal = b[sortColumn.value];

    // Manejar valores nulos/undefined
    if (aVal === null || aVal === undefined) aVal = '';
    if (bVal === null || bVal === undefined) bVal = '';

    // Convertir a string para comparación
    aVal = String(aVal).toLowerCase();
    bVal = String(bVal).toLowerCase();

    if (aVal < bVal) return sortDirection.value === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection.value === 'asc' ? 1 : -1;
    return 0;
  });

  return sorted;
});

onMounted(() => {
  // Configuración inicial
});
</script>

<template>
  <div class="app-container">
    <div class="main-container">
      <!-- Header -->
      <div class="page-header">
        <h1 class="page-title">
          <i class="fas fa-search"></i>
          Consulta de Pedidos
        </h1>
        <p class="page-subtitle">
          Consulte y analice todas las órdenes de pedido de compras con información detallada y filtros avanzados
        </p>
      </div>

      <!-- Sección de Filtros -->
      <div class="filters-section">
        <h3 class="filters-title">
          <i class="fas fa-filter"></i>
          Filtros de Búsqueda
        </h3>

        <div class="row">
          <div class="col-md-3 mb-3">
            <label class="form-label">Año *</label>
            <select class="form-select" v-model="filtros.year" required>
              <option value="">Seleccione un año</option>
              <option value="2024" selected>2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2021">2021</option>
              <option value="2020">2020</option>
            </select>
          </div>

          <div class="col-md-3 mb-3">
            <label class="form-label">Folio</label>
            <input type="text" class="form-control" v-model="filtros.folio" placeholder="Ej: PED-2024-001">
          </div>

          <div class="col-md-3 mb-3">
            <label class="form-label">Proveedor</label>
            <select class="form-select" v-model="filtros.id_proveedor">
              <option value="">Todos los proveedores</option>
              <option value="1">Distribuidora Industrial del Centro S.A. de C.V.</option>
              <option value="2">Suministros Técnicos Hidalgo S.A. de C.V.</option>
              <option value="3">Comercializadora de Equipos Gubernamentales</option>
              <option value="4">Papelería y Suministros Oficina Total</option>
              <option value="5">Constructora y Servicios Múltiples del Estado</option>
            </select>
          </div>

          <div class="col-md-3 mb-3">
            <label class="form-label">Clave Presupuestal</label>
            <select class="form-select" v-model="filtros.clave_presupuestal">
              <option value="">Todas las claves</option>
              <option value="2110">2110 - Materiales de Administración</option>
              <option value="2120">2120 - Materiales y Artículos de Construcción</option>
              <option value="2140">2140 - Materiales y Artículos Metálicos</option>
              <option value="2150">2150 - Material Eléctrico y Electrónico</option>
              <option value="2160">2160 - Material de Limpieza</option>
              <option value="2170">2170 - Materiales y Útiles de Impresión</option>
            </select>
          </div>

          <div class="col-md-3 mb-3">
            <label class="form-label">Tipo de Pedido</label>
            <select class="form-select" v-model="filtros.tipo_pedido">
              <option value="">Todos los tipos</option>
              <option value="NORMAL">Normal</option>
              <option value="URGENTE">Urgente</option>
              <option value="PROGRAMADO">Programado</option>
              <option value="ESPECIAL">Especial</option>
            </select>
          </div>

          <div class="col-md-3 mb-3">
            <label class="form-label">Fecha Desde</label>
            <input type="date" class="form-control" v-model="filtros.fecha_desde">
          </div>

          <div class="col-md-3 mb-3">
            <label class="form-label">Fecha Hasta</label>
            <input type="date" class="form-control" v-model="filtros.fecha_hasta">
          </div>

          <div class="col-md-3 mb-3">
            <label class="form-label">Estado</label>
            <select class="form-select" v-model="filtros.id_estado_surtido">
              <option value="">Todos los estados</option>
              <option value="1">Completo</option>
              <option value="3">Pendiente</option>
              <option value="2">Parcial</option>
            </select>
          </div>
        </div>

        <div class="row mt-3">
          <div class="col-12">
            <div class="d-flex gap-3 flex-wrap">
              <button type="button" class="btn btn-primary" @click="buscarPedidos" :disabled="loading">
                <i class="fas fa-search"></i>
                {{ loading ? 'Buscando...' : 'Buscar' }}
              </button>
              <button type="button" class="btn btn-secondary" @click="limpiarFiltros">
                <i class="fas fa-eraser"></i>
                Limpiar Filtros
              </button>
              <button type="button" class="btn btn-info" @click="mostrarFiltrosAvanzados">
                <i class="fas fa-cog"></i>
                Filtros Avanzados
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Estadísticas -->
      <div v-if="showResults" class="stats-cards">
        <div class="stat-card">
          <div class="stat-number">{{ estadisticas.total_pedidos }}</div>
          <div class="stat-label">Total de Pedidos</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ formatCurrency(estadisticas.monto_total) }}</div>
          <div class="stat-label">Monto Total</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ estadisticas.pedidos_completos }}</div>
          <div class="stat-label">Pedidos Completos</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ estadisticas.pedidos_pendientes }}</div>
          <div class="stat-label">Pedidos Pendientes</div>
        </div>
      </div>

      <!-- Resultados -->
      <div class="results-section">
        <div class="results-header">
          <h3 class="results-title">
            <i class="fas fa-table"></i>
            Resultados de la Consulta
          </h3>
          <div class="export-buttons" v-if="showResults && pedidos.length > 0">
            <button type="button" class="btn btn-success" @click="exportToExcel">
              <i class="fas fa-file-excel"></i>
              Exportar a Excel
            </button>
            <button type="button" class="btn btn-warning" @click="exportToPDF">
              <i class="fas fa-file-pdf"></i>
              Exportar a PDF
            </button>
            <button type="button" class="btn btn-info" @click="printReport">
              <i class="fas fa-print"></i>
              Imprimir
            </button>
          </div>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="loading-spinner">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Cargando...</span>
          </div>
          <p class="mt-3">Buscando pedidos...</p>
        </div>

        <!-- No Results Message -->
        <div v-else-if="!showResults" class="alert alert-info">
          <i class="fas fa-info-circle"></i>
          Seleccione un año y haga clic en "Buscar" para consultar los pedidos.
        </div>

        <!-- Sin resultados -->
        <div v-else-if="showResults && pedidos.length === 0" class="no-results">
          <i class="fas fa-search fa-3x text-muted mb-3"></i>
          <h4>No se encontraron resultados</h4>
          <p>Intente modificar los filtros de búsqueda para obtener resultados.</p>
        </div>

        <!-- Tabla de Resultados -->
        <div v-else-if="showResults && pedidos.length > 0" class="table-container">
          <div class="table-responsive">
            <table class="table table-striped table-hover">
              <thead>
                <tr>
                  <th @click="sortTable('folio')" class="sortable">
                    Folio
                    <i v-if="sortColumn === 'folio'" :class="sortDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                  </th>
                  <th>Partida</th>
                  <th @click="sortTable('fecha_pedido')" class="sortable">
                    Fecha Pedido
                    <i v-if="sortColumn === 'fecha_pedido'" :class="sortDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                  </th>
                  <th>Tipo</th>
                  <th @click="sortTable('iniciales')" class="sortable">
                    Iniciales
                    <i v-if="sortColumn === 'iniciales'" :class="sortDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                  </th>
                  <th @click="sortTable('nombre_proveedor')" class="sortable">
                    Proveedor
                    <i v-if="sortColumn === 'nombre_proveedor'" :class="sortDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                  </th>
                  <th>R.F.C</th>
                  <th>Clave Presupuestal</th>
                  <th>Nombre de Partida</th>
                  <th @click="sortTable('cantidad_pedida')" class="sortable">
                    Cantidad
                    <i v-if="sortColumn === 'cantidad_pedida'" :class="sortDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                  </th>
                  <th>Cantidad Surtida</th>
                  <th @click="sortTable('precio_unitario')" class="sortable">
                    Precio
                    <i v-if="sortColumn === 'precio_unitario'" :class="sortDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down'"></i>
                  </th>
                  <th>Unidad</th>
                  <th>Observaciones</th>
                  <th>Descripción</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="pedido in pedidosOrdenados" :key="pedido.id_pedido">
                  <td>{{ pedido.folio }}</td>
                  <td>{{ pedido.id_partida || '-' }}</td>
                  <td>{{ formatDate(pedido.fecha_pedido) }}</td>
                  <td><span class="badge bg-secondary">{{ pedido.tipo_pedido || 'NORMAL' }}</span></td>
                  <td>{{ pedido.iniciales }}</td>
                  <td>{{ pedido.nombre_proveedor || '-' }}</td>
                  <td>{{ pedido.rfc_proveedor || '-' }}</td>
                  <td>{{ pedido.clave_presupuestal || '-' }}</td>
                  <td>{{ pedido.nombre_partida || '-' }}</td>
                  <td>{{ pedido.cantidad_pedida || 0 }}</td>
                  <td>{{ pedido.cantidad_surtida || 0 }}</td>
                  <td>{{ formatCurrency(pedido.precio_unitario || 0) }}</td>
                  <td>{{ pedido.unidad_medida || '-' }}</td>
                  <td>{{ pedido.observaciones || '-' }}</td>
                  <td>{{ pedido.descripcion_articulo || '-' }}</td>
                  <td>
                    <button class="btn btn-info btn-sm" @click="verDetalle(pedido)" title="Ver Detalle">
                      <i class="fas fa-eye"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal de Detalle de Pedido -->
    <div v-if="showModal" class="modal show d-block" tabindex="-1" style="background-color: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-xl">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Detalle del Pedido</h5>
            <button type="button" class="btn-close" @click="showModal = false"></button>
          </div>
          <div class="modal-body" v-if="selectedPedido">
            <div class="row">
              <div class="col-md-6">
                <h6 class="text-primary mb-3">Información General</h6>
                <div class="detail-row">
                  <span class="detail-label">Folio:</span>
                  <span class="detail-value">{{ selectedPedido.folio }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Fecha:</span>
                  <span class="detail-value">{{ formatDate(selectedPedido.fecha_pedido) }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Tipo:</span>
                  <span class="detail-value">{{ selectedPedido.tipo_pedido || 'NORMAL' }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Iniciales:</span>
                  <span class="detail-value">{{ selectedPedido.iniciales }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Número de Contrato:</span>
                  <span class="detail-value">{{ selectedPedido.numero_contrato || '-' }}</span>
                </div>
              </div>
              <div class="col-md-6">
                <h6 class="text-primary mb-3">Información del Proveedor</h6>
                <div class="detail-row">
                  <span class="detail-label">Proveedor:</span>
                  <span class="detail-value">{{ selectedPedido.nombre_proveedor || '-' }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">R.F.C:</span>
                  <span class="detail-value">{{ selectedPedido.rfc_proveedor || '-' }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Contacto:</span>
                  <span class="detail-value">{{ selectedPedido.contacto_proveedor || '-' }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Teléfono:</span>
                  <span class="detail-value">{{ selectedPedido.telefono_proveedor || '-' }}</span>
                </div>
              </div>
            </div>

            <hr class="my-4">

            <div class="row">
              <div class="col-12">
                <h6 class="text-primary mb-3">Información Presupuestal</h6>
                <div class="row">
                  <div class="col-md-4">
                    <div class="detail-row">
                      <span class="detail-label">Clave Presupuestal:</span>
                      <span class="detail-value">{{ selectedPedido.clave_presupuestal || '-' }}</span>
                    </div>
                  </div>
                  <div class="col-md-8">
                    <div class="detail-row">
                      <span class="detail-label">Nombre de Partida:</span>
                      <span class="detail-value">{{ selectedPedido.nombre_partida || '-' }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <hr class="my-4">

            <div class="row">
              <div class="col-md-3">
                <div class="detail-row">
                  <span class="detail-label">Cantidad:</span>
                  <span class="detail-value">{{ selectedPedido.cantidad_pedida || 0 }} {{ selectedPedido.unidad_medida || '' }}</span>
                </div>
              </div>
              <div class="col-md-3">
                <div class="detail-row">
                  <span class="detail-label">Cantidad Surtida:</span>
                  <span class="detail-value">{{ selectedPedido.cantidad_surtida || 0 }} {{ selectedPedido.unidad_medida || '' }}</span>
                </div>
              </div>
              <div class="col-md-3">
                <div class="detail-row">
                  <span class="detail-label">Precio Unitario:</span>
                  <span class="detail-value">{{ formatCurrency(selectedPedido.precio_unitario || 0) }}</span>
                </div>
              </div>
              <div class="col-md-3">
                <div class="detail-row">
                  <span class="detail-label">Unidad:</span>
                  <span class="detail-value">{{ selectedPedido.unidad_medida || '-' }}</span>
                </div>
              </div>
            </div>

            <div class="row mt-3">
              <div class="col-md-4">
                <div class="detail-row">
                  <span class="detail-label">Subtotal:</span>
                  <span class="detail-value">{{ formatCurrency(selectedPedido.subtotal) }}</span>
                </div>
              </div>
              <div class="col-md-4">
                <div class="detail-row">
                  <span class="detail-label">IVA:</span>
                  <span class="detail-value">{{ formatCurrency(selectedPedido.total_iva) }}</span>
                </div>
              </div>
              <div class="col-md-4">
                <div class="detail-row">
                  <span class="detail-label fw-bold">Total:</span>
                  <span class="detail-value fw-bold">{{ formatCurrency(selectedPedido.monto_total) }}</span>
                </div>
              </div>
            </div>

            <hr class="my-4">

            <div class="row">
              <div class="col-12">
                <h6 class="text-primary mb-3">Información Adicional</h6>
                <div class="detail-row">
                  <span class="detail-label">Descripción:</span>
                  <span class="detail-value">{{ selectedPedido.descripcion_articulo || 'Sin descripción' }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Observaciones:</span>
                  <span class="detail-value">{{ selectedPedido.observaciones || 'Sin observaciones' }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Dirección de Entrega:</span>
                  <span class="detail-value">{{ selectedPedido.direccion_entrega || '-' }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Tiempo de Entrega:</span>
                  <span class="detail-value">{{ selectedPedido.tiempo_entrega || '-' }}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showModal = false">Cerrar</button>
            <button type="button" class="btn btn-primary" @click="printReport">Imprimir Detalle</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal de Filtros Avanzados -->
    <div v-if="showAdvancedModal" class="modal show d-block" tabindex="-1" style="background-color: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Filtros Avanzados</h5>
            <button type="button" class="btn-close" @click="showAdvancedModal = false"></button>
          </div>
          <div class="modal-body">
            <div class="row">
              <div class="col-md-6 mb-3">
                <label class="form-label">Monto Desde</label>
                <input type="number" class="form-control" v-model="filtrosAvanzados.monto_desde"
                       placeholder="Ej: 1000" step="0.01" min="0">
              </div>
              <div class="col-md-6 mb-3">
                <label class="form-label">Monto Hasta</label>
                <input type="number" class="form-control" v-model="filtrosAvanzados.monto_hasta"
                       placeholder="Ej: 50000" step="0.01" min="0">
              </div>
              <div class="col-md-12 mb-3">
                <label class="form-label">Palabras Clave en Descripción</label>
                <input type="text" class="form-control" v-model="filtrosAvanzados.palabras_clave"
                       placeholder="Ej: computadora papel construcción">
                <small class="text-muted">Separe múltiples palabras con espacios</small>
              </div>
            </div>
            <div class="alert alert-info" v-if="filtrosAvanzados.monto_desde || filtrosAvanzados.monto_hasta || filtrosAvanzados.palabras_clave">
              <i class="fas fa-info-circle"></i>
              Los filtros se aplicarán sobre los resultados actuales de búsqueda.
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showAdvancedModal = false">Cancelar</button>
            <button type="button" class="btn btn-warning" @click="limpiarFiltrosAvanzados">
              <i class="fas fa-eraser"></i>
              Limpiar
            </button>
            <button type="button" class="btn btn-primary" @click="aplicarFiltrosAvanzados">
              <i class="fas fa-check"></i>
              Aplicar Filtros
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  min-height: 100vh;
  background-color: #F5F7FA;
  padding: 20px;
}

.main-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(13, 75, 118, 0.1);
  padding: 30px;
  margin-bottom: 20px;
}

.page-header {
  background: linear-gradient(135deg, #0D4B76 0%, #1A6B9F 100%);
  color: white;
  padding: 25px;
  border-radius: 12px;
  margin-bottom: 30px;
  box-shadow: 0 4px 15px rgba(13, 75, 118, 0.3);
}

.page-title {
  font-size: 2rem;
  font-weight: 600;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 15px;
}

.page-subtitle {
  font-size: 1.1rem;
  opacity: 0.9;
  margin: 10px 0 0 0;
}

.filters-section {
  background: #F8F9FA;
  border: 2px solid #E9ECEF;
  border-radius: 12px;
  padding: 25px;
  margin-bottom: 30px;
}

.filters-title {
  color: #0D4B76;
  font-weight: 600;
  font-size: 1.3rem;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.form-label {
  font-weight: 600;
  color: #0D4B76;
  margin-bottom: 8px;
}

.form-control,
.form-select {
  border: 2px solid #E9ECEF;
  border-radius: 8px;
  padding: 12px 15px;
  font-size: 0.95rem;
  transition: all 0.3s ease;
}

.form-control:focus,
.form-select:focus {
  border-color: #1A6B9F;
  box-shadow: 0 0 0 0.2rem rgba(26, 107, 159, 0.25);
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: linear-gradient(135deg, #0D4B76 0%, #1A6B9F 100%);
  color: white;
  padding: 20px;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 4px 15px rgba(13, 75, 118, 0.3);
}

.stat-number {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 0.9rem;
  opacity: 0.9;
}

.results-section {
  background: white;
  border-radius: 12px;
  padding: 25px;
}

.results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 15px;
}

.results-title {
  color: #0D4B76;
  font-weight: 600;
  font-size: 1.4rem;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.export-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.loading-spinner {
  text-align: center;
  padding: 40px;
}

.no-results {
  text-align: center;
  padding: 40px;
  color: #6C757D;
}

.table-container {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.table {
  margin: 0;
  font-size: 0.9rem;
}

.table thead th {
  background: linear-gradient(135deg, #0D4B76 0%, #1A6B9F 100%);
  color: white;
  border: none;
  padding: 15px 10px;
  font-weight: 600;
  text-align: center;
  vertical-align: middle;
}

.table tbody td {
  padding: 12px 10px;
  vertical-align: middle;
  border-bottom: 1px solid #E9ECEF;
  text-align: center;
}

.table tbody tr:hover {
  background-color: #F8F9FA;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #E9ECEF;
}

.detail-label {
  font-weight: 600;
  color: #0D4B76;
}

.detail-value {
  color: #2C3E50;
}

.modal-header {
  background: linear-gradient(135deg, #0D4B76 0%, #1A6B9F 100%);
  color: white;
  border-bottom: none;
}

.btn-close {
  filter: invert(1);
}

.btn-primary {
  background: linear-gradient(135deg, #0D4B76 0%, #1A6B9F 100%);
  border: none;
  border-radius: 8px;
  padding: 12px 25px;
  font-weight: 600;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(13, 75, 118, 0.3);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(13, 75, 118, 0.4);
}

.btn-success {
  background: linear-gradient(135deg, #27AE60 0%, #2ECC71 100%);
  border: none;
  border-radius: 8px;
  padding: 12px 25px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.btn-warning {
  background: linear-gradient(135deg, #F39C12 0%, #E67E22 100%);
  border: none;
  border-radius: 8px;
  padding: 12px 25px;
  font-weight: 600;
  color: white;
  transition: all 0.3s ease;
}

.btn-info {
  background: linear-gradient(135deg, #3498DB 0%, #2980B9 100%);
  border: none;
  border-radius: 8px;
  padding: 8px 15px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.alert-info {
  background: #CCE5FF;
  border-color: #1A6B9F;
  color: #004085;
}

.sortable {
  cursor: pointer;
  user-select: none;
  position: relative;
  padding-right: 25px !important;
}

.sortable:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.sortable i {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
}
</style>
