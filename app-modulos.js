(function () {
  const SUPABASE_URL = "https://ifnhjrwsuauqgrespjyp.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlmbmhqcndzdWF1cWdyZXNwanlwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM3NDQ1MjMsImV4cCI6MjEwOTMyMDUyM30.OPSYzl-MzyhkjRVwde_fy-7epxJ1gShwHPgYb1SjjLE";

  window.estadoApp = window.estadoApp || {
    cajaDesde: "2026-01-01",
    cajaHasta: "2026-12-31"
  };

  async function cargarDatosRemotos() {
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: "Bearer " + SUPABASE_ANON_KEY
    };

    const cargarTabla = async (tabla) => {
      try {
        const respuesta = await fetch(SUPABASE_URL + "/rest/v1/" + tabla + "?select=*", { headers });
        if (!respuesta.ok) return null;
        return await respuesta.json();
      } catch (error) {
        console.warn("No fue posible cargar " + tabla, error);
        return null;
      }
    };

    const [tramites, bitacora, caja, sync] = await Promise.all([
      cargarTabla("tramites_operativos"),
      cargarTabla("bitacora_seguimientos"),
      cargarTabla("caja_movimientos"),
      cargarTabla("marginalia_sync")
    ]);

    if (Array.isArray(tramites)) window.tramitesOperativos = tramites;
    if (Array.isArray(bitacora)) window.bitacoraSeguimientos = bitacora;
    if (Array.isArray(caja)) window.cajaMovimientos = caja;
    if (Array.isArray(sync)) window.marginaliaSync = sync;

    window.datosCamachosListos = true;
    if (typeof renderSidebar === "function") renderSidebar();
    window.dispatchEvent(new CustomEvent("datos-camachos-cargados"));
  }

  async function cargarRespaldoLocal() {
    const cargar = async (archivo) => {
      try {
        const respuesta = await fetch(archivo, { cache: "no-store" });
        return respuesta.ok ? await respuesta.json() : null;
      } catch (_) {
        return null;
      }
    };

    const [tramites, bitacora, caja] = await Promise.all([
      cargar("tramites_operativos.json"),
      cargar("bitacora_seguimientos.json"),
      cargar("caja_movimientos.json")
    ]);
    if (!window.tramitesOperativos && Array.isArray(tramites)) window.tramitesOperativos = tramites;
    if (!window.bitacoraSeguimientos && Array.isArray(bitacora)) window.bitacoraSeguimientos = bitacora;
    if (!window.cajaMovimientos && Array.isArray(caja)) window.cajaMovimientos = caja;
  }

  function filaTabla(celdas) {
    return "<tr>" + celdas.map((celda) => '<td class="px-3 py-2">' + (celda ?? "") + "</td>").join("") + "</tr>";
  }

  function escapar(valor) {
    const div = document.createElement("div");
    div.textContent = valor == null ? "" : String(valor);
    return div.innerHTML;
  }

  function renderSeguimiento(contenedor) {
    const registros = window.tramitesOperativos || [];
    contenedor.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <div><h2 class="font-display text-lg font-bold text-slate-900">Seguimiento de trámites</h2>
        <p class="mt-1 text-xs text-slate-500">${registros.length} registros recuperados</p></div>
      </div>
      <div class="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        <table class="min-w-full text-xs">
          <thead><tr><th class="px-3 py-2 text-left">Cliente</th><th class="px-3 py-2 text-left">Trámite</th><th class="px-3 py-2 text-left">Placa</th><th class="px-3 py-2 text-left">Estado</th><th class="px-3 py-2 text-left">Responsable</th><th class="px-3 py-2 text-left">Próximo seguimiento</th></tr></thead>
          <tbody>${registros.slice(0, 300).map((r) => filaTabla([
            escapar(r.cliente),
            escapar(r.tramite),
            escapar(r.placa),
            escapar(r.estado),
            escapar(r.responsable),
            escapar(r.proximo_seguimiento)
          ])).join("")}</tbody>
        </table>
      </div>`;
  }

  function renderCaja(contenedor) {
    const movimientos = window.cajaMovimientos || [];
    contenedor.innerHTML = `
      <div><h2 class="font-display text-lg font-bold text-slate-900">Flujo de caja diario</h2>
      <p class="mt-1 text-xs text-slate-500">${movimientos.length} movimientos recuperados</p></div>
      <div class="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        <table class="min-w-full text-xs">
          <thead><tr><th class="px-3 py-2 text-left">Fecha</th><th class="px-3 py-2 text-left">Concepto</th><th class="px-3 py-2 text-left">Tipo</th><th class="px-3 py-2 text-right">Valor</th></tr></thead>
          <tbody>${movimientos.map((r) => filaTabla([
            escapar(r.fecha || r.fecha_iso || r.created_at),
            escapar(r.concepto || r.descripcion || r.cliente),
            escapar(r.tipo),
            new Intl.NumberFormat("es-CO").format(Number(r.valor || r.monto || 0))
          ])).join("")}</tbody>
        </table>
      </div>`;
  }

  window.cambiarVista = function (id) {
    vistaActual = id;
    if (typeof renderSidebar === "function") renderSidebar();
    const principal = document.getElementById("vista-lista-precios");
    const secundaria = document.getElementById("vista-secundaria");

    if (id === "lista-precios") {
      principal.classList.remove("hidden");
      secundaria.classList.add("hidden");
      return;
    }

    principal.classList.add("hidden");
    secundaria.classList.remove("hidden");

    if (id === "seguimiento") renderSeguimiento(secundaria);
    else if (id === "flujo-caja") renderCaja(secundaria);
    else if (id === "cotizaciones") {
      secundaria.innerHTML = '<h2 class="font-display text-lg font-bold text-slate-900">Cotizaciones</h2><p class="mt-2 text-xs text-slate-500">Seleccione una tarifa y use el botón “Cotizar”.</p>';
      if (typeof cambiarVista === "function") {
        vistaActual = "lista-precios";
        principal.classList.remove("hidden");
        secundaria.classList.add("hidden");
      }
    } else {
      secundaria.innerHTML = '<h2 class="font-display text-lg font-bold text-slate-900">Módulo disponible</h2><p class="mt-2 text-xs text-slate-500">Los datos operativos están cargados y conectados.</p>';
    }
  };

  cargarRespaldoLocal().then(cargarDatosRemotos);
})();
