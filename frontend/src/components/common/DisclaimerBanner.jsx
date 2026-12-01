export default function DisclaimerBanner({ children }) {
  return (
    <div className="disclaimer-banner" role="note">
      <span aria-hidden="true">ⓘ</span>
      <div>
        <strong>Decision-support output only. </strong>
        {children ||
          'Flagged items are potential workflow anomalies requiring human review — not conclusions about theft, tampering, or misconduct.'}
      </div>
    </div>
  );
}
