import React from 'react';
import {
  VELORAS_BLOGS,
  VELORAS_CAREERS,
  VELORAS_PAGE_ASSETS,
  type VelorasBlogArticle,
  type VelorasCareerOpening,
} from '../data/velorasPagesData';
import { VelorasButton } from './VelorasButton';

const BLOG_ARROW_NORMAL =
  '/assets/veloras/icons/6a4c84ed3225164897d26195_b9ef3aaf4601b812193d4c240b45db0d_angle-small-down-7-1-8-.svg';
const BLOG_ARROW_HOVER =
  '/assets/veloras/icons/6a4c8fddf4875443bdde2d4f_angle-small-down-7-1-9-.svg';

interface BlogsPageProps {
  onSelectBlog: (slug: string) => void;
}

export function BlogsPage({ onSelectBlog }: BlogsPageProps) {
  return (
    <>
      <section className="hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="hero-title-wrapper align-center">
            <h1 className="hero-title">Insight</h1>
            <p className="hero-subtitle">
              Explore exceptional homes in the most sought-after neighborhoods.
            </p>
          </div>
        </div>
      </section>

      <section className="blog-section padding-bottom">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="w-dyn-list">
            <div role="list" className="blog-list w-dyn-items">
              {VELORAS_BLOGS.map((post) => (
                <div key={post.slug} role="listitem" className="w-dyn-item">
                  <div className="single-blog">
                    <a
                      href={`/blogs/${post.slug}`}
                      className="blog-thumbnail-wrapper w-inline-block"
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectBlog(post.slug);
                      }}
                    >
                      <img
                        src={post.image}
                        loading="lazy"
                        alt={post.title}
                        className="blog-thumbnail"
                      />
                      <p className="blog-date">{post.date}</p>
                    </a>
                    <div className="blog-content-wrapper">
                      <div className="blog-title-wrapper">
                        <a
                          aria-label="Blog Title"
                          href={`/blogs/${post.slug}`}
                          className="blog-title"
                          onClick={(e) => {
                            e.preventDefault();
                            onSelectBlog(post.slug);
                          }}
                        >
                          {post.title}
                        </a>
                        <p className="blog-excerpt">{post.excerpt}</p>
                      </div>
                      <a
                        data-wf--button--variant="base"
                        href={`/blogs/${post.slug}`}
                        className="button w-inline-block"
                        onClick={(e) => {
                          e.preventDefault();
                          onSelectBlog(post.slug);
                        }}
                      >
                        <div className="button-content">
                          <p className="button-text">Read More</p>
                          <div className="button-icon-box">
                            <img
                              loading="lazy"
                              src={BLOG_ARROW_NORMAL}
                              alt=""
                              className="button-normal-icon"
                            />
                            <img
                              loading="lazy"
                              src={BLOG_ARROW_HOVER}
                              alt=""
                              className="button-hover-icon"
                            />
                          </div>
                        </div>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

interface BlogDetailPageProps {
  article: VelorasBlogArticle;
  onBackToBlogs: () => void;
}

export function BlogDetailPage({
  article,
  onBackToBlogs,
}: BlogDetailPageProps) {
  return (
    <section className="blog-details-section section-padding">
      <div className="w-layout-blockcontainer hero-container small w-container">
        <div className="section-content-wrapper">
          <div>
            <button
              type="button"
              className="veloras-detail-back"
              onClick={onBackToBlogs}
            >
              ← Back to All Insights
            </button>
          </div>
          <div className="hero-title-wrapper align-center blog">
            <h1 className="hero-title">{article.title}</h1>
            <div className="single-blog-date-wrapper">
              <img
                src={VELORAS_PAGE_ASSETS.clockIcon}
                loading="lazy"
                alt=""
              />
              <p className="single-blog-date">{article.date}</p>
            </div>
          </div>

          <img
            src={article.image}
            loading="lazy"
            alt={article.title}
            className="single-blog-thumbnail"
          />

          <div className="single-blog-content w-richtext">
            <p>{article.excerpt}</p>
            {article.sections.map((section, idx) => (
              <React.Fragment key={section.heading}>
                {idx === 0 ? (
                  <h2>{section.heading}</h2>
                ) : (
                  <h4>{section.heading}</h4>
                )}
                <p>{section.body}</p>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function LicensePage() {
  return (
    <>
      <section className="hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="hero-title-wrapper align-center">
            <h1 className="hero-title">License</h1>
            <p className="hero-subtitle license">
              All graphical assets in this template are licensed for personal
              and commercial use. If you&apos;d like to use a specific asset,
              please check the license below.
            </p>
          </div>
        </div>
      </section>

      <section className="license-section padding-bottom">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="section-content-wrapper">
            <div className="lisence-area">
              <div className="single-lisence-wrapper">
                <p className="license-title">Images</p>
                <div className="image-license">
                  <a
                    href="https://www.freepik.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="single-lisence w-inline-block"
                  >
                    <p className="license-text">freepik.com</p>
                  </a>
                  <a
                    href="https://unsplash.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="single-lisence w-inline-block"
                  >
                    <p className="license-text">unsplash.com</p>
                  </a>
                </div>
              </div>

              <div className="single-lisence-wrapper">
                <p className="license-title">Fonts</p>
                <div className="font-lisence">
                  <a
                    href="https://fonts.google.com/specimen/Mona+Sans"
                    target="_blank"
                    rel="noreferrer"
                    className="single-lisence w-inline-block"
                  >
                    <p className="license-text">Mona Sans</p>
                  </a>
                  <a
                    href="https://fonts.google.com/specimen/Montserrat"
                    target="_blank"
                    rel="noreferrer"
                    className="single-lisence w-inline-block"
                  >
                    <p className="license-text">Montserrat</p>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

interface CareersPageProps {
  onSelectCareer: (slug: string) => void;
}

export function CareersPage({ onSelectCareer }: CareersPageProps) {
  return (
    <>
      <section className="hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="hero-title-wrapper style-02">
            <h1 className="hero-title career">
              Where Careers Appreciate in Value
            </h1>
            <div className="hero-subtitle-wrapper">
              <p className="hero-subtitle">
                At Velora’s, we’re reimagining real estate for the neighborhoods
                of tomorrow. As the most followed real estate brand in the
                world, we give ambitious agents, creatives, strategists,
                analysts, and operators the platform, resources, and audience to
                grow.
              </p>
              <p className="hero-subtitle">
                If you’re ready to bring your talent to a team that moves
                differently, welcome home.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="career-section padding-bottom">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="section-content-wrapper">
            <h2 className="section-title">Current Openings</h2>
            <div className="w-dyn-list">
              <div role="list" className="career-list w-dyn-items">
                {VELORAS_CAREERS.map((role) => (
                  <div key={role.slug} role="listitem" className="w-dyn-item">
                    <a
                      href={`/career/${role.slug}`}
                      className="single-career w-inline-block"
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectCareer(role.slug);
                      }}
                    >
                      <div className="career-title-wrapper">
                        <p className="career-title">{role.title}</p>
                        <div className="career-location">
                          <img
                            src={VELORAS_PAGE_ASSETS.markerIcon}
                            loading="lazy"
                            alt=""
                          />
                          <p className="career-location-text">
                            {role.location}
                          </p>
                        </div>
                      </div>
                      <div className="career-icon-box">
                        <img
                          src={VELORAS_PAGE_ASSETS.careerArrowDark}
                          loading="lazy"
                          alt=""
                          className="career-arrow-icon"
                        />
                        <img
                          src={VELORAS_PAGE_ASSETS.careerArrowLight}
                          loading="lazy"
                          alt=""
                          className="career-arrow-icon hover"
                        />
                      </div>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

interface CareerDetailPageProps {
  career: VelorasCareerOpening;
  onApply: (roleTitle: string) => void;
  onBackToCareers: () => void;
}

export function CareerDetailPage({
  career,
  onApply,
  onBackToCareers,
}: CareerDetailPageProps) {
  return (
    <>
      <section className="hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div style={{ marginBottom: '20px' }}>
            <button
              type="button"
              className="veloras-detail-back"
              onClick={onBackToCareers}
            >
              ← Back to All Openings
            </button>
          </div>
          <div className="hero-title-wrapper align-center">
            <p className="hero-subtitle career">{career.location}</p>
            <h1 className="hero-title">{career.title}</h1>
            <div className="career-hero-button">
              <VelorasButton
                label="Apply Now"
                variant="style-02"
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onApply(career.title);
                }}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="carrer-hero-section padding-bottom">
        <div className="w-layout-blockcontainer hero-container small w-container">
          <div className="section-content-wrapper career">
            <div className="career-content w-richtext">
              <h2>About The Role</h2>
              <p>{career.summary}</p>

              <h4>Key Responsibilities</h4>
              <ul role="list">
                {career.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <h4>Requirements</h4>
              <ul role="list">
                {career.requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <h4>What We Offer</h4>
              <ul role="list">
                {career.benefits.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
