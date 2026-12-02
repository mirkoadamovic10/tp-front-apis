
const marcas = [
    "Toyota",
    "Ford",
    "Honda",
    "Chevrolet",
    "Volkswagen",
    "BMW",
    "Mercedes-Benz",
    "Audi",
    "Nissan",
    "Hyundai"
];

const autosContainer = document.getElementById("autosContainer");
const buscador = document.getElementById("buscador");
const filtroAnio = document.getElementById("filtroAnio");
const estadoCarga = document.getElementById("estadoCarga");

let autos = [];

// Obtener modelos desde la API de NHTSA

async function obtenerModelos(marca, anio) {

    const url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(marca)}/modelyear/${anio}/vehicletype/car?format=json`;

    try {
        const respuesta = await fetch(url);

        if (!respuesta.ok) {
            throw new Error("No se pudieron obtener los modelos");
        }

        const datos = await respuesta.json();

        return datos.Results.slice(0, 3).map(auto => ({
            marca: marca,
            modelo: auto.Model_Name,
            anio: anio
        }));

    } catch (error) {
        console.error("Error al obtener modelos de " + marca, error);
        return [];
    }
}

// Buscar imagen del automóvil en Wikimedia Commons

async function obtenerImagen(marca, modelo) {

    const busqueda = `${marca} ${modelo} car`;

    const url = new URL("https://commons.wikimedia.org/w/api.php");

    url.search = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: busqueda,
        gsrnamespace: "6",
        gsrlimit: "1",
        prop: "imageinfo",
        iiprop: "url",
        iiurlwidth: "700",
        format: "json",
        origin: "*"
    });

    try {
        const respuesta = await fetch(url);
        const datos = await respuesta.json();

        const paginas = datos.query?.pages;

        if (!paginas) {
            return null;
        }

        const primeraImagen = Object.values(paginas)[0];

        return primeraImagen.imageinfo?.[0]?.thumburl ||
               primeraImagen.imageinfo?.[0]?.url ||
               null;

    } catch (error) {
        console.error("Error al obtener imagen:", error);
        return null;
    }
}

// Crear tarjeta de automóvil

function crearTarjeta(auto) {

    const tarjeta = document.createElement("article");
    tarjeta.classList.add("auto-card");

    const imagen = document.createElement("img");
    imagen.src = auto.imagen || "";
    imagen.alt = `${auto.marca} ${auto.modelo}`;

    if (!auto.imagen) {
        imagen.alt = "Imagen no disponible";
    }

    imagen.addEventListener("error", () => {
        imagen.removeAttribute("src");
        imagen.alt = "Imagen no disponible";
    });

    const informacion = document.createElement("div");
    informacion.classList.add("auto-info");

    const titulo = document.createElement("h2");
    titulo.textContent = auto.modelo;

    const marca = document.createElement("p");
    marca.textContent = "Marca: " + auto.marca;

    const anio = document.createElement("p");
    anio.textContent = "Año: " + auto.anio;

    const enlace = document.createElement("a");
    enlace.href = `https://www.google.com/search?q=${encodeURIComponent(auto.marca + " " + auto.modelo)}`;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = "Ver más información";

    informacion.append(titulo, marca, anio, enlace);
    tarjeta.append(imagen, informacion);

    return tarjeta;
}

// Mostrar automóviles en pantalla

function mostrarAutos(lista) {

    autosContainer.innerHTML = "";

    if (lista.length === 0) {
        estadoCarga.textContent = "No se encontraron automóviles.";
        return;
    }

    estadoCarga.textContent = `Se encontraron ${lista.length} automóviles.`;

    lista.forEach(auto => {
        autosContainer.appendChild(crearTarjeta(auto));
    });
}

// Aplicar búsqueda

function filtrarAutos() {

    const texto = buscador.value.toLowerCase().trim();

    const resultado = autos.filter(auto => {
        return auto.marca.toLowerCase().includes(texto) ||
               auto.modelo.toLowerCase().includes(texto);
    });

    mostrarAutos(resultado);
}

// Cargar automóviles de las 10 marcas

async function cargarAutos() {

    const anio = filtroAnio.value;

    autosContainer.innerHTML = "";
    estadoCarga.textContent = "Cargando automóviles...";

    const resultados = await Promise.all(
        marcas.map(marca => obtenerModelos(marca, anio))
    );

    const listaAutos = resultados.flat();

    if (listaAutos.length === 0) {
        autos = [];
        mostrarAutos([]);
        return;
    }

    estadoCarga.textContent = "Buscando imágenes de los automóviles...";

    autos = await Promise.all(
        listaAutos.map(async auto => {

            const imagen = await obtenerImagen(auto.marca, auto.modelo);

            return {
                ...auto,
                imagen: imagen
            };
        })
    );

    filtrarAutos();
}

// Eventos

buscador.addEventListener("input", filtrarAutos);

filtroAnio.addEventListener("change", cargarAutos);

// Iniciar catálogo

cargarAutos();
