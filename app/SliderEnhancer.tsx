"use client";

import { useEffect } from "react";

const SLIDE_INTERVAL_MS = 5000;

export default function SliderEnhancer() {
  useEffect(() => {
    const sliders = Array.from(document.querySelectorAll<HTMLElement>(".lp-slider"));

    const cleanups = sliders.map((slider) => {
      const slides = Array.from(slider.querySelectorAll<HTMLImageElement>("img"));
      const dots = Array.from(slider.querySelectorAll<HTMLButtonElement>(".dot"));
      const prev = slider.querySelector<HTMLButtonElement>(".nav.prev");
      const next = slider.querySelector<HTMLButtonElement>(".nav.next");

      if (slides.length === 0) return () => undefined;

      let current = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
      let paused = false;

      const setSlide = (index: number) => {
        current = (index + slides.length) % slides.length;

        slides.forEach((slide, slideIndex) => {
          slide.classList.toggle("is-active", slideIndex === current);
          slide.setAttribute("aria-hidden", slideIndex === current ? "false" : "true");
          if (slideIndex === current) slide.loading = "eager";
        });

        dots.forEach((dot, dotIndex) => {
          dot.classList.toggle("is-active", dotIndex === current);
          dot.setAttribute("aria-current", dotIndex === current ? "true" : "false");
        });
      };

      const onPrev = () => setSlide(current - 1);
      const onNext = () => setSlide(current + 1);
      const onPause = () => {
        paused = true;
      };
      const onResume = () => {
        paused = false;
      };

      const dotHandlers = dots.map((dot, dotIndex) => {
        const handler = () => setSlide(dotIndex);
        dot.addEventListener("click", handler);
        return () => dot.removeEventListener("click", handler);
      });

      prev?.addEventListener("click", onPrev);
      next?.addEventListener("click", onNext);
      slider.addEventListener("mouseenter", onPause);
      slider.addEventListener("mouseleave", onResume);
      slider.addEventListener("focusin", onPause);
      slider.addEventListener("focusout", onResume);

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const timer =
        slides.length > 1 && !reducedMotion
          ? window.setInterval(() => {
              if (!paused) setSlide(current + 1);
            }, SLIDE_INTERVAL_MS)
          : undefined;

      setSlide(current);

      return () => {
        prev?.removeEventListener("click", onPrev);
        next?.removeEventListener("click", onNext);
        slider.removeEventListener("mouseenter", onPause);
        slider.removeEventListener("mouseleave", onResume);
        slider.removeEventListener("focusin", onPause);
        slider.removeEventListener("focusout", onResume);
        if (timer !== undefined) window.clearInterval(timer);
        dotHandlers.forEach((cleanup) => cleanup());
      };
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return null;
}
