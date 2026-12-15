export default function Loading() {
  return (
    <div className="route-loading" role="status" aria-live="polite" aria-label="Loading">
      <div className="route-loading-card">
        <span className="route-loading-mark" aria-hidden="true">c</span>
        <div className="route-loading-brand">
          clearprep<span>.</span>
        </div>
        <div className="route-loading-track" aria-hidden="true">
          <span />
        </div>
      </div>
      <span className="route-loading-text">Getting things ready...</span>
    </div>
  );
}
