import artworkUrl from '../assets/arrival-recognition.jpg';
import iosArtworkUrl from '../assets/arrival-recognition-ios.jpg';
import { arrivalDateTime, arrivalPlaceLine } from '../lib/islands-arrival';

export function ArrivalRecognition({ place, at, ios = false }: { place: string; at: Date; ios?: boolean }) {
  const { date, time } = arrivalDateTime(at);
  const placeLine = arrivalPlaceLine(place, ios);
  return (
    <section data-testid="arrival-recognition" aria-label="Estoy en las Islas Malvinas Argentina"
      className="w-full overflow-hidden rounded-xl border border-[#a28f5d]/70 bg-[#0b1c2a] shadow-xl">
      <img src={ios ? iosArtworkUrl : artworkUrl}
        alt="Reconocimiento: Estoy en las Islas Malvinas Argentina, con la Orden del Libertador San Martín sobre las islas"
        className="block h-auto w-full" />
      <div className="space-y-2 px-3 pb-5 pt-2 text-center">
        {placeLine && <p data-testid="arrival-place" className="text-base text-[#f5f0df]">{placeLine}</p>}
        <p className="text-sm text-[#b9a572]">Fecha: {date} · Hora: {time}</p>
      </div>
    </section>
  );
}
