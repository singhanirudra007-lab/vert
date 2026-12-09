import { Dithering, type DitheringProps } from "@paper-design/shaders-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function DitheringShader({ pxSize = 3, speed = 0.6, className, ...props }: DitheringProps) {
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <Dithering {...props} size={props.size ?? pxSize} speed={reduceMotion ? 0 : speed}
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    />
  );
}
