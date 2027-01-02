import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function animateCounterElement(el: HTMLElement) {
  const raw = (el.dataset.originalValue || el.textContent || '').trim();
  if (!raw) return;
  el.dataset.originalValue = raw;

  const match = raw.match(/^([^0-9]*)([0-9][0-9,.]*)(.*)$/);
  if (!match) return;

  const [, prefix, numStr, suffix] = match;
  const hasComma = numStr.includes(',');
  const decimalPart = numStr.split('.')[1];
  const decimals = decimalPart ? decimalPart.length : 0;
  const target = parseFloat(numStr.replace(/,/g, ''));
  if (!Number.isFinite(target)) return;

  const state = { val: 0 };
  gsap.to(state, {
    val: target,
    duration: 1.5,
    ease: 'power2.out',
    onUpdate: () => {
      const formatted =
        decimals > 0
          ? state.val.toFixed(decimals)
          : Math.round(state.val).toString();
      const withCommas = hasComma
        ? Number(formatted).toLocaleString('en-US', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : formatted;
      el.textContent = `${prefix}${withCommas}${suffix}`;
    },
    onComplete: () => {
      el.textContent = raw;
    },
  });
}

export function useHomeGsapAnimations(
  scopeRef: RefObject<HTMLElement | null>,
  enabled: boolean
) {
  useEffect(() => {
    if (!enabled) return;
    const root = scopeRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // 1. Hero entrance timeline (matches original Webflow IX3 GSAP load choreography)
      const heroSection = root.querySelector('#home');
      if (heroSection) {
        const heroItems = heroSection.querySelectorAll(
          '.hero-title, .hero-subtitle, .button'
        );
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 34,
            opacity: 0,
            duration: 0.9,
            stagger: 0.14,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        }

        const heroContent = heroSection.querySelector(
          '.hero-top-content-wrapper'
        );
        if (heroContent) {
          gsap.to(heroContent, {
            y: -28,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSection,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          });
        }
      }

      // 2. Brand / Trust ribbon entrance
      const brandSection = root.querySelector('.brand-section');
      if (brandSection) {
        const brandLeft = brandSection.querySelector('.brand-left');
        const brandAwards = brandSection.querySelectorAll('.brand-image');
        if (brandLeft) {
          gsap.from(brandLeft, {
            y: 26,
            opacity: 0,
            duration: 0.8,
            delay: 0.25,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        }
        if (brandAwards.length > 0) {
          gsap.from(brandAwards, {
            y: 22,
            scale: 0.92,
            opacity: 0,
            duration: 0.75,
            delay: 0.32,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        }
      }

      // Helper for scroll-triggered section headers
      const revealSectionHeader = (sectionSelector: string) => {
        const sec = root.querySelector(sectionSelector);
        if (!sec) return null;
        const headerTargets = sec.querySelectorAll(
          '.section-title-wrapper, .about-header-right, .section-header-right'
        );
        if (headerTargets.length > 0) {
          gsap.from(headerTargets, {
            y: 32,
            opacity: 0,
            duration: 0.8,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sec,
              start: 'top 84%',
              once: true,
            },
          });
        }
        return sec;
      };

      // 3. Featured Properties cards
      const propertiesSec = revealSectionHeader('#properties');
      if (propertiesSec) {
        const cards = propertiesSec.querySelectorAll('.single-properties');
        if (cards.length > 0) {
          gsap.from(cards, {
            y: 38,
            opacity: 0,
            duration: 0.75,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger:
                propertiesSec.querySelector('.property-list') || propertiesSec,
              start: 'top 85%',
              once: true,
            },
          });
        }
      }

      // 4. About Us & architectural video frame
      const aboutSec = revealSectionHeader('#about');
      if (aboutSec) {
        const videoBox = aboutSec.querySelector('.about-video-wrapper');
        if (videoBox) {
          gsap.from(videoBox, {
            y: 36,
            scale: 0.96,
            opacity: 0,
            duration: 0.9,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: videoBox,
              start: 'top 84%',
              once: true,
            },
          });
        }
      }

      // 5. New Developments showcase cards
      const devSec = revealSectionHeader('#developments');
      if (devSec) {
        const devCards = devSec.querySelectorAll('.single-development-card');
        if (devCards.length > 0) {
          gsap.from(devCards, {
            y: 40,
            scale: 0.97,
            opacity: 0,
            duration: 0.8,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: devSec.querySelector('.development-list') || devSec,
              start: 'top 84%',
              once: true,
            },
          });
        }
      }

      // 6. Our Regions / Locations cards
      const locSec = revealSectionHeader('#locations');
      if (locSec) {
        const locCards = locSec.querySelectorAll('.single-location');
        if (locCards.length > 0) {
          gsap.from(locCards, {
            y: 32,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: locSec.querySelector('.location-list') || locSec,
              start: 'top 85%',
              once: true,
            },
          });
        }
      }

      // 7. Premium Properties showcase
      const premiumSec = revealSectionHeader('#premium-properties');
      if (premiumSec) {
        const premiumCards = premiumSec.querySelectorAll('.single-properties');
        if (premiumCards.length > 0) {
          gsap.from(premiumCards, {
            y: 38,
            opacity: 0,
            duration: 0.78,
            stagger: 0.11,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger:
                premiumSec.querySelector('.property-list') || premiumSec,
              start: 'top 85%',
              once: true,
            },
          });
        }
      }

      // 8. Results map, location markers, stat cards & animated counters
      const resultsSec = revealSectionHeader('#results');
      if (resultsSec) {
        const mapWrap = resultsSec.querySelector('.result-location-wrapper');
        if (mapWrap) {
          gsap.from(mapWrap, {
            y: 30,
            scale: 0.97,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: mapWrap,
              start: 'top 84%',
              once: true,
            },
          });

          const markers = mapWrap.querySelectorAll(
            '.single-result-location, .result-map-marker'
          );
          if (markers.length > 0) {
            gsap.from(markers, {
              scale: 0.8,
              opacity: 0,
              duration: 0.55,
              stagger: 0.08,
              delay: 0.25,
              ease: 'back.out(1.6)',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: mapWrap,
                start: 'top 84%',
                once: true,
              },
            });
          }
        }

        const statCards = resultsSec.querySelectorAll('.single-result-card');
        if (statCards.length > 0) {
          gsap.from(statCards, {
            y: 34,
            opacity: 0,
            duration: 0.75,
            stagger: 0.11,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: resultsSec.querySelector('.result-cards') || resultsSec,
              start: 'top 86%',
              once: true,
              onEnter: () => {
                const nums = resultsSec.querySelectorAll<HTMLElement>(
                  '.result-card-number'
                );
                nums.forEach((numEl) => animateCounterElement(numEl));
              },
            },
          });
        }
      }

      // 9. Virtual Tour cinematic reveal
      const tourSec = root.querySelector('#virtual-tour');
      if (tourSec) {
        const tourHeader = tourSec.querySelector('.tour-content-wrapper');
        const tourPlayBtn = tourSec.querySelector('.virtual-tour-play-button');
        if (tourHeader) {
          gsap.from(tourHeader, {
            y: 26,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: tourSec,
              start: 'top 82%',
              once: true,
            },
          });
        }
        if (tourPlayBtn) {
          gsap.from(tourPlayBtn, {
            scale: 0.82,
            opacity: 0,
            duration: 0.7,
            delay: 0.18,
            ease: 'back.out(1.5)',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: tourSec,
              start: 'top 80%',
              once: true,
            },
          });
        }
      }

      // 10. Testimonials & Featured On press marks
      const testSec = revealSectionHeader('#testimonials');
      if (testSec) {
        const brandLogos = testSec.querySelectorAll('.testimonial-brand-image');
        const slider = testSec.querySelector('.testimonial-slider');
        if (brandLogos.length > 0) {
          gsap.from(brandLogos, {
            y: 18,
            opacity: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger:
                testSec.querySelector('.testimonial-brand-wrapper') || testSec,
              start: 'top 86%',
              once: true,
            },
          });
        }
        if (slider) {
          gsap.from(slider, {
            y: 34,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: slider,
              start: 'top 86%',
              once: true,
            },
          });
        }
      }

      // 11. Private Inquiry CTA & Footer arrival
      const ctaSec = root.querySelector('#contact');
      if (ctaSec) {
        const ctaContainer = ctaSec.querySelector('.container') || ctaSec;
        gsap.from(ctaContainer, {
          y: 36,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: ctaSec,
            start: 'top 85%',
            once: true,
          },
        });
      }

      const footerSec = root.querySelector('.footer-section');
      if (footerSec) {
        const footerInner = footerSec.querySelector('.container') || footerSec;
        gsap.from(footerInner, {
          y: 28,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: footerSec,
            start: 'top 90%',
            once: true,
          },
        });
      }
    }, root);

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 350);

    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, [scopeRef, enabled]);
}
