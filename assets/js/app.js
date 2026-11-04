/**
 * SIDESYS IT SOLUTIONS & e-FLOW SUITE
 * Sistema de Control de Tótem Interactivo / Quiosco Digital
 * 
 * Características:
 * - Detección automática de orientación (Horizontal 16:9 / Vertical 9:16)
 * - Reproducción secuencial de videos e imágenes de las carpetas correspondientes
 * - Temporizador de inactividad configurable con regreso a pantalla de espera
 * - Cabecera permanente con logotipos institucionales
 * - Navegación táctil fluida entre Pantalla de Espera, Tipos de Productos y detalles
 * - 100% autónomo (corre en local sin instalación de dependencias)
 */

class TotemKioskApp {
  constructor() {
    // Cargar configuración base y sobreescribir con localStorage si existe
    this.config = this.loadConfig();

    // Estado del sistema
    this.currentScreen = 'screen-attract';
    this.currentOrientation = this.detectOrientation();
    this.currentPlayIndex = 0;
    this.imageTimer = null;
    this.inactivitySecondsRemaining = this.config.inactivityTimeoutSeconds;
    this.inactivityInterval = null;
    this.canvasAnimationId = null;

    // Referencias a elementos del DOM
    this.dom = {
      app: document.getElementById('totem-app'),
      video: document.getElementById('attract-video'),
      image: document.getElementById('attract-image'),
      canvas: document.getElementById('attract-canvas'),
      mediaContainer: document.getElementById('attract-media-container'),
      orientationBadge: document.getElementById('header-orientation-text'),
      kioskBadge: document.getElementById('kiosk-status-badge'),
      mediaStatusText: document.getElementById('attract-media-status-text'),
      inactivityCountdown: document.getElementById('inactivity-countdown'),
      inactivityCircle: document.getElementById('inactivity-circle-progress'),
      btnHardware: document.getElementById('btn-cat-hardware'),
      btnSoftware: document.getElementById('btn-cat-software'),
      adminModal: document.getElementById('admin-modal'),
      inputTimeout: document.getElementById('input-timeout'),
      selectOrientationForce: document.getElementById('select-orientation-force'),
      logoSidesys: document.getElementById('logo-sidesys-btn')
    };

    this.init();
  }

  /**
   * Carga la configuración inicial
   */
  loadConfig() {
    const savedTimeout = localStorage.getItem('totem_inactivity_timeout');
    const sourceConfig = (typeof window !== 'undefined' && window.TOTEM_CONFIG)
      || (typeof TOTEM_CONFIG !== 'undefined' ? TOTEM_CONFIG : {});

    let config = {};
    try {
      config = JSON.parse(JSON.stringify(sourceConfig));
    } catch (e) {
      config = Object.assign({}, sourceConfig);
    }

    if (savedTimeout) {
      config.inactivityTimeoutSeconds = parseInt(savedTimeout, 10) || 45;
    }
    return config;
  }

  /**
   * Inicialización del sistema
   */
  init() {
    console.log('[Totem] Inicializando Tótem Sidesys...');
    if (this.currentScreen === 'screen-attract' && this.dom.app) {
      this.dom.app.classList.add('mode-attract');
    }
    this.setupEventListeners();
    this.setupDraggableFloatingLogos();
    this.updateOrientationBadge();
    this.initFallbackCanvas();
    this.startInactivityMonitoring();
    this.discoveredPlaylists = { horizontal: [], vertical: [] };
    this.scanAllVideos().finally(() => this.startAttractPlayback());
  }

  /**
   * Detecta los videos de las carpetas videos/Horizontal (###vh) y videos/Vertical (###vv).
   * Solo lee los archivos que realmente existen (nunca prueba 001..999):
   * 1) Servidor web con listado de directorio: se lee el listado.
   * 2) Abierto como file://: se lee videos/manifest.js, generado por generar-lista.ps1
   *    (el script revisa la carpeta y valida los nombres).
   */
  async scanAllVideos() {
    if (this.scanning) return;
    this.scanning = true;
    try {
      let lists = await this.scanByDirectoryListing();
      if (!lists) lists = await this.scanByManifest();
      if (lists) {
        this.discoveredPlaylists = lists;
        console.log(`[Totem] Videos detectados: ${lists.horizontal.length} horizontales, ${lists.vertical.length} verticales`);
      }
    } catch (e) {
      console.warn('[Totem] Error escaneando videos:', e);
    } finally {
      this.scanning = false;
    }
  }

  /** Valida el nombre ###vh.ext / ###vv.ext (videos e imágenes) y arma el item de playlist */
  buildItems(folder, suffix, names) {
    const re = new RegExp(`^\\d{3}${suffix}\\.(mp4|webm|ogg|mov|jpg|jpeg|png|webp|gif|svg)$`, 'i');
    const videoRe = /\.(mp4|webm|ogg|mov)$/i;
    return Array.from(new Set(names))
      .filter(n => re.test(n))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map(n => {
        const isVideo = videoRe.test(n);
        return {
          type: isVideo ? 'video' : 'image',
          src: `${folder}/${n}`,
          title: n,
          duration: isVideo ? undefined : 8
        };
      });
  }

