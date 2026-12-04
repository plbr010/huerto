/**
 * Exercise picture: an original code-drawn figure in the start (faded) and end positions of the
 * movement (public/art/exercises). Always labelled as an illustration.
 */
import type { Exercise } from "../../content/schema";

export function ExerciseArt({ exercise, alt, label, className = "", showLabel = true }: { exercise: Exercise; alt: string; label: string; className?: string; showLabel?: boolean }) {
  if (exercise.media.kind !== "image") return null;
  return (
    <figure className={`relative overflow-hidden rounded-2xl bg-brand-soft ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG illustration, no optimisation needed */}
      <img src={exercise.media.src} alt={alt} loading="lazy" className="block h-full w-full object-cover" />
      {showLabel && <figcaption className="absolute bottom-1.5 right-1.5 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-muted">{label}</figcaption>}
    </figure>
  );
}
