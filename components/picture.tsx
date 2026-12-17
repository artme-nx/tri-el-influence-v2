import { IMAGES, type ImageName, srcSet, fallback } from "@/lib/utils";

type Props = {
  name: ImageName;
  alt: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  /** "eager": učitaj odmah, ali bez visokog prioriteta (npr. prvi kadar galerije). Zadano: lazy, ili eager uz priority. */
  loading?: "eager" | "lazy";
  draggable?: boolean;
};

/** <picture> s AVIF + WebP izvorima (statični izvoz nema Next image optimizaciju). */
export function Picture({ name, alt, sizes, className, imgClassName, priority, loading, draggable }: Props) {
  const { w, h } = IMAGES[name];
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcSet(name, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(name, "webp")} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={fallback(name)}
        alt={alt}
        width={w}
        height={h}
        className={imgClassName}
        loading={priority ? "eager" : (loading ?? "lazy")}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
        draggable={draggable}
      />
    </picture>
  );
}
