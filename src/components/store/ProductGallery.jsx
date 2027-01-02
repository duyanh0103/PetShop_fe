import { useRef, useState } from "react";

import PawIcon from "@/components/brand/PawIcon";
import { imageUrl } from "@/lib/image";

/**
 * Main photo plus extra photos: swipe the big image (scroll-snap) or tap a thumbnail.
 * The parent is keyed by product id, so switching variant starts again at the first photo.
 */
export default function ProductGallery({ name, images }) {
  const [active, setActive] = useState(0);
  const trackRef = useRef(null);

  const goTo = (index) => {
    setActive(index);
    const track = trackRef.current;
    track?.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  };

  if (images.length === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-[28px] bg-pastel text-[#8cc2fa]">
        <PawIcon size={120} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={trackRef}
        className="flex aspect-square w-full snap-x snap-mandatory overflow-x-auto rounded-[28px] bg-pastel [scrollbar-width:none]"
        onScroll={(event) => {
          const track = event.currentTarget;
          const index = Math.round(track.scrollLeft / track.clientWidth);
          if (index !== active) setActive(index);
        }}
      >
        {images.map((url, index) => (
          <img
            key={`${url}-${index}`}
            src={imageUrl(url, 900)}
            alt={index === 0 ? name : `${name} – ảnh ${index + 1}`}
            className="h-full w-full shrink-0 snap-center object-cover"
            loading={index === 0 ? "eager" : "lazy"}
          />
        ))}
      </div>

      {images.length > 1 ? (
        <div role="group" aria-label="Ảnh sản phẩm" className="flex gap-2 overflow-x-auto pb-1">
          {images.map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              aria-label={`${name} – ảnh ${index + 1}`}
              aria-current={index === active ? "true" : undefined}
              onClick={() => goTo(index)}
              className={`size-16 shrink-0 overflow-hidden rounded-xl bg-pastel ${
                index === active ? "border-2 border-primary" : "border-[1.5px] border-border"
              }`}
            >
              <img src={imageUrl(url, 160)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
