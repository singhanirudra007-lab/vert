import { createRoot } from "react-dom/client";
import { DitheringShader } from "@/components/ui/dithering-shader";

import { AnimatedTextSlider } from "@/components/animated-text-slider";

import { GlassNavbarHero } from "@/components/glass-navbar-hero";

const navigation = document.getElementById("hero-navigation");
if (navigation) createRoot(navigation).render(<GlassNavbarHero />);

const headline = document.getElementById("hero-word");
if (headline) {
  createRoot(headline).render(
    <AnimatedTextSlider texts={["Transformed.", "Converted.", "Upscaled."]} interval={1500} />
  );
}

const layer = document.getElementById("hero-wave");
if (layer) {
  createRoot(layer).render(
    <DitheringShader shape="wave" type="8x8" colorBack="#ffffff"
      colorFront="#428ce6" pxSize={3} speed={0.6} scale={1.2} />
  );
}
