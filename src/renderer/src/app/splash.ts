/** Минимальное время показа сплэша с момента запуска окна, чтобы он не «мигал» */
export const SPLASH_MIN_DURATION_MS = 2100;

const FADE_DURATION_MS = 450;
const getSplash = (): HTMLElement | null => document.getElementById("splash");
let splashTemplate: HTMLElement | null = null;

export const getSplashRemainingTime = (): number => {
  return Math.max(0, SPLASH_MIN_DURATION_MS - performance.now());
};

export const hideSplash = (): void => {
  const splash = getSplash();
  if (!splash || splash.classList.contains("splash--hidden")) {
    return;
  }

  splashTemplate = splash.cloneNode(true) as HTMLElement;
  splash.classList.add("splash--hidden");
  splash.setAttribute("aria-hidden", "true");
  window.setTimeout(() => splash.remove(), FADE_DURATION_MS);
};

export const previewSplash = (): void => {
  const splash = getSplash();
  const source = splash ?? splashTemplate;
  if (!source) return;

  const preview = source.cloneNode(true) as HTMLElement;
  preview.classList.remove("splash--hidden");
  preview.removeAttribute("aria-hidden");
  if (splash) splash.replaceWith(preview);
  else document.body.prepend(preview);
  window.setTimeout(() => {
    if (getSplash() === preview) hideSplash();
  }, SPLASH_MIN_DURATION_MS);
};

/** Убирает сплэш сразу, без анимации: окну быстрого поиска он не нужен */
export const removeSplash = (): void => {
  getSplash()?.remove();
};
