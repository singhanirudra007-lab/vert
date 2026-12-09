"use client";
import { useEffect, useState } from "react";

export function AnimatedTextSlider({ texts, interval = 1500 }: { texts: readonly string[]; interval?: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    function sync() {
      window.clearInterval(timer);
      if (texts.length > 1 && !motion.matches && !document.hidden) {
        timer = window.setInterval(() => setStep(value => value + 1), interval);
      }
    }
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [texts.length, interval]);

  return <span className="word-slider">{texts.map((text, i) => {
    const current = i === step % texts.length;
    const previous = step > 0 && i === (step - 1) % texts.length;
    const phase = current ? (step ? "enter" : "initial") : previous ? "exit" : "hidden";
    return <span key={i} data-phase={phase}>{text}</span>;
  })}</span>;
}
