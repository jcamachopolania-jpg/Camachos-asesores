(async function () {
  async function cargar(nombre) {
    const respuesta = await fetch(nombre + ".json", { cache: "no-store" });
    if (!respuesta.ok) throw new Error("No se pudo cargar " + nombre);
    return respuesta.json();
  }

  try {
    const [tramites, bitacora] = await Promise.all([
      cargar("tramites_operativos"),
      cargar("bitacora_seguimientos")
    ]);

    window.tramitesOperativos = Array.isArray(tramites) ? tramites : [];
    window.bitacoraSeguimientos = Array.isArray(bitacora) ? bitacora : [];
    window.datosCamachosListos = true;

    if (typeof renderSidebar === "function") renderSidebar();
    window.dispatchEvent(new CustomEvent("datos-camachos-cargados"));
  } catch (error) {
    console.error("Error restaurando datos operativos:", error);
  }
})();