  async scanByDirectoryListing() {
    if (location.protocol === 'file:') return null;
    const read = async (folder) => {
      const res = await fetch(`${folder}/`, { cache: 'no-store' });
      if (!res.ok) throw new Error('sin listado');
      const html = await res.text();
      const names = [];
      const hrefRe = /href="([^"]+)"/gi;
      let m;
      while ((m = hrefRe.exec(html)) !== null) {
        names.push(decodeURIComponent(m[1].split('/').pop().split('?')[0]));
      }
      return names;
    };
    try {
      const [h, v] = await Promise.all([read('videos/Horizontal'), read('videos/Vertical')]);
      return {
        horizontal: this.buildItems('videos/Horizontal', 'vh', h),
        vertical: this.buildItems('videos/Vertical', 'vv', v)
      };
    } catch (e) {
      return null;
    }
  }

  scanByManifest() {
    return new Promise(resolve => {
      const fallbackData = window.TOTEM_VIDEOS ? { ...window.TOTEM_VIDEOS } : null;
      const s = document.createElement('script');
      s.src = `videos/manifest.js?t=${Date.now()}`;
      s.onload = () => {
        const d = window.TOTEM_VIDEOS || fallbackData || {};
        s.remove();
        resolve({
          horizontal: this.buildItems('videos/Horizontal', 'vh', d.horizontal || []),
          vertical: this.buildItems('videos/Vertical', 'vv', d.vertical || [])
        });
      };
      s.onerror = () => {
        s.remove();
        if (fallbackData) {
          resolve({
            horizontal: this.buildItems('videos/Horizontal', 'vh', fallbackData.horizontal || []),
            vertical: this.buildItems('videos/Vertical', 'vv', fallbackData.vertical || [])
          });
        } else {
          console.warn('[Totem] No existe videos/manifest.js. Ejecute generar-lista.bat');
          resolve(null);
        }
      };
      document.head.appendChild(s);
    });
  }


  /**
   * Detección de la orientación de pantalla
   * Retorna 'horizontal' o 'vertical'
   */
  detectOrientation() {
    const forced = localStorage.getItem('totem_force_orientation');
    if (forced && forced !== 'auto') {
      return forced;
    }
    const isPortrait = window.matchMedia('(orientation: portrait)').matches;
    return isPortrait ? 'vertical' : 'horizontal';
  }

  /**
   * Actualiza el badge visual de la orientación y resolución
   */
  updateOrientationBadge() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const orientation = this.currentOrientation.toUpperCase();
    if (this.dom.orientationBadge) {
      this.dom.orientationBadge.textContent = `${orientation} (${w}x${h}px)`;
    }
  }

  /**
   * Configura listeners de eventos para interacción táctil y redimensionamiento
   */
  setupEventListeners() {
    // Cambio dinámico de orientación o redimensionamiento de ventana
    const mediaQuery = window.matchMedia('(orientation: portrait)');
    const handleResize = () => {
      const newOrientation = this.detectOrientation();
      if (newOrientation !== this.currentOrientation) {
        console.log(`[Totem] Orientación cambiada a: ${newOrientation}`);
        this.currentOrientation = newOrientation;
        this.currentPlayIndex = 0;
        this.updateOrientationBadge();
        if (this.currentScreen === 'screen-attract') {
          this.startAttractPlayback();
        }
      } else {
        this.updateOrientationBadge();
      }
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleResize);
    } else {
      window.addEventListener('resize', handleResize);
    }
    window.addEventListener('resize', handleResize);

    // Detección global de actividad para el temporizador de inactividad
    const activityEvents = ['pointerdown', 'touchstart', 'click', 'keydown'];
    activityEvents.forEach(evt => {
      window.addEventListener(evt, () => this.handleUserActivity(), { passive: true });
    });

    // Clic / toque en pantalla de inicio para entrar a categorías
    const screenAttract = document.getElementById('screen-attract');
    if (screenAttract) {
      screenAttract.addEventListener('click', (e) => {
        // No navegar si la interacción fue con los logos flotantes o el banner arrastrable (ellos gestionan su propio evento)
        if (e.target.closest('.floating-logo-card') || e.target.closest('.attract-touch-banner')) {
          return;
        }
        this.navigateTo('screen-categories');
      });
    }

    // Botones de categorías
    if (this.dom.btnHardware) {
      this.dom.btnHardware.addEventListener('click', (e) => {
        e.stopPropagation();
        this.navigateTo('screen-hardware');
      });
    }

    if (this.dom.btnSoftware) {
      this.dom.btnSoftware.addEventListener('click', (e) => {
        e.stopPropagation();
        this.navigateTo('screen-software');
      });
    }

    // Delegación global de eventos para navegación [data-nav-target] y [data-product-target]
    // (soporta elementos estáticos y tarjetas/pantallas generadas dinámicamente)
    document.addEventListener('click', (e) => {
      const navEl = e.target.closest('[data-nav-target], [data-product-target]');
      if (!navEl) return;
      e.stopPropagation();
      const target = navEl.getAttribute('data-nav-target') || navEl.getAttribute('data-product-target');
      if (target) this.navigateTo(target);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const navEl = e.target.closest('[data-nav-target], [data-product-target]');
        if (!navEl) return;
        e.preventDefault();
        e.stopPropagation();
        const target = navEl.getAttribute('data-nav-target') || navEl.getAttribute('data-product-target');
        if (target) this.navigateTo(target);
        return;
      }

      // Navegación con flechas para pantallas showcase de software
      const activeShowcase = document.querySelector('.screen-software-showcase.active');
      if (activeShowcase) {
        if (e.key === 'ArrowRight') {
          const nextBtn = activeShowcase.querySelector('.showcase-arrow-next:not(.disabled)');
          if (nextBtn) {
            const target = nextBtn.getAttribute('data-nav-target');
            if (target) this.navigateTo(target);
          }
        } else if (e.key === 'ArrowLeft') {
          const prevBtn = activeShowcase.querySelector('.showcase-arrow-prev:not(.disabled)');
          if (prevBtn) {
            const target = prevBtn.getAttribute('data-nav-target');
            if (target) this.navigateTo(target);
          }
        }
      }
    });

    // Gestos táctiles de deslizamiento (Swipe) para pantallas de software
    this.setupShowcaseSwipeGestures();

    // Fin de video en el reproductor secuencial
    if (this.dom.video) {
      this.dom.video.addEventListener('ended', () => {
        console.log('[Totem] Video finalizado. Pasando al siguiente elemento.');
        this.nextPlaylistItem();
      });

      this.dom.video.addEventListener('error', (err) => {
        console.warn('[Totem] No se pudo cargar el video especificado en la lista. Pasando al siguiente.', err);
        this.showMediaErrorFeedback();
        setTimeout(() => this.nextPlaylistItem(), 3000);
      });
    }

    // Configuración y detección automática de equipos de hardware
    this.setupHardwareInteractions();

    // Gestor de Administración Oculto (Long press de 2 segundos en el logo o clic en badge)
    this.setupAdminTrigger();

    // Módulo de Impresión Directa de Tickets (pulsar cualquiera de las 2 burbujas de logos)
    this.setupPrintModule();
  }

  /**
   * Configura soporte para gestos táctiles de deslizamiento (Swipe) en las pantallas showcase de productos
   */
  setupShowcaseSwipeGestures() {
    let startX = 0;
    let startY = 0;
    let startTime = 0;

    document.addEventListener('pointerdown', (e) => {
      const showcase = e.target.closest('.screen-software-showcase');
      if (!showcase) return;
      startX = e.clientX;
      startY = e.clientY;
      startTime = Date.now();
    }, { passive: true });

    document.addEventListener('pointerup', (e) => {
      const showcase = e.target.closest('.screen-software-showcase');
      if (!showcase) return;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      const deltaTime = Date.now() - startTime;

      // Umbral de swipe: al menos 45px en el eje horizontal, menos de 550ms y predominantemente horizontal
      if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3 && deltaTime < 550) {
        if (deltaX < 0) {
          // Deslizar izquierda -> Avanzar a la siguiente pantalla
          const nextBtn = showcase.querySelector('.showcase-arrow-next:not(.disabled)');
          if (nextBtn) {
            const target = nextBtn.getAttribute('data-nav-target');
            if (target) this.navigateTo(target);
          }
        } else {
          // Deslizar derecha -> Retroceder a la pantalla anterior
          const prevBtn = showcase.querySelector('.showcase-arrow-prev:not(.disabled)');
          if (prevBtn) {
            const target = prevBtn.getAttribute('data-nav-target');
            if (target) this.navigateTo(target);
          }
        }
      }
    }, { passive: true });
  }

  /**
   * Detecta automáticamente los equipos en /hardware que tengan los 3 archivos requeridos:
   * 1) <equipo>.txt
   * 2) <equipo>.(png|jpg|jpeg|webp|gif|svg)
   * 3) <equipo>_tarjeta.(jpg|jpeg|png|webp|gif|svg)
   * y genera sus tarjetas en el catálogo y su pantalla de detalle.
   */
  setupHardwareInteractions() {
    this.parseTxtSpecs = (text) => {
      return text
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.startsWith('-'))
        .map(line => line.replace(/^-\s*/, '').replace(/\s*\([^)]*\)\.?\s*$/, '').trim())
        .filter(Boolean);
    };

    // Renderizar inicialmente con los datos de manifest.js si están disponibles
    if (Array.isArray(window.TOTEM_HARDWARE) && window.TOTEM_HARDWARE.length > 0) {
      this.renderHardwareCatalogAndScreens(window.TOTEM_HARDWARE);
    }

    // Escanear dinámicamente (por listado de directorio HTTP o recarga de manifest.js)
    this.scanAllHardware();
  }

  async scanAllHardware() {
    if (this.scanningHardware) return;
    this.scanningHardware = true;
    try {
      let hwList = await this.scanHardwareByDirectoryListing();
      if (!hwList || hwList.length === 0) {
        hwList = await this.scanHardwareByManifest();
      }
      if (hwList && hwList.length > 0) {
        this.renderHardwareCatalogAndScreens(hwList);
      }
    } catch (e) {
      console.warn('[Totem] Error escaneando hardware:', e);
    } finally {
      this.scanningHardware = false;
    }
  }

  async scanHardwareByDirectoryListing() {
    if (location.protocol === 'file:') return null;
    try {
      const res = await fetch('hardware/', { cache: 'no-store' });
      if (!res.ok) return null;
      const html = await res.text();
      const names = [];
      const hrefRe = /href="([^"]+)"/gi;
      let m;
      while ((m = hrefRe.exec(html)) !== null) {
        const clean = decodeURIComponent(m[1].split('/').pop().split('?')[0]);
        if (clean && !clean.startsWith('.')) names.push(clean);
      }

      const uniqueNames = Array.from(new Set(names));
      const imgExtRe = /\.(png|jpg|jpeg|webp|gif|svg)$/i;
      const txtFiles = uniqueNames.filter(n => /\.txt$/i.test(n)).sort((a, b) => a.localeCompare(b));

      const items = [];
      for (const txtName of txtFiles) {
        const base = txtName.replace(/\.txt$/i, '');
        const baseLower = base.toLowerCase();

        // 2) Imagen del equipo: <base>.(png priorizado, o jpg|jpeg|webp|gif|svg)
        const deviceCandidates = uniqueNames.filter(n => {
          if (!imgExtRe.test(n)) return false;
          const nameNoExt = n.replace(imgExtRe, '');
          return nameNoExt.toLowerCase() === baseLower;
        });
        const deviceFile = deviceCandidates.find(n => /\.png$/i.test(n)) || deviceCandidates[0];

        // 3) Tarjeta del equipo: <base>_tarjeta.(jpg|jpeg|png|webp|gif|svg) o segunda imagen <base>.jpg
        let cardFile = uniqueNames.find(n => {
          if (!imgExtRe.test(n)) return false;
          const nameNoExt = n.replace(imgExtRe, '').toLowerCase();
          return nameNoExt === `${baseLower}_tarjeta` || nameNoExt === `${baseLower}_tajeta`;
        });
        if (!cardFile && deviceFile && deviceCandidates.length >= 2) {
          cardFile = deviceCandidates.find(n => n !== deviceFile);
        }

        if (deviceFile && cardFile) {
          let specs = [];
          try {
            const txtRes = await fetch(`hardware/${txtName}?t=${Date.now()}`, { cache: 'no-store' });
            if (txtRes.ok) {
              specs = this.parseTxtSpecs(await txtRes.text());
            }
          } catch (err) {}

          items.push({
            id: base.toUpperCase(),
            name: base,
            txt: `hardware/${txtName}`,
            img: `hardware/${deviceFile}`,
            card: `hardware/${cardFile}`,
            specs
          });
        }
      }
      return items.length > 0 ? items : null;
    } catch (e) {
      return null;
    }
  }

  scanHardwareByManifest() {
    return new Promise(resolve => {
      const fallback = Array.isArray(window.TOTEM_HARDWARE) ? [...window.TOTEM_HARDWARE] : null;
      const s = document.createElement('script');
      s.src = `videos/manifest.js?t=${Date.now()}`;
      s.onload = () => {
        s.remove();
        resolve(Array.isArray(window.TOTEM_HARDWARE) ? window.TOTEM_HARDWARE : fallback);
      };
      s.onerror = () => {
        s.remove();
        resolve(fallback);
      };
      document.head.appendChild(s);
    });
  }

  renderHardwareCatalogAndScreens(hwList) {
    if (!Array.isArray(hwList) || hwList.length === 0) return;

    const grid = document.querySelector('#screen-hardware .hardware-visual-grid');
    const main = document.querySelector('main.totem-main');
    if (!grid || !main) return;

    grid.setAttribute('data-count', String(hwList.length));

    // 1. Generar las tarjetas en el catálogo de hardware
    grid.innerHTML = hwList.map(item => {
      const slug = item.id.toLowerCase();
      const targetScreenId = `screen-hardware-${slug}`;
      return `
        <article class="hardware-visual-card card-${slug}" id="card-product-${slug}" tabindex="0" role="button"
          data-nav-target="${targetScreenId}" data-product-target="${targetScreenId}" aria-label="Equipo Sidesys ${item.name}">
          <div class="card-visual-shine"></div>
          <img src="${item.card}" alt="Tarjeta ${item.name}" class="hardware-card-img" loading="eager">
        </article>
      `;
    }).join('');

    // 2. Generar o actualizar las pantallas de detalle para cada equipo
    const validScreenIds = new Set();
    hwList.forEach(item => {
      const slug = item.id.toLowerCase();
      const screenId = `screen-hardware-${slug}`;
      validScreenIds.add(screenId);

      const specsHtml = (item.specs || [])
        .map(sp => `<li class="hw-detail-spec-item">${sp}</li>`)
        .join('');

      const innerMarkup = `
        <div class="content-wrapper hw-detail-content-wrapper">
          <div class="hw-detail-stage">

            <!-- 1. Tarjeta del Equipo -->
            <div class="hw-detail-card-col">
              <div class="hw-detail-card-frame">
                <div class="card-visual-shine"></div>
                <img src="${item.card}" alt="Tarjeta Modelo ${item.name}" class="hw-detail-card-img" loading="eager">
              </div>
            </div>

            <!-- 2. Imagen del Equipo -->
            <div class="hw-detail-device-col">
              <div class="hw-detail-device-stage">
                <div class="hw-detail-device-glow"></div>
                <img src="${item.img}" alt="Equipo Sidesys ${item.name}" class="hw-detail-device-img" loading="eager">
                <div class="hw-detail-device-pedestal"></div>
              </div>
            </div>

            <!-- 3. Especificaciones del archivo .txt -->
            <div class="hw-detail-specs-col">
              <div class="hw-detail-specs-box">
                <h2 class="hw-detail-specs-title">Especificaciones</h2>
                <ul class="hw-detail-specs-list" id="specs-list-${item.id}" data-specs-src="${item.txt}">
                  ${specsHtml}
                </ul>
              </div>
            </div>

          </div>
        </div>

        <footer class="totem-footer-bar">
          <button type="button" class="btn-totem-back" data-nav-target="screen-hardware">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Volver a Equipos</span>
          </button>

          <div class="inactivity-status-box" title="Tiempo antes de volver a la pantalla de espera por inactividad">
            <div class="inactivity-timer-pie">
              <svg viewBox="0 0 36 36">
                <path class="timer-circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path class="timer-circle-progress" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              </svg>
            </div>
            <div class="inactivity-text">
              Regreso automático en <span class="inactivity-countdown">${this.inactivitySecondsRemaining}s</span>
            </div>
          </div>
        </footer>
      `;

      let section = document.getElementById(screenId);
      if (!section) {
        section = document.createElement('section');
        section.className = 'screen screen-hardware-detail';
        section.id = screenId;
        section.setAttribute('data-hw-model', item.id);
        section.setAttribute('aria-label', `Detalle de Equipo ${item.name}`);
        section.innerHTML = innerMarkup;
        const softwareScreen = document.getElementById('screen-software');
        if (softwareScreen) {
          main.insertBefore(section, softwareScreen);
        } else {
          main.appendChild(section);
        }
      } else {
        const wasActive = section.classList.contains('active');
        section.className = `screen screen-hardware-detail${wasActive ? ' active' : ''}`;
        section.setAttribute('data-hw-model', item.id);
        section.innerHTML = innerMarkup;
      }
    });

    // Eliminar pantallas de equipos que ya no tengan sus 3 archivos en /hardware
    document.querySelectorAll('.screen-hardware-detail').forEach(sec => {
      if (!validScreenIds.has(sec.id)) {
        sec.remove();
      }
    });
  }

  /**
   * Configura los objetos flotantes (logos y banner de pulsar) para que puedan ser arrastrados con el mouse o táctil
   * y responde al toque/pulsación de los logotipos abriendo el módulo de impresión de ticket.
   */
  setupDraggableFloatingLogos() {
    const elements = [
      { el: document.getElementById('floating-logo-sidesys'), canNavigateOnClick: false, openPrintOnClick: true },
      { el: document.getElementById('floating-logo-eflow'), canNavigateOnClick: false, openPrintOnClick: true },
      { el: document.getElementById('attract-touch-banner'), canNavigateOnClick: true, openPrintOnClick: false }
    ];

    elements.forEach(({ el, canNavigateOnClick, openPrintOnClick }) => {
      if (!el) return;

      let isDragging = false;
      let startX, startY;
      let initialLeft, initialTop;
      let movedDistance = 0;

      const onPointerDown = (e) => {
        e.stopPropagation();

        isDragging = true;
        movedDistance = 0;
        startX = e.clientX;
        startY = e.clientY;

        const rect = el.getBoundingClientRect();
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        el.style.transform = 'none'; // Quitar transform para control absoluto en píxeles
        el.style.left = `${rect.left}px`;
        el.style.top = `${rect.top}px`;

        initialLeft = rect.left;
        initialTop = rect.top;

        el.classList.add('is-dragging');
        try {
          el.setPointerCapture(e.pointerId);
        } catch (err) { }
      };

      const onPointerMove = (e) => {
        if (!isDragging) return;
        e.stopPropagation();

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        movedDistance = Math.hypot(dx, dy);

        let newLeft = initialLeft + dx;
        let newTop = initialTop + dy;

        const elWidth = el.offsetWidth;
        const elHeight = el.offsetHeight;
        const maxLeft = window.innerWidth - elWidth - 10;
        const maxTop = window.innerHeight - elHeight - 10;

        newLeft = Math.max(10, Math.min(newLeft, maxLeft));
        newTop = Math.max(10, Math.min(newTop, maxTop));

        el.style.left = `${newLeft}px`;
        el.style.top = `${newTop}px`;
      };

      const onPointerUp = (e) => {
        if (!isDragging) return;
        e.stopPropagation();

        isDragging = false;
        el.classList.remove('is-dragging');

        try {
          el.releasePointerCapture(e.pointerId);
        } catch (err) { }

        // Si fue una pulsación/clic breve (sin arrastre):
        if (movedDistance <= 8) {
          if (canNavigateOnClick) {
            this.navigateTo('screen-categories');
          } else if (openPrintOnClick) {
            this.openPrintModal();
          }
        }
      };

      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointermove', onPointerMove);
      el.addEventListener('pointerup', onPointerUp);
      el.addEventListener('pointercancel', onPointerUp);
      el.addEventListener('dragstart', (e) => e.preventDefault());

      // Soporte para teclado / accesibilidad
      if (openPrintOnClick) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            this.openPrintModal();
          }
        });
      }
    });
  }

  /**
   * Configura el módulo de registro e impresión directa de tickets
   */
  setupPrintModule() {
    const closeBtn = document.getElementById('modal-imprimir-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closePrintModal();
      });
    }

    // Escuchar mensajes provenientes del iframe de impresión
    window.addEventListener('message', (e) => {
      if (!e.data) return;
      if (e.data.type === 'close-imprimir') {
        this.closePrintModal();
      } else if (e.data.type === 'totem-user-activity') {
        this.handleUserActivity();
      }
    });

    // Permitir cerrar con Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('modal-imprimir');
        if (modal && modal.classList.contains('active')) {
          this.closePrintModal();
        }
      }
    });
  }

  /**
   * Abre la interfaz de impresión dentro del modal overlay del tótem
   */
  openPrintModal() {
    const modal = document.getElementById('modal-imprimir');
    const iframe = document.getElementById('iframe-imprimir');
    if (!modal || !iframe) return;

    console.log('[Totem] Abriendo módulo de impresión');
    if (modal.classList.contains('active')) return;

    // Pausar video attract si se estuviera reproduciendo
    if (this.dom.video && !this.dom.video.paused) {
      try { this.dom.video.pause(); } catch (e) { }
    }

    // Recargar iframe para garantizar campos limpios en cada ingreso
    iframe.src = 'imprimir/index.html';
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-imprimir-open');

    this.resetInactivityTimer();
  }

  /**
   * Cierra el modal de impresión y retorna al sistema
   */
  closePrintModal() {
    const modal = document.getElementById('modal-imprimir');
    const iframe = document.getElementById('iframe-imprimir');
    if (!modal) return;

    console.log('[Totem] Cerrando módulo de impresión y retornando al sistema');
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-imprimir-open');

    if (iframe) {
      setTimeout(() => {
        if (!modal.classList.contains('active')) {
          iframe.src = 'about:blank';
        }
      }, 350);
    }

    // Reanudar video si estamos en pantalla attract
    if (this.currentScreen === 'screen-attract') {
      this.startAttractPlayback();
    }

    this.resetInactivityTimer();
  }

  /**
   * Configura acceso al panel de administración para calibración del tótem
   */
  setupAdminTrigger() {
    let pressTimer;
    const startPress = () => {
      pressTimer = setTimeout(() => {
        this.openAdminModal();
      }, 2000);
    };

    const cancelPress = () => {
      clearTimeout(pressTimer);
    };

    if (this.dom.logoSidesys) {
      this.dom.logoSidesys.addEventListener('mousedown', startPress);
      this.dom.logoSidesys.addEventListener('touchstart', startPress);
      this.dom.logoSidesys.addEventListener('mouseup', cancelPress);
      this.dom.logoSidesys.addEventListener('mouseleave', cancelPress);
      this.dom.logoSidesys.addEventListener('touchend', cancelPress);
    }

    if (this.dom.kioskBadge) {
      this.dom.kioskBadge.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openAdminModal();
      });
    }

    // Eventos del modal admin
    const closeBtn = document.getElementById('admin-modal-close');
    const saveBtn = document.getElementById('admin-save-btn');
    const cancelModalBtn = document.getElementById('admin-cancel-btn');

    if (closeBtn) closeBtn.addEventListener('click', () => this.closeAdminModal());
    if (cancelModalBtn) cancelModalBtn.addEventListener('click', () => this.closeAdminModal());
    if (saveBtn) saveBtn.addEventListener('click', () => this.saveAdminSettings());
  }

  openAdminModal() {
    if (!this.dom.adminModal) return;
    if (this.dom.inputTimeout) {
      this.dom.inputTimeout.value = this.config.inactivityTimeoutSeconds;
    }
    if (this.dom.selectOrientationForce) {
      this.dom.selectOrientationForce.value = localStorage.getItem('totem_force_orientation') || 'auto';
    }
    this.dom.adminModal.classList.add('open');
  }

  closeAdminModal() {
    if (this.dom.adminModal) {
      this.dom.adminModal.classList.remove('open');
    }
  }

  saveAdminSettings() {
    if (this.dom.inputTimeout) {
      const val = parseInt(this.dom.inputTimeout.value, 10);
      if (val >= 5 && val <= 600) {
        this.config.inactivityTimeoutSeconds = val;
        localStorage.setItem('totem_inactivity_timeout', val);
      }
    }
    if (this.dom.selectOrientationForce) {
      const forceVal = this.dom.selectOrientationForce.value;
      localStorage.setItem('totem_force_orientation', forceVal);
      this.currentOrientation = this.detectOrientation();
      this.updateOrientationBadge();
    }
    this.closeAdminModal();
    this.resetInactivityTimer();
    if (this.currentScreen === 'screen-attract') {
      this.startAttractPlayback();
    }
  }

  /**
   * Navegación fluida entre pantallas
   */
  navigateTo(screenId) {
    const target = document.getElementById(screenId);
    if (!target) return;

    console.log(`[Totem] Navegando a pantalla: ${screenId}`);

    // Desactivar pantalla actual
    document.querySelectorAll('.screen').forEach(scr => scr.classList.remove('active'));

    // Activar nueva pantalla
    target.classList.add('active');
    this.currentScreen = screenId;

    if (screenId === 'screen-attract') {
      if (this.dom.app) this.dom.app.classList.add('mode-attract');
      this.startAttractPlayback();
      this.stopInactivityCountdown();
    } else {
      if (this.dom.app) this.dom.app.classList.remove('mode-attract');
      this.pauseAttractPlayback();
      this.resetInactivityTimer();
      if (screenId === 'screen-hardware') {
        this.scanAllHardware();
      }
    }
  }

  /**
   * Inicia la reproducción secuencial de la lista de medios
   */
  startAttractPlayback() {
    clearTimeout(this.imageTimer);
    const playlist = this.getActivePlaylist();

    if (!playlist || playlist.length === 0) {
      console.warn('[Totem] La lista de reproducción está vacía para esta orientación.');
      this.showFallbackVisual();
      return;
    }

    if (this.currentPlayIndex >= playlist.length) {
      this.currentPlayIndex = 0;
    }

    const item = playlist[this.currentPlayIndex];
    console.log(`[Totem] Reproduciendo [${this.currentOrientation}] (${this.currentPlayIndex + 1}/${playlist.length}): ${item.src}`);
    this.playItem(item);
  }

  /**
   * Pausa la reproducción de medios al salir de la pantalla de espera
   */
  pauseAttractPlayback() {
    clearTimeout(this.imageTimer);
    if (this.dom.video) {
      try {
        this.dom.video.pause();
      } catch (e) {
        // Ignorar
      }
    }
  }

  /**
   * Retorna la lista de medios según la orientación actual
   */
  getActivePlaylist() {
    const globalConfig = (typeof window !== 'undefined' && window.TOTEM_CONFIG)
      || (typeof TOTEM_CONFIG !== 'undefined' ? TOTEM_CONFIG : null);

    const playlistSource = (this.config && this.config.playlist)
      || (globalConfig && globalConfig.playlist);

    if (!playlistSource) {
      console.warn('[Totem] No se encontró ninguna playlist configurada.');
      return [];
    }

    const orientation = this.currentOrientation || 'horizontal';
    const discovered = this.discoveredPlaylists || {};
    let list = (discovered[orientation] && discovered[orientation].length)
      ? discovered[orientation]
      : playlistSource[orientation];

    // Si por alguna razón la orientación solicitada no tiene items, usar la otra como respaldo
    if (!list || list.length === 0) {
      list = discovered['horizontal'] && discovered['horizontal'].length ? discovered['horizontal']
        : discovered['vertical'] && discovered['vertical'].length ? discovered['vertical']
          : playlistSource['horizontal'] || playlistSource['vertical'] || [];
    }

    return list;
  }

  /**
   * Reproduce un item (Video o Imagen)
   */
  playItem(item) {
    if (!item || !item.src) {
      console.warn('[Totem] Item de playlist inválido:', item);
      this.nextPlaylistItem();
      return;
    }

    const isVideo = item.type === 'video' || (item.src && item.src.match(/\.(mp4|webm|ogg|mov)$/i));

    if (this.dom.mediaStatusText) {
      const orientationFolder = this.currentOrientation === 'vertical' ? 'Vertical' : 'Horizontal';
      this.dom.mediaStatusText.textContent = `videos/${orientationFolder}/ • ${item.title || item.src}`;
    }

    if (isVideo) {
      this.playVideo(item.src);
    } else {
      this.playImage(item.src, item.duration || 8);
    }
  }

  /**
   * Reproduce un video secuencial
   */
  playVideo(src) {
    clearTimeout(this.imageTimer);

    if (this.dom.image) {
      this.dom.image.style.opacity = '0';
      this.dom.image.style.zIndex = '1';
    }

    if (!this.dom.video) return;

    const video = this.dom.video;
    video.style.zIndex = '3';
    video.style.opacity = '1';
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('autoplay', '');

    // Asignar ruta si difiere
    const fullUrl = new URL(src, window.location.href).href;
    if (video.src !== fullUrl) {
      video.src = src;
      video.load();
    } else {
      video.currentTime = 0;
    }

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        console.log(`[Totem] Reproduciendo video: ${src}`);
      }).catch(error => {
        console.warn(`[Totem] Auto-play del video '${src}' no pudo iniciarse de inmediato:`, error);
        clearTimeout(this.imageTimer);
        this.imageTimer = setTimeout(() => {
          this.nextPlaylistItem();
        }, 4000);
      });
    }
  }

  /**
   * Muestra una imagen secuencial con temporizador
   */
  playImage(src, durationSeconds) {
    clearTimeout(this.imageTimer);

    if (this.dom.video) {
      try {
        this.dom.video.pause();
      } catch (e) { }
      this.dom.video.style.opacity = '0';
      this.dom.video.style.zIndex = '1';
    }

    if (!this.dom.image) return;

    const img = this.dom.image;
    img.style.zIndex = '3';

    img.onload = () => {
      img.style.opacity = '1';
    };

    img.onerror = (e) => {
      console.warn(`[Totem] No se pudo cargar la imagen: ${src}`, e);
      img.style.opacity = '0';
      this.showFallbackVisual();
      clearTimeout(this.imageTimer);
      this.imageTimer = setTimeout(() => this.nextPlaylistItem(), 3000);
    };

    img.src = src;

    // Si ya estaba en caché o completa en memoria, activar opacidad inmediatamente
    if (img.complete && img.naturalWidth > 0) {
      img.style.opacity = '1';
    }

    // Configurar tiempo de exposición de la diapositiva
    this.imageTimer = setTimeout(() => {
      this.nextPlaylistItem();
    }, (durationSeconds || 8) * 1000);
  }

  /**
   * Pasa al siguiente elemento de la lista de reproducción
   */
  nextPlaylistItem() {
    const playlist = this.getActivePlaylist();
    if (!playlist || playlist.length === 0) return;

    this.currentPlayIndex = (this.currentPlayIndex + 1) % playlist.length;
    // Al completar un ciclo, re-escanear para detectar archivos nuevos
    if (this.currentPlayIndex === 0) this.scanAllVideos();
    this.startAttractPlayback();
  }

  showMediaErrorFeedback() {
    if (this.dom.mediaStatusText) {
      this.dom.mediaStatusText.textContent = `Archivo en proceso de carga o no disponible. Siguiente elemento...`;
    }
  }

  showFallbackVisual() {
    // Si no hay video cargado, el canvas interactivo de fondo garantiza que la pantalla siempre se vea impecable
    if (this.dom.video) this.dom.video.style.opacity = '0';
    if (this.dom.image) this.dom.image.style.opacity = '0';
  }

  /**
   * Animación en Canvas de Respaldo (Líneas tecnológicas y partículas estilo Sidesys)
   * Garantiza que el tótem nunca esté en pantalla negra.
   */
  initFallbackCanvas() {
    const canvas = this.dom.canvas;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const count = 35;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        radius: Math.random() * 2.5 + 1,
        alpha: Math.random() * 0.5 + 0.2
      });
    }

    let angle = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Fondo degradado profundo
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#061628');
      grad.addColorStop(0.5, '#0b2447');
      grad.addColorStop(1, '#040e1b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Dibujar ondas de flujo tecnológico
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 168, 255, 0.15)';
      ctx.lineWidth = 2;
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        for (let x = 0; x < width; x += 15) {
          const y = height * 0.5 + Math.sin(x * 0.003 + angle + j) * 80 + Math.cos(x * 0.001 + angle * 0.5) * 40;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Partículas
      ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      angle += 0.01;
      this.canvasAnimationId = requestAnimationFrame(render);
    };

    render();
  }

  /**
   * GESTIÓN DEL TEMPORIZADOR DE INACTIVIDAD
   */
  startInactivityMonitoring() {
    this.inactivityInterval = setInterval(() => {
      const isPrintModalOpen = document.body.classList.contains('modal-imprimir-open');
      if (this.currentScreen !== 'screen-attract' || isPrintModalOpen) {
        this.inactivitySecondsRemaining--;
        this.updateInactivityUI();

        if (this.inactivitySecondsRemaining <= 0) {
          console.log('[Totem] Tiempo de inactividad alcanzado. Volviendo a pantalla de inicio.');
          if (isPrintModalOpen) {
            this.closePrintModal();
          }
          this.navigateTo('screen-attract');
        }
      }
    }, 1000);
  }

  handleUserActivity() {
    const isPrintModalOpen = document.body.classList.contains('modal-imprimir-open');
    if (this.currentScreen !== 'screen-attract' || isPrintModalOpen) {
      this.resetInactivityTimer();
    }
  }

  resetInactivityTimer() {
    this.inactivitySecondsRemaining = this.config.inactivityTimeoutSeconds;
    this.updateInactivityUI();
  }

  stopInactivityCountdown() {
    this.inactivitySecondsRemaining = this.config.inactivityTimeoutSeconds;
    this.updateInactivityUI();
  }

  updateInactivityUI() {
    document.querySelectorAll('.inactivity-countdown').forEach(el => {
      el.textContent = `${this.inactivitySecondsRemaining}s`;
    });

    const total = this.config.inactivityTimeoutSeconds || 45;
    const progress = Math.max(0, Math.min(100, (this.inactivitySecondsRemaining / total) * 100));
    const offset = `${100 - progress}`;
    document.querySelectorAll('.timer-circle-progress').forEach(el => {
      el.style.strokeDashoffset = offset;
    });
  }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  window.totemApp = new TotemKioskApp();
});
