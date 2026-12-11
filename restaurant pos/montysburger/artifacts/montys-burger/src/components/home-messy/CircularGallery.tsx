import { useEffect, useRef, useState } from 'react';
import type { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl';
import type { CircularGalleryItem } from './galleryItems';
import './CircularGallery.css';

type CircularGalleryProps = {
  items: CircularGalleryItem[];
  ariaLabel: string;
};

type GalleryCard = {
  image: HTMLImageElement;
  texture: Texture;
  program: Program;
  mesh: Mesh;
  width: number;
  height: number;
};

const vertexShader = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uSpeed;
uniform float uBend;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 point = position;
  float across = uv.x - 0.5;
  float edge = sin(uv.x * 3.14159265);
  float ripple = sin(uv.y * 6.2831853 + uv.x * 4.2 - uTime * 2.4) * uSpeed * edge * 0.012;
  point.z += across * across * uBend * 0.8 + ripple * 25.0;
  point.y += ripple;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
}
`;

const fragmentShader = `
precision highp float;
uniform sampler2D uTexture;
uniform float uOpacity;
uniform float uFocus;
varying vec2 vUv;

void main() {
  vec2 rounded = abs(vUv - 0.5) - vec2(0.485);
  float corner = length(max(rounded, 0.0)) - 0.015;
  float mask = 1.0 - smoothstep(0.0, 0.004, corner);
  vec4 color = texture2D(uTexture, vUv);
  color.rgb *= mix(0.74, 1.0, uFocus);
  color.a *= uOpacity * mask;
  gl_FragColor = color;
}
`;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const modulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

function waitForImage(image: HTMLImageElement) {
  image.loading = 'eager';
  if (image.complete) {
    if (!image.naturalWidth) return Promise.reject(new Error(`Gallery photo failed to load: ${image.currentSrc || image.src}`));
    return image.decode().catch(() => undefined);
  }

  return new Promise<void>((resolve, reject) => {
    const onLoad = () => {
      image.decode().then(() => resolve()).catch(() => {
        if (image.naturalWidth) resolve();
        else reject(new Error(`Gallery photo could not be decoded: ${image.currentSrc || image.src}`));
      });
    };
    const onError = () => reject(new Error(`Gallery photo failed to load: ${image.currentSrc || image.src}`));
    image.addEventListener('load', onLoad, { once: true });
    image.addEventListener('error', onError, { once: true });
  });
}

function makeTextureSource(image: HTMLImageElement, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare a photo texture for the gallery.');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function CircularGallery({ items, ariaLabel }: CircularGalleryProps) {
  const galleryRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [mode, setMode] = useState<'static' | 'webgl' | 'reduced'>('static');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(query.matches);
    query.addEventListener('change', updatePreference);
    return () => query.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    const galleryNode = galleryRef.current;
    const canvasNode = canvasRef.current;
    const listNode = listRef.current;
    if (!galleryNode || !canvasNode || !listNode) return;
    const gallery: HTMLDivElement = galleryNode;
    const canvas: HTMLCanvasElement = canvasNode;
    const list: HTMLOListElement = listNode;
    const captions = new Map(
      Array.from(gallery.querySelectorAll<HTMLElement>('[data-circular-caption]'))
        .map((caption) => [Number(caption.dataset.circularCaption), caption] as const),
    );

    setMode(prefersReducedMotion ? 'reduced' : 'static');
    if (prefersReducedMotion) return;

    let cancelled = false;
    let inView = false;
    let ready = false;
    let frame = 0;
    let lastFrame = 0;
    let offset = 0;
    let velocity = 0;
    let visualSpeed = 0;
    let dragging = false;
    let activePointer: number | null = null;
    let lastPointerX = 0;
    let lastPointerTime = 0;
    let dragOriginX = 0;
    let dragOriginY = 0;
    let renderer: Renderer | null = null;
    let camera: Camera | null = null;
    let scene: Transform | null = null;
    let geometry: Plane | null = null;
    let cards: GalleryCard[] = [];
    let textures: Texture[] = [];
    let programs: Program[] = [];
    let visibilityObserver: IntersectionObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let contentWidth = 0;
    let contentHeight = 0;
    let dpr = 1;
    let lastScrollY = window.scrollY;
    const touchDevice = window.matchMedia('(pointer: coarse)');
    const handlePageScroll = () => {
      const distance = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      // A vertical phone swipe animates the track without capturing page scrolling.
      if (touchDevice.matches && inView && ready && !dragging) {
        velocity = clamp(velocity + distance * 2.4, -1100, 1100);
      }
    };

    const resize = () => {
      if (!renderer || !camera) return;
      const bounds = gallery.getBoundingClientRect();
      contentWidth = Math.round(bounds.width);
      contentHeight = Math.round(bounds.height);
      if (!contentWidth || !contentHeight) return;
      dpr = Math.min(window.devicePixelRatio || 1, contentWidth < 700 ? 1.5 : 2);
      renderer.dpr = dpr;
      renderer.setSize(contentWidth, contentHeight);
      camera.orthographic({
        left: -contentWidth / 2,
        right: contentWidth / 2,
        bottom: -contentHeight / 2,
        top: contentHeight / 2,
        near: 0.1,
        far: 4000,
      });
      camera.position.z = 1500;
    };

    const updateCards = (time: number, deltaSeconds: number) => {
      if (!renderer || !camera || !scene || !contentWidth || !contentHeight || cards.length !== items.length) return;
      const mobile = contentWidth < 700;
      const bend = mobile ? 1.85 : 3.05;
      const targetWidth = mobile
        ? contentWidth * 0.76
        : Math.min(contentWidth * 0.7, clamp(contentWidth * 0.4, 430, 560));
      const maxHeight = Math.min(contentHeight * 0.82, mobile ? contentHeight * 0.82 : 410);
      const spacing = targetWidth * (mobile ? 0.84 : 0.86);
      const cycle = spacing * cards.length;
      const radius = contentWidth * (mobile ? 1.04 : 0.96);
      const centerY = contentHeight * (mobile ? 0.46 : 0.44);
      const speedTarget = clamp(velocity / 1500, -1, 1);
      visualSpeed += (speedTarget - visualSpeed) * (1 - Math.exp(-deltaSeconds * 9));

      cards.forEach((card, index) => {
        const rawX = index * spacing - offset;
        const relativeX = modulo(rawX + cycle / 2, cycle) - cycle / 2;
        const angle = relativeX / radius;
        const curveDepth = radius * (1 - Math.cos(angle));
        const screenX = radius * Math.sin(angle);
        const screenY = centerY + curveDepth * 0.31;
        const emphasis = 1 - clamp(Math.abs(relativeX) / (contentWidth * 0.72), 0, 1);
        const edgeScale = 0.86 + emphasis * 0.14;
        const depthScale = 1 - Math.min(curveDepth / (contentWidth * 12), 0.035);
        const scale = edgeScale * depthScale;
        const opacity = 0.68 + emphasis * 0.32;
        const imageAspect = card.image.naturalWidth / card.image.naturalHeight;
        const width = Math.min(targetWidth, maxHeight * imageAspect);
        const height = width / imageAspect;

        card.width = width;
        card.height = height;
        card.mesh.visible = Math.abs(relativeX) < contentWidth * 1.08;
        card.mesh.position.set(screenX, contentHeight / 2 - screenY, -curveDepth * 0.45);
        card.mesh.scale.set(width * scale, height * scale, 1);
        card.mesh.rotation.set(0, -Math.sin(angle) * 0.34, -Math.sign(angle) * Math.min(Math.abs(angle) * 0.13, 0.1));
        card.program.uniforms.uTime.value = time;
        card.program.uniforms.uSpeed.value = visualSpeed;
        card.program.uniforms.uBend.value = bend;
        card.program.uniforms.uOpacity.value = opacity;
        card.program.uniforms.uFocus.value = emphasis;

        const caption = captions.get(index);
        if (caption) {
          const captionX = contentWidth / 2 + screenX;
          const captionY = screenY + height * scale / 2 + 12;
          const edgeMargin = mobile ? 62 : 78;
          const inBounds = captionX >= edgeMargin
            && captionX <= contentWidth - edgeMargin
            && captionY >= 0
            && captionY + 18 <= contentHeight;
          caption.style.left = `${captionX}px`;
          caption.style.top = `${captionY}px`;
          caption.style.visibility = inBounds ? 'visible' : 'hidden';
          caption.style.opacity = inBounds ? String(opacity) : '0';
          caption.style.transform = `translate3d(-50%, 0, 0) scale(${0.92 + emphasis * 0.08})`;
        }
      });

      velocity *= Math.exp(-deltaSeconds * 4.2);
      if (Math.abs(velocity) < 0.5) velocity = 0;
      gallery.dataset.galleryOffset = String(Math.round(offset));
      renderer.render({ scene, camera, frustumCull: false });
    };

    const releaseResources = () => {
      programs.forEach((program) => program.remove());
      if (renderer) {
        const gl = renderer.gl;
        textures.forEach((texture) => gl.deleteTexture(texture.texture));
      }
      geometry?.remove();
      cards = [];
      textures = [];
      programs = [];
      geometry = null;
      scene = null;
      camera = null;
      renderer = null;
    };

    const startFrame = () => {
      if (!ready || !inView || frame) return;
      lastFrame = performance.now();
      frame = requestAnimationFrame(drawFrame);
    };
    const drawFrame = (time: number) => {
      frame = 0;
      if (cancelled || !ready || !inView) return;
      const deltaSeconds = Math.min(Math.max((time - lastFrame) / 1000, 0.001), 0.05);
      lastFrame = time;
      offset += velocity * deltaSeconds;
      const cycleLength = Math.max(1, (contentWidth < 700 ? contentWidth * 0.76 : clamp(contentWidth * 0.4, 430, 560)) * 0.86 * items.length);
      if (Math.abs(offset) > cycleLength * 3) offset -= Math.trunc(offset / cycleLength) * cycleLength;
      updateCards(time / 1000, deltaSeconds);
      frame = requestAnimationFrame(drawFrame);
    };

    const handleWheel = (event: WheelEvent) => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      velocity = clamp(velocity + delta * 5.2, -1900, 1900);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      activePointer = event.pointerId;
      lastPointerX = event.clientX;
      lastPointerTime = performance.now();
      dragOriginX = event.clientX;
      dragOriginY = event.clientY;
      dragging = event.pointerType === 'mouse';
      if (dragging) {
        gallery.classList.add('is-dragging');
        gallery.setPointerCapture(event.pointerId);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (activePointer !== event.pointerId) return;
      const dx = event.clientX - lastPointerX;
      const now = performance.now();
      const elapsed = Math.max(8, now - lastPointerTime) / 1000;

      if (!dragging) {
        const totalX = event.clientX - dragOriginX;
        const totalY = event.clientY - dragOriginY;
        if (Math.abs(totalY) > Math.abs(totalX) * 1.08 && Math.abs(totalY) > 8) {
          activePointer = null;
          return;
        }
        if (Math.abs(totalX) < 8) return;
        dragging = true;
        gallery.classList.add('is-dragging');
        gallery.setPointerCapture(event.pointerId);
      }

      if (event.cancelable) event.preventDefault();
      offset -= dx;
      velocity = clamp(-dx / elapsed, -1900, 1900);
      lastPointerX = event.clientX;
      lastPointerTime = now;
    };

    const finishPointer = (event: PointerEvent) => {
      if (activePointer !== event.pointerId) return;
      activePointer = null;
      dragging = false;
      gallery.classList.remove('is-dragging');
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      velocity = clamp(velocity + (event.key === 'ArrowRight' ? 620 : -620), -1900, 1900);
    };

    const nearObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      nearObserver.disconnect();
      void initialize();
    }, { rootMargin: '280px 0px' });

    const onVisibility = (entries: IntersectionObserverEntry[]) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (inView) startFrame();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    async function initialize() {
      let initializedRenderer: Renderer | null = null;
      try {
        const images = Array.from(list.querySelectorAll<HTMLImageElement>('[data-gallery-photo]'));
        if (images.length !== items.length) throw new Error('The gallery photo list is incomplete.');
        const [, ogl] = await Promise.all([
          Promise.all(images.map(waitForImage)),
          import('ogl'),
        ]);
        if (cancelled) return;
        const { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } = ogl;

        initializedRenderer = new Renderer({
          canvas,
          alpha: true,
          antialias: true,
          dpr: Math.min(window.devicePixelRatio || 1, 2),
          powerPreference: 'low-power',
          premultipliedAlpha: false,
        });
        renderer = initializedRenderer;
        const gl = renderer.gl;
        camera = new Camera(gl, { left: -1, right: 1, bottom: -1, top: 1, near: 0.1, far: 4000 });
        camera.position.z = 1500;
        const activeScene = new Transform();
        scene = activeScene;
        const activeGeometry = new Plane(gl, { width: 1, height: 1, widthSegments: 32, heightSegments: 18 });
        geometry = activeGeometry;
        const textureMaxEdge = gallery.clientWidth < 700 ? 768 : 1024;

        cards = [];
        items.forEach((_, index) => {
          const image = images[index];
          const texture = new Texture(gl, {
            image: makeTextureSource(image, textureMaxEdge),
            generateMipmaps: false,
            minFilter: gl.LINEAR,
            magFilter: gl.LINEAR,
            flipY: true,
          });
          textures.push(texture);
          const program = new Program(gl, {
            vertex: vertexShader,
            fragment: fragmentShader,
            transparent: true,
            depthTest: true,
            depthWrite: true,
            cullFace: false,
            uniforms: {
              uTexture: { value: texture },
              uOpacity: { value: 0 },
              uFocus: { value: 0 },
              uSpeed: { value: 0 },
              uBend: { value: gallery.clientWidth < 700 ? 1.85 : 3.05 },
              uTime: { value: 0 },
            },
          });
          programs.push(program);
          const mesh = new Mesh(gl, { geometry: activeGeometry, program, frustumCulled: false });
          activeScene.addChild(mesh);
          cards.push({ image, texture, program, mesh, width: 0, height: 0 });
        });

        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(gallery);
        resize();
        visibilityObserver = new IntersectionObserver(onVisibility, { rootMargin: '90px 0px' });
        visibilityObserver.observe(gallery);
        gallery.addEventListener('wheel', handleWheel, { passive: true });
        gallery.addEventListener('pointerdown', handlePointerDown);
        gallery.addEventListener('pointermove', handlePointerMove, { passive: false });
        gallery.addEventListener('pointerup', finishPointer);
        gallery.addEventListener('pointercancel', finishPointer);
        gallery.addEventListener('lostpointercapture', finishPointer);
        gallery.addEventListener('keydown', handleKeyDown);
        window.addEventListener('scroll', handlePageScroll, { passive: true });
        ready = true;
        setMode('webgl');
        startFrame();
      } catch (error) {
        releaseResources();
        if (!cancelled) {
          setMode('static');
          console.warn('[KEEP IT MESSY] WebGL gallery unavailable; showing the photo strip.', error);
        }
      }
    }

    nearObserver.observe(gallery);
    return () => {
      cancelled = true;
      nearObserver.disconnect();
      visibilityObserver?.disconnect();
      resizeObserver?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      gallery.removeEventListener('wheel', handleWheel);
      gallery.removeEventListener('pointerdown', handlePointerDown);
      gallery.removeEventListener('pointermove', handlePointerMove);
      gallery.removeEventListener('pointerup', finishPointer);
      gallery.removeEventListener('pointercancel', finishPointer);
      gallery.removeEventListener('lostpointercapture', finishPointer);
      gallery.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handlePageScroll);
      gallery.classList.remove('is-dragging');
      releaseResources();
    };
  }, [items, prefersReducedMotion]);

  return (
    <div
      ref={galleryRef}
      className="circular-gallery"
      data-gallery-mode={mode}
      role="region"
      aria-label={ariaLabel}
      aria-describedby="keep-messy-gallery-hint"
      tabIndex={mode === 'webgl' ? 0 : -1}
    >
      <canvas className="circular-gallery__canvas" ref={canvasRef} aria-hidden="true" />
      <ol className="circular-gallery__list" ref={listRef} aria-label="Monty’s food and atmosphere photographs" tabIndex={mode === 'webgl' ? -1 : 0}>
        {items.map((item) => (
          <li className="circular-gallery__item" data-gallery-item={item.id} key={item.id}>
            <figure>
              <img
                data-gallery-photo
                src={item.src}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: item.objectPosition }}
              />
              {item.label && <figcaption>{item.label}</figcaption>}
            </figure>
          </li>
        ))}
      </ol>
      <div className="circular-gallery__captions" aria-hidden="true">
        {items.map((item, index) => item.label && (
          <span className="circular-gallery__canvas-label" data-circular-caption={index} key={item.id}>
            {item.label}
          </span>
        ))}
      </div>
      <p className="circular-gallery__hint" id="keep-messy-gallery-hint">
        <span>DRAG OR SCROLL TO EXPLORE</span><span aria-hidden="true">← &nbsp; →</span>
      </p>
    </div>
  );
}