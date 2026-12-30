import React, { useRef, useState } from 'react';
import {
  TESTIMONIALS_LIST,
  VELORAS_ICONS,
  VELORAS_IMAGES,
} from '../data/velorasData';

export function VirtualTourSection() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  return (
    <section id="virtual-tour" className="virtual-tour-section">
      <div className="virtual-tour-content-wrapper">
        <div className="w-layout-blockcontainer container tour w-container">
          <div className="tour-content-wrapper">
            <p className="tour-info">Villa Aurelia, Cap Ferrat</p>
            <div className="tour-info-right">
              <p className="tour-info">12 Rooms</p>
              <p className="tour-info">2200 SQft</p>
            </div>
          </div>
        </div>
      </div>

      <div className="virtual-tour-video w-background-video w-background-video-atom">
        <video
          ref={videoRef}
          id="veloras-virtual-tour-video"
          autoPlay
          loop
          muted
          playsInline
          poster={VELORAS_IMAGES.virtualTourPoster}
          style={{
            backgroundImage: `url('${VELORAS_IMAGES.virtualTourPoster}')`,
          }}
        >
          <source src={VELORAS_IMAGES.virtualTourVideo} type="video/mp4" />
        </video>

        <div aria-live="polite">
          <button
            type="button"
            aria-controls="veloras-virtual-tour-video"
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="w-backgroundvideo-backgroundvideoplaypausebutton virtual-tour-play-button w-background-video--control"
            onClick={togglePlay}
          >
            {isPlaying ? (
              <span>
                <img
                  src={VELORAS_ICONS.tourPause}
                  loading="lazy"
                  alt="Pause video"
                />
              </span>
            ) : (
              <span>
                <img
                  src={VELORAS_ICONS.tourPlay}
                  loading="lazy"
                  alt="Play video"
                />
              </span>
            )}
          </button>
        </div>
        <div className="virtual-tour-video-overlay" />
      </div>
    </section>
  );
}

export function TestimonialSection() {
  const [slideIndex, setSlideIndex] = useState(0);
  const totalSlides = TESTIMONIALS_LIST.length;

  function goPrev() {
    setSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }

  function goNext() {
    setSlideIndex((prev) => (prev + 1) % totalSlides);
  }

  return (
    <section id="testimonials" className="testimonial-section section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="section-content-wrapper">
          <div className="section-title-wrapper align-center">
            <p className="section-label">Testimonial</p>
            <h2 className="section-title">Words That Carry Real Weight</h2>
            <p className="section-subtitle testimonial">
              See what our clients have to say about their experience working
              with our team.
            </p>
          </div>

          <div className="testimonial-area">
            <div className="testimonial-brand-wrapper">
              <p className="testimonial-brand-title">Featured on:</p>
              <div className="testimoinal-brand-images">
                <img
                  src={VELORAS_ICONS.featuredOn1}
                  loading="lazy"
                  alt="Featured publication"
                  className="testimonial-brand-image"
                />
                <img
                  src={VELORAS_ICONS.featuredOn2}
                  loading="lazy"
                  alt="Featured publication"
                  className="testimonial-brand-image _02"
                />
                <img
                  src={VELORAS_ICONS.featuredOn3}
                  loading="lazy"
                  alt="Featured publication"
                  className="testimonial-brand-image"
                />
              </div>
            </div>
          </div>

          <div
            className="testimonial-slider w-slider"
            role="region"
            aria-label="Client testimonials carousel"
          >
            <div
              className="testimonial-slider-mask w-slider-mask"
              id="w-slider-mask-0"
            >
              <div
                className="testimonial-slider-track"
                style={{
                  transform: `translateX(calc(-${slideIndex} * (100% + 24px)))`,
                }}
              >
                {TESTIMONIALS_LIST.map((item, idx) => (
                  <div
                    key={item.id}
                    className="slider-item w-slide"
                    aria-label={`${idx + 1} of ${totalSlides}`}
                    aria-hidden={idx !== slideIndex}
                    role="group"
                  >
                    <div className="single-testimonial">
                      <img
                        src={item.authorImage}
                        loading="lazy"
                        alt={item.author}
                        className="testimonial-author-image"
                      />
                      <div className="testimonial-content-wrapper">
                        <p className="testimonial-content-title">
                          {item.title}
                        </p>
                        <div className="testimonial-content-bottom">
                          <p className="testimonial-content">{item.content}</p>
                          <div className="testimonial-right">
                            <div className="testimonial-author-info">
                              <p className="testimonial-author-name">
                                {item.author}
                              </p>
                              <p className="testimonial-author-designation">
                                {item.designation}
                              </p>
                            </div>
                            <img
                              src={item.brandLogo}
                              loading="lazy"
                              alt=""
                              className="testimonial-brand"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="testimonial-arrow left w-slider-arrow-left"
              role="button"
              tabIndex={0}
              aria-controls="w-slider-mask-0"
              aria-label="previous slide"
              onClick={goPrev}
              onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  goPrev();
                }
              }}
            />
            <div
              className="testimonial-arrow right w-slider-arrow-right"
              role="button"
              tabIndex={0}
              aria-controls="w-slider-mask-0"
              aria-label="next slide"
              onClick={goNext}
              onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  goNext();
                }
              }}
            />
            <div className="testimonial-background" />
          </div>
        </div>
      </div>
    </section>
  );
}
