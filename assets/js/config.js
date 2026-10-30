/**
 * CONFIGURACIÓN DEL TÓTEM INTERACTIVO SIDESYS
 * 
 * Este archivo permite personalizar fácilmente los parámetros del tótem
 * sin necesidad de modificar el código principal.
 */

window.TOTEM_CONFIG = {
  // Tiempo de inactividad en segundos antes de volver a la pantalla de espera/inicio
  inactivityTimeoutSeconds: 45,

  // Configuración de la lista de reproducción para la Pantalla de Inicio / Espera.
  // El sistema detecta automáticamente la orientación de la pantalla (Horizontal o Vertical)
  // y reproduce secuencialmente los elementos de la carpeta correspondiente.
  //
  // Formatos soportados:
  // - video: mp4, webm, ogg, etc. (se reproduce completo y luego pasa al siguiente)
  // - image: jpg, png, webp, svg (se muestra durante los segundos indicados en 'duration')
  //
  // DETECCIÓN AUTOMÁTICA: todo archivo en videos/Horizontal con nombre ###vh.ext
  // y en videos/Vertical con nombre ###vv.ext (### = 001..999; ext = mp4, webm, ogg, mov, jpg, jpeg, png, webp, gif, svg)
  // se reproduce automáticamente en orden numérico. No requiere editar esta lista.
  // La lista de abajo solo se usa como respaldo si no se detecta ningún archivo.
  playlist: {
    horizontal: [
      { type: 'video', src: 'videos/Horizontal/001vh.mp4', title: '001vh.mp4' },
      { type: 'video', src: 'videos/Horizontal/002vh.mp4', title: '002vh.mp4' },
      { type: 'video', src: 'videos/Horizontal/003vh.mp4', title: '003vh.mp4' },
      { type: 'video', src: 'videos/Horizontal/004vh.mp4', title: '004vh.mp4' },
      { type: 'video', src: 'videos/Horizontal/005vh.mp4', title: '005vh.mp4' },
      { type: 'video', src: 'videos/Horizontal/006vh.mp4', title: '006vh.mp4' },
      { type: 'image', src: 'videos/Horizontal/007vh.jpg', title: '007vh.jpg', duration: 8 },
      { type: 'video', src: 'videos/Horizontal/008vh.mp4', title: '008vh.mp4' }
    ],
    vertical: [
      { type: 'video', src: 'videos/Vertical/001vv.mp4', title: '001vv.mp4' },
      { type: 'video', src: 'videos/Vertical/002vv.mp4', title: '002vv.mp4' },
      { type: 'video', src: 'videos/Vertical/003vv.mp4', title: '003vv.mp4' },
      { type: 'video', src: 'videos/Vertical/004vv.mp4', title: '004vv.mp4' },
      { type: 'video', src: 'videos/Vertical/005vv.mp4', title: '005vv.mp4' },
      { type: 'image', src: 'videos/Vertical/006vv.jpg', title: '006vv.jpg', duration: 8 }
    ]
  },

  // Textos y etiquetas principales
  labels: {
    companyName: 'Sidesys IT Solutions',
    suiteName: 'e-Flow® Suite',
    attractTouchPrompt: 'Pulse en la pantalla para comenzar',
    attractTouchSub: 'Descubra nuestras soluciones en gestión de atención y experiencia del cliente',
    categoriesTitle: 'Nuestros Productos',
    categoriesSubtitle: '',
    hardware: {
      tag: 'Equipamiento Interactivo',
      title: 'Hardware',
      description: 'Tótems digitales, quioscos táctiles de autoservicio y terminales de atención diseñados para alto tránsito.',
      cta: 'Ver Equipos Hardware'
    },
    software: {
      tag: 'Suite Integral',
      title: 'Software',
      description: 'Plataforma e-Flow®: turneros inteligentes, cartelería digital, analítica en tiempo real y omnicanalidad.',
      cta: 'Ver Soluciones Software'
    }
  }
};
