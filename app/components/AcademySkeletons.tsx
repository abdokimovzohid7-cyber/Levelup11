export function HomePageSkeleton() {
  return (
    <div className="sk-page-shell" aria-busy="true" aria-label="Sahifa yuklanmoqda">
      <div className="sk-header-bar">
        <span className="sk-box sk-logo" />
        <div className="sk-nav-row">
          <span className="sk-box sk-nav-link" />
          <span className="sk-box sk-nav-link" />
          <span className="sk-box sk-nav-link" />
          <span className="sk-box sk-nav-link" />
        </div>
        <span className="sk-box sk-cta-pill" />
      </div>

      <div className="sk-wrap">
        <div className="sk-hero-grid">
          <div className="sk-stack">
            <span className="sk-box sk-kicker" />
            <span className="sk-box sk-h1" />
            <span className="sk-box sk-h1-sub" />
            <span className="sk-box sk-line" />
            <span className="sk-box sk-line is-short" />
            <div className="sk-btn-row">
              <span className="sk-box sk-btn-lg" />
              <span className="sk-box sk-btn-md" />
            </div>
          </div>
          <span className="sk-box sk-hero-media" />
        </div>

        <div className="sk-cards-grid">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="sk-card">
              <span className="sk-box sk-card-thumb" />
              <span className="sk-box sk-card-title" />
              <span className="sk-box sk-line" />
              <span className="sk-box sk-line is-short" />
              <div className="sk-card-foot">
                <span className="sk-box sk-price" />
                <span className="sk-box sk-btn-sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="sk-profile-shell" aria-busy="true" aria-label="Profil yuklanmoqda">
      <div className="sk-kpi-grid">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="sk-kpi-card">
            <span className="sk-box sk-ring" />
            <div className="sk-stack-tight">
              <span className="sk-box sk-line is-short" />
              <span className="sk-box sk-card-title" />
            </div>
          </div>
        ))}
      </div>

      <div className="sk-profile-split">
        <div className="sk-card sk-profile-side">
          <span className="sk-box sk-avatar" />
          <span className="sk-box sk-card-title" />
          <span className="sk-box sk-line is-short" />
          <span className="sk-box sk-line" />
        </div>
        <div className="sk-card sk-profile-main">
          <div className="sk-tab-row">
            <span className="sk-box sk-tab" />
            <span className="sk-box sk-tab" />
            <span className="sk-box sk-tab" />
          </div>
          <span className="sk-box sk-field" />
          <span className="sk-box sk-field" />
          <span className="sk-box sk-field" />
        </div>
      </div>
    </div>
  );
}

export function CourseDetailSkeleton() {
  return (
    <div className="sk-page-shell" aria-busy="true" aria-label="Kurs yuklanmoqda">
      <div className="sk-wrap">
        <span className="sk-box sk-kicker" />
        <div className="sk-course-split">
          <div className="sk-stack">
            <span className="sk-box sk-video-box" />
            <span className="sk-box sk-h1-sub" />
            <span className="sk-box sk-line" />
            <span className="sk-box sk-line is-short" />
          </div>
          <div className="sk-card sk-stack-tight">
            <span className="sk-box sk-card-title" />
            {[0, 1, 2, 3, 4].map((idx) => (
              <span key={idx} className="sk-box sk-lesson-row" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <div className="sk-page-shell" aria-busy="true" aria-label="Tölov oynasi yuklanmoqda">
      <div className="sk-checkout-wrap">
        <span className="sk-box sk-card-title" />
        <div className="sk-tab-row">
          <span className="sk-box sk-tab" />
          <span className="sk-box sk-tab" />
        </div>
        <span className="sk-box sk-summary-box" />
        <div className="sk-methods-row">
          <span className="sk-box sk-method-box" />
          <span className="sk-box sk-method-box" />
        </div>
        <span className="sk-box sk-field" />
        <span className="sk-box sk-btn-lg" />
      </div>
    </div>
  );
}
