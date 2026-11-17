//Configuracion rounds
// ---------- DATOS PREDETERMINADOS ----------
const config = {
    rounds: 3,
    duracion: 120,     // en segundos
    descanso: 30,
    preparacion: 10
};

// [mínimo, máximo] de cada campo
const limites = {
    rounds: [1, 12],
    duracion: [15, 600],
    descanso: [0, 300],
    preparacion: [0, 60]
};

// ---------- AYUDAS ----------
// Convierte 125 en "02:05"
function formatearTiempo(segundos) {
    const min = String(Math.floor(segundos / 60)).padStart(2, '0');
    const seg = String(segundos % 60).padStart(2, '0');
    return `${min}:${seg}`;
}

// ---------- PINTAR EN PANTALLA ----------
function pintarConfig() {
    document.getElementById('numeroRounds').textContent = config.rounds;
    document.getElementById('duracionRounds').textContent = formatearTiempo(config.duracion);
    document.getElementById('descanso').textContent = formatearTiempo(config.descanso);
    document.getElementById('preparacion').textContent = formatearTiempo(config.preparacion);
}

// ---------- EVENTOS ----------
const botones = document.querySelectorAll('.mas, .menos');

botones.forEach(boton => {
    boton.addEventListener('click', () => {
        const campo = boton.dataset.campo;        // "rounds", "duracion"...
        const paso = Number(boton.dataset.paso);  // 1, -15, 5...
        const [min, max] = limites[campo];

        // Suma el paso, pero sin salirse de los límites
        config[campo] = Math.min(max, Math.max(min, config[campo] + paso));

        pintarConfig();
    });
});

// ---------- INICIO ----------
pintarConfig();