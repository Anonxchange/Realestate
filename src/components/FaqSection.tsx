import React, { useState } from 'react';
import { VELORAS_FAQS, VELORAS_PAGE_ASSETS } from '../data/velorasPagesData';

interface FaqSectionProps {
  variant?: 'base' | 'style-02';
}

export function FaqSection({ variant = 'base' }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const isStyle02 = variant === 'style-02';

  return (
    <section
      data-wf--faq--variant={variant}
      className={`faq-section padding-bottom${
        isStyle02 ? ' w-variant-165827a6-49d3-3e76-ee5c-9b64fdec592a' : ''
      }`}
    >
      <div className="w-layout-blockcontainer container w-container">
        <div className="section-content-wrapper">
          <div className="section-title-wrapper align-center">
            <p className="section-label">Frequently Asked Questions</p>
            <h2 className="section-title">Question? Answered</h2>
            <p className="section-subtitle faq">
              Everything you need to know before getting started
            </p>
          </div>

          <div className="faq-wrapper">
            {VELORAS_FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <React.Fragment key={item.question}>
                  <div className={`single-faq${isOpen ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className="faq-question-wrapper veloras-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenIndex((prev) => (prev === idx ? null : idx))
                      }
                    >
                      <p className="faq-question">{item.question}</p>
                      <img
                        loading="lazy"
                        src={VELORAS_PAGE_ASSETS.faqArrow}
                        alt=""
                        className={`faq-icon${isOpen ? ' is-open' : ''}`}
                      />
                    </button>
                    <div
                      className={`faq-answer-wrapper${isOpen ? ' is-open' : ''}`}
                    >
                      <div className="faq-answer-inner">
                        <p className="faq-answer">{item.answer}</p>
                      </div>
                    </div>
                  </div>
                  {idx < VELORAS_FAQS.length - 1 && (
                    <div className="faq-divider" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
