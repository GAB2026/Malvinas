import templateUrl from '../assets/arrival-recognition.jpg';
import iosTemplateUrl from '../assets/arrival-recognition-ios.jpg';
import { arrivalDateTime, arrivalPlaceLine } from './islands-arrival';

const templatePromises = new Map<string, Promise<HTMLImageElement>>();
export function loadArrivalTemplate(ios = false): Promise<HTMLImageElement> {
  const url = ios ? iosTemplateUrl : templateUrl;
  if (!templatePromises.has(url)) {
    templatePromises.set(url, new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => {
        templatePromises.delete(url);
        reject(new Error('No se pudo cargar la imagen de reconocimiento.'));
      };
      image.src = url;
    }));
  }
  return templatePromises.get(url)!;
}

/** Approved artwork is bundled; only the real place/date/time are rasterized. */
export async function generateArrivalImage(place: string, at = new Date(), ios = false): Promise<Blob> {
  const image = await loadArrivalTemplate(ios);
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo crear el reconocimiento.');
  ctx.fillStyle = '#0b1c2a';
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Contain the complete approved illustration, never crop the medal or map.
  ctx.drawImage(image, 0, 260, 1080, image.height * 1080 / image.width);
  ctx.strokeStyle = '#a28f5d';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 28, 1020, 1864);
  const { date, time } = arrivalDateTime(at);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5f0df';
  ctx.font = '44px Arial, sans-serif';
  const placeLine = arrivalPlaceLine(place, ios);
  if (placeLine) ctx.fillText(placeLine, 540, 1480, 950);
  ctx.fillStyle = '#b9a572';
  ctx.font = '36px Arial, sans-serif';
  ctx.fillText(`Fecha: ${date} · Hora: ${time}`, 540, ios && !placeLine ? 1480 : 1570, 950);
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('No se pudo exportar el reconocimiento.')),
    'image/png',
  ));
}
