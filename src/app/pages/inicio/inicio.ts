import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { API_URL } from '../../config/api.config';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { Producto, ProductoService } from '../../services/productoService';
import { Venta, VentaService } from '../../services/ventaService';
import { ReporteService, ReporteVentas } from '../../services/reporteService';

@Component({
  imports: [RouterLink],
  selector: 'app-inicio',
  styleUrl: './inicio.css',
  templateUrl: './inicio.html',
})
export class Inicio implements OnInit {
  auth = inject(AuthService);
  private productoService = inject(ProductoService);
  private ventaService = inject(VentaService);
  private reporteService = inject(ReporteService);

  fechaHoy = '';

  reporteHoy = signal<ReporteVentas | null>(null);
  cargandoReporte = signal(false);
  errorReporte = signal('');

  ventasRecientes = signal<Venta[]>([]);
  cargandoVentas = signal(false);
  errorVentas = signal('');

  productosStockBajo = signal<Producto[]>([]);
  totalStockBajo = signal(0);
  cargandoStock = signal(false);
  errorStock = signal('');

  ngOnInit(): void {
    this.cargarInicio();
  }

  esAdmin(): boolean {
    return this.auth.usuario()?.roles.includes('ROLE_ADMIN') ?? false;
  }

  private formatearFecha(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }

  cargarInicio(): void {
    this.fechaHoy = this.formatearFecha(new Date());
    this.cargarStockBajo();
    this.cargarVentasRecientes();

    if (this.esAdmin()) {
      this.cargarReporteHoy();
    }
  }

  private cargarReporteHoy(): void {
    this.cargandoReporte.set(true);
    this.errorReporte.set('');
    this.reporteHoy.set(null);
    this.reporteService.consultarVentas(this.fechaHoy, this.fechaHoy).subscribe({
      next: (respuesta) => {
        this.cargandoReporte.set(false);
        if (!respuesta.success || !respuesta.data) {
          this.errorReporte.set('No se pudo obtener el resumen de ventas de hoy.');
          return;
        }
        this.reporteHoy.set(respuesta.data);
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoReporte.set(false);
        this.errorReporte.set(this.obtenerMensajeError(err, 'No se pudo obtener el resumen de ventas.'));
      }
    });
  }

  private cargarVentasRecientes(): void {
    this.cargandoVentas.set(true);
    this.errorVentas.set('');
    this.ventasRecientes.set([]);
    this.ventaService.listarVentas(0, true).subscribe({
      next: (respuesta) => {
        this.cargandoVentas.set(false);

        if (!respuesta.success || !respuesta.data) {
          this.errorVentas.set('No se pudieron consultar las últimas ventas.');
          return;
        }
        this.ventasRecientes.set(respuesta.data.content.slice(0, 5));
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoVentas.set(false);
        this.errorVentas.set(this.obtenerMensajeError(err, 'No se pudieron consultar las últimas ventas.'));
      }
    });
  }

  private cargarStockBajo(): void {
    this.cargandoStock.set(true);
    this.errorStock.set('');
    this.productosStockBajo.set([]);
    this.totalStockBajo.set(0);
    this.productoService.listarStockBajo(10).subscribe({
      next: (respuesta) => {
        this.cargandoStock.set(false);
        if (!respuesta.success || !respuesta.data) {
          this.errorStock.set('No se pudo consultar el stock bajo.');
          return;
        }
        this.productosStockBajo.set(respuesta.data.content);
        this.totalStockBajo.set(respuesta.data.totalElements);
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoStock.set(false);
        this.errorStock.set(this.obtenerMensajeError(err, 'No se pudo consultar el stock bajo.'));
      }
    });
  }

  formatearFechaVenta(fecha: string): string {
    return fecha.replace('T', ' ').substring(0, 16);
  }
  private obtenerMensajeError(err: HttpErrorResponse, mensajePorDefecto: string): string {
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor.';
    }
    if (err.status === 403) {
      return 'No tienes permisos para consultar esta información.';
    }
    return err.error?.message || mensajePorDefecto;
  }
}
