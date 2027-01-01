// Product photo ho to wahi dikhao; naye products ki photo aane tak ek clean
// spice visual (emoji + accent rings) dikhao — koi fake packaging photo nahi.
export default function ProductVisual({
  product,
  imgClassName = "w-full h-full object-contain",
  emojiClassName = "text-6xl",
}) {
  if (product && product.image) {
    return (
      <img
        src={product.image}
        alt={product.name || "Masala"}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={imgClassName}
      />
    );
  }

  const accent = (product && product.accent) || "#16a34a";
  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{
        background: `radial-gradient(circle at 28% 22%, ${accent}26 0%, #fffdf8 58%, ${accent}14 100%)`,
      }}
      aria-hidden="true"
    >
      <span
        className="absolute w-[74%] aspect-square rounded-full border"
        style={{ borderColor: `${accent}30` }}
      />
      <span
        className="absolute w-[55%] aspect-square rounded-full"
        style={{ background: `${accent}16` }}
      />
      <span
        className="absolute w-[40%] aspect-square rounded-full blur-md"
        style={{ background: `${accent}22` }}
      />
      <span className={`relative leading-none select-none drop-shadow-sm ${emojiClassName}`}>
        {product?.emoji || "🌿"}
      </span>
    </div>
  );
}
