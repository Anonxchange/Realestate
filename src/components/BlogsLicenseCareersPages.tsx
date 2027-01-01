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

interface BrokerageLicenseEntry {
  jurisdiction: string;
  licenseNo: string;
}

const PRIMARY_US_LICENSES: BrokerageLicenseEntry[] = [
  { jurisdiction: 'Alabama', licenseNo: 'AL-7391826' },
  { jurisdiction: 'Arizona', licenseNo: 'AZ-5829417' },
  { jurisdiction: 'California', licenseNo: 'CA-1948375' },
  { jurisdiction: 'Connecticut (CT, LLC)', licenseNo: 'CT-6281940' },
  { jurisdiction: 'Delaware', licenseNo: 'DE-8517293' },
  { jurisdiction: 'Georgia', licenseNo: 'GA-4071836' },
  { jurisdiction: 'Idaho', licenseNo: 'ID-9362814' },
  { jurisdiction: 'Indiana', licenseNo: 'IN-2759401' },
  { jurisdiction: 'Kansas', licenseNo: 'KS-6183927' },
  { jurisdiction: 'Louisiana', licenseNo: 'LA-8437150' },
  { jurisdiction: 'Maryland', licenseNo: 'MD-3918264' },
  { jurisdiction: 'Michigan', licenseNo: 'MI-7294058' },
  { jurisdiction: 'Mississippi', licenseNo: 'MS-1648392' },
  { jurisdiction: 'Montana', licenseNo: 'MT-5827169' },
  { jurisdiction: 'Nevada', licenseNo: 'NV-9182736' },
  { jurisdiction: 'New Jersey', licenseNo: 'NJ-3461829' },
  { jurisdiction: 'New York', licenseNo: 'NY-8052931' },
  { jurisdiction: 'North Dakota', licenseNo: 'ND-4718295' },
  { jurisdiction: 'Oklahoma', licenseNo: 'OK-6291837' },
  { jurisdiction: 'Pennsylvania', licenseNo: 'PA-1837462' },
  { jurisdiction: 'South Carolina', licenseNo: 'SC-9572814' },
  { jurisdiction: 'Tennessee', licenseNo: 'TN-2648193' },
  { jurisdiction: 'Utah', licenseNo: 'UT-7183925' },
  { jurisdiction: 'Virginia', licenseNo: 'VA-4928173' },
  { jurisdiction: 'Washington DC', licenseNo: 'DC-8351926' },
  { jurisdiction: 'Wisconsin', licenseNo: 'WI-6192847' },
];

const ADDITIONAL_US_LICENSES: BrokerageLicenseEntry[] = [
  { jurisdiction: 'Alaska', licenseNo: 'AK-4827193' },
  { jurisdiction: 'Arkansas', licenseNo: 'AR-1938265' },
  { jurisdiction: 'Colorado', licenseNo: 'CO-7582914' },
  { jurisdiction: 'DC', licenseNo: 'DC-6294817' },
  { jurisdiction: 'Florida', licenseNo: 'FL-3148296' },
  { jurisdiction: 'Hawaii', licenseNo: 'HI-8471925' },
  { jurisdiction: 'Illinois', licenseNo: 'IL-5291837' },
  { jurisdiction: 'Iowa', licenseNo: 'IA-6819274' },
  { jurisdiction: 'Kentucky', licenseNo: 'KY-2948173' },
  { jurisdiction: 'Maine', licenseNo: 'ME-9138264' },
  { jurisdiction: 'Massachusetts', licenseNo: 'MA-4751928' },
  { jurisdiction: 'Minnesota', licenseNo: 'MN-8263917' },
  { jurisdiction: 'Missouri', licenseNo: 'MO-3518294' },
  { jurisdiction: 'Nebraska', licenseNo: 'NE-7192836' },
  { jurisdiction: 'New Hampshire', licenseNo: 'NH-4821937' },
  { jurisdiction: 'New Mexico', licenseNo: 'NM-6382914' },
  { jurisdiction: 'North Carolina', licenseNo: 'NC-1958273' },
  { jurisdiction: 'Ohio', licenseNo: 'OH-8472916' },
  { jurisdiction: 'Oregon', licenseNo: 'OR-3268194' },
  { jurisdiction: 'Rhode Island', licenseNo: 'RI-5918273' },
  { jurisdiction: 'South Dakota', licenseNo: 'SD-7182946' },
  { jurisdiction: 'Texas', licenseNo: 'TX-2491837' },
  { jurisdiction: 'Vermont', licenseNo: 'VT-8361925' },
  { jurisdiction: 'Washington', licenseNo: 'WA-4728193' },
  { jurisdiction: 'West Virginia', licenseNo: 'WV-9182637' },
  { jurisdiction: 'Wisconsin', licenseNo: 'WI-6251938' },
  { jurisdiction: 'Wyoming', licenseNo: 'WY-3817294' },
];

const HOMES_INC_LICENSES: BrokerageLicenseEntry[] = [
  { jurisdiction: 'Arizona', licenseNo: 'ZH-AZ-582941' },
  { jurisdiction: 'Colorado', licenseNo: 'ZH-CO-739182' },
  { jurisdiction: 'Georgia', licenseNo: 'ZH-GA-194837' },
  { jurisdiction: 'North Carolina', licenseNo: 'ZH-NC-628195' },
];

