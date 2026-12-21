import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { RefObject } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function useMotion(
  root: RefObject<HTMLElement | null>,
  view: string,
  disabled: boolean,
) {
  useGSAP(
    () => {
      if (disabled || !root.current) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const find = gsap.utils.selector(root);
        const opening = gsap.timeline({
          defaults: {
            duration: 0.48,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        });
        const enter = (selector: string, at: number) => {
          const items = find(selector);
          if (items.length) opening.from(items, { y: 12, stagger: 0.065 }, at);
        };
        enter("h1", 0);
        enter(".task,.liveLink", 0.08);
        enter(":scope > .panel:first-of-type,.result,.live,.capture", 0.05);
        if (find(".signal").length) {
          opening
            .from(
              ".iris",
              { scaleY: 0.16, transformOrigin: "50% 50%", duration: 0.6 },
              0.16,
            )
            .from(
              ".wave",
              { scaleY: 0.28, transformOrigin: "50% 50%", duration: 1.25 },
              0.1,
            )
            .from(
              ".orbit",
              { rotation: -135, svgOrigin: "240 102", duration: 1.6 },
              0.1,
            );
          gsap.to(".orbit", {
            rotation: 95,
            svgOrigin: "240 102",
            immediateRender: false,
            scrollTrigger: {
              trigger: find(".liveLink")[0],
              start: "top 35%",
              end: "bottom top",
              scrub: true,
            },
          });
        }
        find(".panel").forEach((item: HTMLElement) => {
          if (item.getBoundingClientRect().top > innerHeight)
            gsap.from(item, {
              y: 14,
              duration: 0.42,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: { trigger: item, start: "top 99%", once: true },
            });
        });
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [view, disabled], revertOnUpdate: true },
  );
}
