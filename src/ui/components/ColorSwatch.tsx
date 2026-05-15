export default function ColorSwatch({
  hex,
  size = 16,
}: {
  hex: string;
  size?: number;
}) {
  return (
    <span
      className="inline-block rounded border border-gray-300 shrink-0"
      style={{
        width: size,
        height: size,
        backgroundColor: hex,
        backgroundImage:
          "linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%), linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%)",
        backgroundSize: `${size / 2}px ${size / 2}px`,
        backgroundPosition: `0 0, ${size / 4}px ${size / 4}px`,
        backgroundBlendMode: "normal",
      }}
    >
      <span
        className="block w-full h-full rounded"
        style={{ backgroundColor: hex }}
      />
    </span>
  );
}
