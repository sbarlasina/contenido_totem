# Tótem Interactivo - Sidesys IT Solutions & e-Flow Suite

Aplicación web interactiva autónoma para tótems digitales y quioscos táctiles de atención al público. Diseñada para funcionar 100% de manera local, sin requerir instalación de servidores, entornos de ejecución pesados ni dependencias de software complejas.

---

## 🚀 Características Principales

1. **Totalmente Responsive y Adaptable a Orientación**:
   - Compatible nativamente con pantallas horizontales (**16:9**, ej: `1920x1080px`) y verticales (**9:16**, ej: `1080x1920px`).
   - Detecta automáticamente la resolución y orientación de la pantalla al iniciarse y durante la ejecución.

2. **Pantalla de Inicio / Espera con Reproductor Secuencial**:
   - Reproduce videos e imágenes en bucle secuencial continuo.
   - Selecciona automáticamente el contenido desde:
     - `videos/Horizontal/` para pantallas apaisadas.
     - `videos/Vertical/` para pantallas verticales.
   - Incluye animación de respaldo tecnológico para garantizar que la pantalla nunca quede en negro en caso de ausencia de archivos.
   - Banner interactivo *"Toca la pantalla para comenzar"* con efecto de onda pulsante.

3. **Cabecera Institucional Permanente**:
   - Mantiene en todo momento los 2 logotipos oficiales:
     - **Sidesys IT Solutions** (Izquierda)
     - **e-Flow Suite** (Derecha)
   - Indicador de estado del tótem y resolución activa.

4. **Pantalla de Tipos de Productos y Catálogo de Hardware**:
   - Acceso táctil directo e intuitivo a las 2 áreas principales:
     - **Hardware**: Catálogo interactivo de equipos físicos Sidesys.
       - Presentación de productos insignia:
         - **Modelo SHP**: Tótem de autoservicio y emisión ágil de turnos (15.6" / 21").
         - **Modelo SHF**: Kiosco de autoservicio de gran formato (27" / 32") con ranura para lector de tarjetas / POS, impresora térmica 80 mm, escáner 1D/2D y altavoces.
       - Fichas técnicas interactivas 100% responsivas (16:9 y 9:16) con escenario iluminado, anillos holográficos HUD, puntos de inspección táctiles (hotspots sincronizados con cada componente), argumentos comerciales de venta y modal de asesoramiento comercial.
     - **Software**: Ecosistema e-Flow (Gestión de turnos e-Flow Q, Cartelería digital e-Flow Signage, Analítica e-Flow Analytics).

5. **Temporizador de Inactividad Configurable**:
   - Cuenta regresiva visual que devuelve al usuario a la pantalla de espera tras un lapso de inactividad (por defecto 45 segundos).
   - Cualquier interacción táctil o clic reinicia el temporizador automáticamente.

---

## 📁 Estructura del Proyecto

```text
d:/PROYECTOS/sidesys/contenido_totems/
│
├── index.html                   # Archivo principal de la aplicación (catálogo y fichas SHP / SHF)
├── README.md                    # Manual de uso y configuración
│
├── hardware/                    # Recursos de equipamiento físico
│   ├── SHP.png                  # Fotografía transparente del Tótem SHP
│   ├── SHP.txt                  # Especificaciones del modelo SHP
│   ├── SHF 1.png                # Fotografía transparente del Kiosco SHF
│   └── shf_especificaciones.jpg # Infografía oficial de componentes y estética SHF
│
├── assets/
│   ├── css/
│   │   └── style.css            # Estilos completos responsive (Horizontal y Vertical)
│   ├── js/
│   │   ├── config.js            # Parámetros editables (timeout, lista de videos, textos)
│   │   └── app.js               # Lógica del reproductor, navegación, hotspots y orientación
│   └── img/
│       ├── logo-sidesys.png     # Logotipo oficial Sidesys IT Solutions
│       └── logo-eflow.png       # Logotipo oficial e-Flow Suite
│
└── videos/
    ├── Horizontal/              # Videos e imágenes para pantallas 16:9 (horizontales)
    │   ├── demo-banner-1.jpg
    │   ├── video1.mp4           # (Colocar aquí sus videos horizontales)
    │   └── video2.mp4
    └── Vertical/                # Videos e imágenes para pantallas 9:16 (verticales)
        ├── demo-banner-1.jpg
        ├── video1.mp4           # (Colocar aquí sus videos verticales)
        └── video2.mp4
```

---

## 🎬 Cómo Agregar Videos o Imágenes a la Pantalla de Espera

1. Copie sus archivos de video (`.mp4`, `.webm`) o imágenes (`.jpg`, `.png`, `.webp`) dentro de:
   - `videos/Horizontal/` si el tótem es horizontal (16:9).
   - `videos/Vertical/` si el tótem es vertical (9:16).

2. Abra el archivo `assets/js/config.js` con cualquier editor de texto (Bloc de Notas, VS Code, etc.) y liste los archivos en el orden que desee que se reproduzcan:

```javascript
playlist: {
  horizontal: [
    { type: 'video', src: 'videos/Horizontal/mi-video-1.mp4', title: 'Video Institucional' },
    { type: 'video', src: 'videos/Horizontal/mi-video-2.mp4', title: 'Productos Sidesys' },
    { type: 'image', src: 'videos/Horizontal/mi-promocion.jpg', duration: 10, title: 'Banner Promo' }
  ],
  vertical: [
    { type: 'video', src: 'videos/Vertical/mi-video-vertical-1.mp4', title: 'Video Vertical 1' },
    { type: 'image', src: 'videos/Vertical/demo-banner-1.jpg', duration: 8, title: 'Bienvenida' }
  ]
}
```

- Para **videos**, el sistema avanzará automáticamente al siguiente elemento cuando el video termine.
- Para **imágenes**, defina `duration` con los segundos de visualización deseados.

---

## ⚙️ Cómo Modificar el Tiempo de Inactividad (Timeout)

Puede modificar el tiempo de espera de 2 formas:

1. **Desde `assets/js/config.js`**:
   Cambie el valor de `inactivityTimeoutSeconds`:
   ```javascript
   inactivityTimeoutSeconds: 60, // 60 segundos
   ```

2. **Directamente en pantalla (Menú Técnico Oculto)**:
   - Mantenga presionado el logotipo de **Sidesys** durante 2 segundos (o pulse en el indicador central *"TÓTEM ACTIVO"*).
   - Se abrirá la ventana de ajustes técnicos donde podrá modificar el tiempo de inactividad y forzar la orientación para pruebas.

---

## 🖥️ Cómo Ejecutar en el Tótem / Quiosco

Al ser una aplicación web pura y autónoma:

### Opción 1: Apertura Directa
Haga doble clic sobre `index.html` para abrirlo en Microsoft Edge, Google Chrome o cualquier navegador moderno.

### Opción 2: Modo Quiosco Fullscreen (Recomendado para producción)
Para ejecutar la aplicación en pantalla completa sin barras de navegador ni bordes en Windows:

**En Microsoft Edge:**
```cmd
msedge.exe --kiosk "file:///d:/PROYECTOS/sidesys/contenido_totems/index.html" --edge-kiosk-type=fullscreen --no-first-run
```

**En Google Chrome:**
```cmd
chrome.exe --kiosk "file:///d:/PROYECTOS/sidesys/contenido_totems/index.html" --incognito --disable-pinch
```
