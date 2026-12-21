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
        if (find(".marker").length) {
          opening.from(
            find(".marker"),
            {
              scale: 0.84,
              y: 5,
              stagger: 0.12,
              duration: 0.55,
              transformOrigin: "left center",
            },
            0.28,
          );
        }
        find(".panel, .learnStep").forEach((item: HTMLElement) => {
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
