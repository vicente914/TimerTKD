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
        guardarConfig();
    });
});

function guardarConfig() {
    try {
        localStorage.setItem('timertkd', JSON.stringify(config));
    } catch (error) {
        // Si no se puede guardar, la app sigue funcionando
    }
}

// =====================================================
//                    CRONÓMETRO
// =====================================================

// ---------- ESTADO ----------
let fases = [];          // lista con todas las fases del entrenamiento
let faseActual = 0;      // posición en esa lista
let finFase = 0;         // hora (en milisegundos) a la que acaba la fase
let tiempoRestante = 0;  // se usa para pausar
let pausado = false;
let terminado = false;
let intervalo = null;
let ultimoSegundo = null;


// ---------- ELEMENTOS ----------
const pantallaAjustes = document.getElementById('pantallaAjustes');
const pantallaTimer = document.getElementById('pantallaTimer');
const textoFase = document.getElementById('fase');
const textoRound = document.getElementById('roundActual');
const textoTiempo = document.getElementById('tiempo');
const botonPausar = document.getElementById('pausar');


// ---------- SONIDO ----------
let audio = null;

// El móvil solo permite sonido después de que el usuario toque algo
function activarSonido() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audio) audio = new Audio();
    audio.resume();
}

// Genera pitidos: frecuencia (tono), duración en segundos y cuántos
function pitido(frecuencia, duracion, veces = 1) {
    if (!audio) return;

    for (let i = 0; i < veces; i++) {
        const oscilador = audio.createOscillator();
        const volumen = audio.createGain();
        const inicio = audio.currentTime + i * (duracion + 0.1);

        oscilador.type = 'square';
        oscilador.frequency.value = frecuencia;
        volumen.gain.setValueAtTime(0.3, inicio);
        volumen.gain.exponentialRampToValueAtTime(0.001, inicio + duracion);

        oscilador.connect(volumen);
        volumen.connect(audio.destination);
        oscilador.start(inicio);
        oscilador.stop(inicio + duracion);
    }
}

// ---------- PANTALLA SIEMPRE ENCENDIDA ----------
let bloqueo = null;

async function mantenerPantalla() {
    try {
        bloqueo = await navigator.wakeLock.request('screen');
    } catch (error) {
        // El navegador no lo permite: la app funciona igual
    }
}

function liberarPantalla() {
    if (bloqueo) bloqueo.release();
    bloqueo = null;
}


// Si se sale de la app y se vuelve, hay que pedirlo otra vez
document.addEventListener('visibilitychange', () => {
    const enCombate = !pantallaTimer.classList.contains('oculta') && !terminado;
    if (document.visibilityState === 'visible' && enCombate) mantenerPantalla();
});


// ---------- FASES ----------
// Crea la lista: preparación, round 1, descanso, round 2...
function crearFases() {
    const lista = [];

    if (config.preparacion > 0) {
        lista.push({ tipo: 'preparacion', nombre: 'Preparación', segundos: config.preparacion, round: 1 });
    }

    for (let round = 1; round <= config.rounds; round++) {
        lista.push({ tipo: 'combate', nombre: 'Combate', segundos: config.duracion, round: round });

        // Después del último round no hay descanso
        if (round < config.rounds && config.descanso > 0) {
            lista.push({ tipo: 'descanso', nombre: 'Descanso', segundos: config.descanso, round: round });
        }
    }

    return lista;
}


function iniciarFase(posicion) {
    faseActual = posicion;
    const fase = fases[faseActual];

    finFase = Date.now() + fase.segundos * 1000;
    ultimoSegundo = null;

    pantallaTimer.className = fase.tipo;   // cambia el color de fondo
    textoFase.textContent = fase.nombre;
    textoRound.textContent = `Round ${fase.round} de ${config.rounds}`;

    if (fase.tipo === 'combate') pitido(1000, 0.8);
    if (fase.tipo === 'descanso') pitido(600, 0.4, 2);

    actualizar();
}



// Se ejecuta varias veces por segundo
function actualizar() {
    const segundos = Math.max(0, Math.ceil((finFase - Date.now()) / 1000));

    if (segundos !== ultimoSegundo) {
        ultimoSegundo = segundos;
        textoTiempo.textContent = formatearTiempo(segundos);

        // Aviso en los últimos 3 segundos
        if (segundos > 0 && segundos <= 3) pitido(750, 0.15);
    }

    if (segundos === 0) {
        if (faseActual + 1 < fases.length) {
            iniciarFase(faseActual + 1);
        } else {
            terminar();
        }
    }
}



// ---------- CONTROLES ----------
function empezar() {
    activarSonido();
    mantenerPantalla();

    fases = crearFases();
    pausado = false;
    terminado = false;
    botonPausar.textContent = 'Pausar';

    pantallaAjustes.classList.add('oculta');

    clearInterval(intervalo);
    iniciarFase(0);
    intervalo = setInterval(actualizar, 200);
}

function pausarOSeguir() {
    if (terminado) {
        empezar();   // el botón pone "Repetir"
        return;
    }

    pausado = !pausado;

    if (pausado) {
        tiempoRestante = finFase - Date.now();
        clearInterval(intervalo);
        botonPausar.textContent = 'Seguir';
    } else {
        activarSonido();
        finFase = Date.now() + tiempoRestante;
        intervalo = setInterval(actualizar, 200);
        botonPausar.textContent = 'Pausar';
    }
}

function terminar() {
    clearInterval(intervalo);
    terminado = true;

    pantallaTimer.className = 'terminado';
    textoFase.textContent = 'Fin del combate';
    textoRound.textContent = '';
    botonPausar.textContent = 'Repetir';

    pitido(500, 0.7, 3);
    if (navigator.vibrate) navigator.vibrate([400, 150, 400]);
    liberarPantalla();
}

function salir() {
    clearInterval(intervalo);
    liberarPantalla();

    pantallaTimer.className = 'oculta';
    pantallaAjustes.classList.remove('oculta');
}


document.getElementById('empezar').addEventListener('click', empezar);
botonPausar.addEventListener('click', pausarOSeguir);
document.getElementById('salir').addEventListener('click', salir);


// ---------- INICIO ----------
pintarConfig();

// Permite instalar la app y usarla sin internet
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
}