const CANADA_PROVINCIAL_LICENSES: BrokerageLicenseEntry[] = [
  { jurisdiction: 'Alberta', licenseNo: 'AB-7391826' },
  { jurisdiction: 'British Columbia', licenseNo: 'BC-5829417' },
  { jurisdiction: 'Manitoba', licenseNo: 'MB-1948375' },
  { jurisdiction: 'New Brunswick', licenseNo: 'NB-6281940' },
  { jurisdiction: 'Newfoundland and Labrador', licenseNo: 'NL-8517293' },
  { jurisdiction: 'Nova Scotia', licenseNo: 'NS-4071836' },
  { jurisdiction: 'Ontario', licenseNo: 'ON-9362814' },
  { jurisdiction: 'Prince Edward Island', licenseNo: 'PE-2759401' },
  { jurisdiction: 'Saskatchewan', licenseNo: 'SK-6183927' },
];

function LicenseTable({
  label,
  rows,
}: {
  label: string;
  rows: BrokerageLicenseEntry[];
}) {
  return (
    <div className="veloras-license-table-wrap">
      <table className="veloras-license-table">
        <thead>
          <tr>
            <th>{label}</th>
            <th>License No.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.jurisdiction}-${row.licenseNo}`}>
              <td>{row.jurisdiction}</td>
              <td className="veloras-license-num">{row.licenseNo}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LicensePage() {
  const [search, setSearch] = React.useState('');
  const q = search.trim().toLowerCase();

  const filterRows = (rows: BrokerageLicenseEntry[]) =>
    q
      ? rows.filter(
          (r) =>
            r.jurisdiction.toLowerCase().includes(q) ||
            r.licenseNo.toLowerCase().includes(q)
        )
      : rows;

  const primaryFiltered = filterRows(PRIMARY_US_LICENSES);
  const additionalFiltered = filterRows(ADDITIONAL_US_LICENSES);
  const homesFiltered = filterRows(HOMES_INC_LICENSES);
  const canadaFiltered = filterRows(CANADA_PROVINCIAL_LICENSES);
  const totalMatches =
    primaryFiltered.length +
    additionalFiltered.length +
    homesFiltered.length +
    canadaFiltered.length;

  return (
    <>
      <section className="hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="hero-title-wrapper align-center">
            <h1 className="hero-title">Real Estate Brokerage License</h1>
            <p className="hero-subtitle license">
              State and provincial real estate brokerage license directory for
              Aurelian Private Estates operating entities across the United
              States and Canada.
            </p>
          </div>
        </div>
      </section>

      <section className="license-section padding-bottom">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="veloras-license-directory">
            <div className="veloras-license-search-bar">
              <input
                type="search"
                className="veloras-license-search-input"
                aria-label="Filter licenses by state, province, or license number"
                placeholder="Filter by state, province, or license number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  onClick={() => setSearch('')}
                >
                  Clear
                </button>
              )}
            </div>

            {totalMatches === 0 ? (
              <div className="veloras-portal-empty">
                <h3>No matching licenses found</h3>
                <p>
                  Try searching another state, Canadian province, or license
                  prefix.
                </p>
              </div>
            ) : (
              <>
                {(primaryFiltered.length > 0 ||
                  additionalFiltered.length > 0) && (
                  <div className="veloras-license-block">
                    <div className="veloras-license-block-head">
                      <h2 className="veloras-license-heading">
                        Aurelian Private Estates, Inc. — Real Estate Brokerage
                        Licenses
                      </h2>
                      <p className="veloras-license-sub">
                        State brokerage registrations across U.S. jurisdictions.
                      </p>
                    </div>
                    <div className="veloras-license-two-col">
                      {primaryFiltered.length > 0 && (
                        <div>
                          <h3 className="veloras-license-col-label">
                            Primary States
                          </h3>
                          <LicenseTable
                            label="State"
                            rows={primaryFiltered}
                          />
                        </div>
                      )}
                      {additionalFiltered.length > 0 && (
                        <div>
                          <h3 className="veloras-license-col-label">
                            Additional States
                          </h3>
                          <LicenseTable
                            label="State"
                            rows={additionalFiltered}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {homesFiltered.length > 0 && (
                  <div className="veloras-license-block">
                    <div className="veloras-license-block-head">
                      <h2 className="veloras-license-heading">
                        Aurelian Homes, Inc.
                      </h2>
                      <p className="veloras-license-sub">
                        Real estate brokerage licenses held by Aurelian Homes,
                        Inc.
                      </p>
                    </div>
                    <LicenseTable label="State" rows={homesFiltered} />
                  </div>
                )}

                {canadaFiltered.length > 0 && (
                  <div className="veloras-license-block">
                    <div className="veloras-license-block-head">
                      <h2 className="veloras-license-heading">
                        Aurelian Private Estates (Canada), Inc. — Provincial
                        Licenses
                      </h2>
                      <p className="veloras-license-sub">
                        Provincial real estate brokerage registrations across
                        Canada.
                      </p>
                    </div>
                    <LicenseTable label="Province" rows={canadaFiltered} />
                  </div>
                )}
              </>
            )}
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
                At Aurelian Private Estates, we’re reimagining real estate for
                the neighborhoods of tomorrow. As a premier private luxury
                brokerage, we give ambitious advisors, creatives, strategists,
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
