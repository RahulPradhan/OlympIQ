import { useEffect, useState } from 'react';

let razorpayScriptPromise = null;

function loadRazorpayCheckoutScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser environment required.'));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.Razorpay));
        existing.addEventListener('error', () => reject(new Error('Could not load Razorpay Checkout script.')));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(window.Razorpay);
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error('Could not load Razorpay Checkout. Check your internet connection and try again.'));
      };
      document.head.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

export function formatShortDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function PlanFeatureIcon({ name, size = 18 }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true'
  };
  switch (name) {
    case 'crown':
      return <svg {...props}><path d="m3 18 2-10 4.5 4L12 5l2.5 7L19 8l2 10Z" /><path d="M5 21h14" /></svg>;
    case 'bolt':
      return <svg {...props}><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>;
    case 'book':
      return <svg {...props}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></svg>;
    case 'bulb':
      return <svg {...props}><path d="M9 18h6" /><path d="M10 22h4" /><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" /></svg>;
    case 'chart':
      return <svg {...props}><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" /></svg>;
    case 'shield':
      return <svg {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg>;
    default:
      return <svg {...props}><path d="m12 3 2.4 5.2 5.6.8-4 4 1 5.6L12 16l-5 2.6 1-5.6-4-4 5.6-.8L12 3Z" /></svg>;
  }
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function MembershipSummaryCard({
  subscription,
  availablePremiumTests = [],
  onOpenPlans,
  onOpenHistory,
  onStartPremiumTest
}) {
  const isPremium = Boolean(subscription?.isPremium);
  const status = subscription?.status || 'free';
  const isExpired = status === 'expired';
  const isRevoked = status === 'revoked';
  const remainingDays = Number(subscription?.remainingDays ?? 0);
  const expiringSoon = isPremium && remainingDays <= 5;

  return (
    <section className={`membership-card ${isPremium ? 'is-premium' : 'is-free'}`} aria-label="Premium Membership Status">
      <div className="membership-head">
        <div>
          <div className="eyebrow">OLYMPIQ MEMBERSHIP</div>
          <div className="membership-title-row">
            <h2>{subscription?.planName || 'Free Plan'}</h2>
            <span className={`membership-badge ${isPremium ? 'premium' : isExpired ? 'expired' : isRevoked ? 'revoked' : 'free'}`}>
              {isPremium ? 'PREMIUM ACTIVE' : isExpired ? 'EXPIRED' : isRevoked ? 'REVOKED' : 'FREE PLAN'}
            </span>
          </div>
          <p className="muted small">
            {isPremium
              ? `All Premium Olympiad Mock Tests, detailed analytics, and full exam history unlocked.`
              : isExpired
                ? `Your previous exam history and scores are safely preserved. Renew to unlock Premium Mock Tests again.`
                : `Upgrade to unlock full Olympiad mock tests, detailed step-by-step explanations, and performance analytics.`}
          </p>
        </div>
        <div className="membership-actions">
          <button type="button" className="primary" onClick={onOpenPlans}>
            {isPremium ? 'Manage / Renew Plan' : isExpired ? 'Renew Premium' : 'Upgrade Plan'}
          </button>
          <button type="button" className="secondary" onClick={onOpenHistory}>
            Payment History
          </button>
        </div>
      </div>

      {(isExpired || expiringSoon) && (
        <div className={`membership-alert ${isExpired ? 'expired' : 'warning'}`} role="status">
          <span>
            {isExpired
              ? `Your ${subscription?.expiredPlanName || 'Premium'} subscription expired on ${formatShortDate(subscription?.expiryDate)}. Renew now to regain access to ${availablePremiumTests.length} Premium Mock Tests.`
              : `Renewal reminder: your Premium membership expires in ${remainingDays} ${remainingDays === 1 ? 'day' : 'days'} (${formatShortDate(subscription?.expiryDate)}).`}
          </span>
          <button type="button" className="action-outline-accent" onClick={onOpenPlans}>
            Renew Now →
          </button>
        </div>
      )}

      <div className="membership-metrics">
        <div className="membership-metric">
          <span>Status</span>
          <strong>{isPremium ? 'Premium' : 'Free'}</strong>
        </div>
        <div className="membership-metric">
          <span>Current Plan</span>
          <strong>{subscription?.planName || 'Free Plan'}</strong>
        </div>
        <div className="membership-metric">
          <span>Start Date</span>
          <strong>{subscription?.startDate ? formatShortDate(subscription.startDate) : '—'}</strong>
        </div>
        <div className="membership-metric">
          <span>Expiry Date</span>
          <strong>{subscription?.expiryDate ? formatShortDate(subscription.expiryDate) : 'No expiry'}</strong>
        </div>
        <div className="membership-metric">
          <span>Remaining Days</span>
          <strong>{isPremium ? `${remainingDays} days` : '0 days'}</strong>
        </div>
        <div className="membership-metric">
          <span>Premium Tests</span>
          <strong>{availablePremiumTests.length} available</strong>
        </div>
      </div>

      {availablePremiumTests.length > 0 && (
        <div className="membership-premium-tests">
          <div className="membership-tests-label">
            <span>Included Premium Mock Tests</span>
            <small>{isPremium ? 'Unlocked for your account' : 'Upgrade required to attempt'}</small>
          </div>
          <div className="membership-test-chips">
            {availablePremiumTests.slice(0, 6).map(test => (
              <button
                key={test.testId}
                type="button"
                className={`premium-test-chip ${isPremium ? 'unlocked' : 'locked'}`}
                onClick={() => (isPremium ? onStartPremiumTest?.(test) : onOpenPlans())}
              >
                <span>{isPremium ? '✦' : '🔒'}</span>
                <span>{test.testName || `${test.subject} (Class ${test.classNumber})`}</span>
                <small>Class {test.classNumber} · {test.totalQuestions}Q</small>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function PremiumUpgradeGate({
  test,
  subscription,
  isAuthenticated,
  onUpgrade,
  onLogin,
  onBack,
  footerNode = null
}) {
  const isExpired = subscription?.status === 'expired';
  return (
    <section className="content premium-gate" aria-label="Premium Test Locked">
      <button type="button" className="back" onClick={onBack}>← Back</button>
      <div className="premium-gate-card">
        <div className="premium-gate-icon" aria-hidden="true">✦</div>
        <div className="eyebrow">PREMIUM OLYMPIAD ACCESS</div>
        <h1>{test?.testName || `${test?.subject || 'Olympiad'} Premium Mock Test`}</h1>
        <p className="muted">
          {!isAuthenticated
            ? 'This mock test is exclusive to OlympIQ Premium members. Sign in and choose Monthly or Yearly Premium to unlock access.'
            : isExpired
              ? `Your Premium plan expired on ${formatShortDate(subscription?.expiryDate)}. Renew your membership to unlock this test while keeping all past results intact.`
              : 'Activate an OlympIQ Premium plan to unlock this test, full answer explanations, and detailed Olympiad analytics.'}
        </p>

        {test && (
          <div className="premium-gate-meta">
            <div><span>Class</span><strong>Class {test.classNumber}</strong></div>
            <div><span>Subject</span><strong>{test.subject}</strong></div>
            <div><span>Olympiad</span><strong>{test.olympiad || 'Olympiad Mock'}</strong></div>
            <div><span>Duration</span><strong>{test.durationMinutes || 5} mins · {test.totalQuestions || 0} Qs</strong></div>
          </div>
        )}

        <ul className="premium-gate-benefits">
          <li>Access all published Premium Olympiad Mock Tests across subjects</li>
          <li>Detailed step-by-step explanations and solution insights</li>
          <li>Full Exam History, Retake tracking, and Analytics dashboard</li>
        </ul>

        <div className="premium-gate-actions">
          {isAuthenticated ? (
            <button type="button" className="primary" onClick={onUpgrade}>
              {isExpired ? 'Renew Premium Membership →' : 'View Subscription Plans →'}
            </button>
          ) : (
            <button type="button" className="primary" onClick={onLogin}>
              Login / Register to Upgrade →
            </button>
          )}
          <button type="button" className="secondary" onClick={onBack}>
            Choose a Free Mock Test
          </button>
        </div>
      </div>
      {footerNode}
    </section>
  );
}

export function SubscriptionPlansPage({
  request,
  student,
  subscription,
  plans = [],
  onRequireAuth,
  onRefreshSubscription,
  onOpenPaymentHistory,
  onBack,
  footerNode = null
}) {
  const [livePlans, setLivePlans] = useState(plans);
  const [gatewayConfig, setGatewayConfig] = useState({ configured: false, provider: 'razorpay' });
  const [loading, setLoading] = useState(true);
  const [paymentStage, setPaymentStage] = useState('idle'); // idle | creating | checkout | verifying | pending | success | failed
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [activeOrderId, setActiveOrderId] = useState('');
  const [paymentDetail, setPaymentDetail] = useState(null);
  const [error, setError] = useState('');
  const [checkingPending, setCheckingPending] = useState(false);

  async function fetchPlansData() {
    setLoading(true);
    setError('');
    try {
      const data = await request('/plans');
      setLivePlans(data.plans || []);
      setGatewayConfig(data.paymentGateway || { configured: false, provider: 'razorpay' });
    } catch (err) {
      setError(err.message || 'Could not load subscription plans.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPlansData();
  }, [student?.id]);

  async function startCheckout(plan) {
    if (!student) {
      onRequireAuth?.(plan);
      return;
    }
    if (!(Number(plan.priceInr) > 0)) return;
    setSelectedPlan(plan);
    setError('');
    setPaymentDetail(null);
    setPaymentStage('creating');

    try {
      const orderPayload = await request('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: plan.planId })
      });
      setActiveOrderId(orderPayload.order.id);
      const RazorpayCtor = await loadRazorpayCheckoutScript();
      setPaymentStage('checkout');

      const rzp = new RazorpayCtor({
        key: orderPayload.keyId,
        amount: orderPayload.order.amount,
        currency: orderPayload.order.currency || 'INR',
        name: 'OlympIQ',
        description: `${plan.planName} (${plan.durationDays} days)`,
        order_id: orderPayload.order.id,
        prefill: orderPayload.prefill || {},
        theme: { color: '#14b8a6' },
        modal: {
          ondismiss: () => {
            setPaymentStage(current => (current === 'checkout' ? 'idle' : current));
          }
        },
        handler: async response => {
          setPaymentStage('verifying');
          setError('');
          try {
            const verifyResult = await request('/payments/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature
              })
            });
            setPaymentDetail(verifyResult.payment || null);
            if (verifyResult.status === 'active') {
              setPaymentStage('success');
              await onRefreshSubscription?.();
            } else if (verifyResult.status === 'pending') {
              setPaymentStage('pending');
            } else {
              setPaymentStage('failed');
              setError(verifyResult.error || 'Payment verification was unsuccessful.');
            }
          } catch (verifyErr) {
            setPaymentStage('failed');
            setError(verifyErr.message || 'Could not verify your payment.');
          }
        }
      });

      rzp.on('payment.failed', failureResp => {
        setPaymentStage('failed');
        setError(failureResp?.error?.description || 'Payment failed or was declined by the bank.');
      });

      rzp.open();
    } catch (err) {
      setPaymentStage(err.code === 'PAYMENT_NOT_CONFIGURED' ? 'failed' : 'idle');
      setError(err.message || 'Could not start checkout.');
    }
  }

  async function refreshPendingStatus() {
    if (!activeOrderId || checkingPending) return;
    setCheckingPending(true);
    setError('');
    try {
      const data = await request(`/payments/status/${encodeURIComponent(activeOrderId)}`);
      setPaymentDetail(data.payment || null);
      const status = String(data.payment?.paymentStatus || '').toLowerCase();
      if (status === 'captured') {
        setPaymentStage('success');
        await onRefreshSubscription?.();
      } else if (status === 'failed') {
        setPaymentStage('failed');
        setError(data.payment?.failureReason || 'Payment failed.');
      }
    } catch (err) {
      setError(err.message || 'Could not check payment status.');
    } finally {
      setCheckingPending(false);
    }
  }

  const isPremium = Boolean(subscription?.isPremium);
  const currentPlanId = subscription?.planId || 'plan-free';

  return (
    <section className="content plans-page" aria-label="OlympIQ Subscription Plans">
      <div className="plans-topbar">
        <button type="button" className="back" onClick={onBack}>← Back to Dashboard</button>
        {student && (
          <button type="button" className="secondary" onClick={onOpenPaymentHistory}>
            Payment History
          </button>
        )}
      </div>

      <div className="plans-hero plans-hero-card">
        <div className="plans-hero-badge">
          <PlanFeatureIcon name="crown" size={15} />
          <span>OLYMPIQ PREMIUM</span>
        </div>
        <h1>Unlock Complete Olympiad Preparation</h1>
        <p className="muted">
          Practice with full-length Premium Olympiad Mock Tests, step-by-step explanations, chapter analytics, and complete exam history.
        </p>
        {student && subscription && (
          <div className={`plans-current-banner ${isPremium ? 'premium' : subscription.status === 'expired' ? 'expired' : 'free'}`}>
            <span className="plans-banner-lead">
              <span className="plans-banner-ico"><PlanFeatureIcon name={isPremium ? 'crown' : 'shield'} size={16} /></span>
              <strong>
                Current Status: {isPremium ? `${subscription.planName} (Active)` : subscription.status === 'expired' ? 'Expired Membership' : 'Free Plan'}
              </strong>
            </span>
            <span>
              {isPremium
                ? `Valid until ${formatShortDate(subscription.expiryDate)} · ${subscription.remainingDays} days remaining`
                : subscription.status === 'expired'
                  ? `Expired on ${formatShortDate(subscription.expiryDate)} · Past results remain saved`
                  : 'Upgrade anytime via secure Razorpay checkout'}
            </span>
          </div>
        )}
      </div>

      {paymentStage !== 'idle' && (
        <div className={`payment-status-panel status-${paymentStage}`} role="status" aria-live="polite">
          {(paymentStage === 'creating' || paymentStage === 'checkout' || paymentStage === 'verifying') && (
            <>
              <span className="loading-spinner" aria-hidden="true" />
              <div>
                <h3>
                  {paymentStage === 'creating' && 'Creating secure payment order…'}
                  {paymentStage === 'checkout' && 'Complete payment in Razorpay Checkout'}
                  {paymentStage === 'verifying' && 'Verifying payment signature with server…'}
                </h3>
                <p className="muted small">
                  {selectedPlan ? `${selectedPlan.planName} · ₹${selectedPlan.priceInr}` : ''}
                  {activeOrderId ? ` · Order ${activeOrderId}` : ''}
                </p>
              </div>
            </>
          )}

          {paymentStage === 'pending' && (
            <div className="payment-status-body">
              <div>
                <div className="eyebrow">PENDING VERIFICATION</div>
                <h3>Awaiting final bank confirmation</h3>
                <p className="muted small">
                  Your payment is authorized with Razorpay and will activate automatically once webhook confirmation arrives.
                  {paymentDetail?.providerPaymentId ? ` Payment ID: ${paymentDetail.providerPaymentId}.` : ''}
                </p>
              </div>
              <div className="payment-status-actions">
                <button type="button" className="primary" disabled={checkingPending} onClick={refreshPendingStatus}>
                  {checkingPending ? 'Checking…' : 'Check Verification Status'}
                </button>
                <button type="button" className="secondary" onClick={() => setPaymentStage('idle')}>Close</button>
              </div>
            </div>
          )}

          {paymentStage === 'success' && (
            <div className="payment-status-body">
              <div>
                <div className="eyebrow">PAYMENT VERIFIED</div>
                <h3>Welcome to {selectedPlan?.planName || 'OlympIQ Premium'}!</h3>
                <p className="muted small">
                  Transaction ID: {paymentDetail?.providerPaymentId || 'Verified'} · Valid until {formatShortDate(subscription?.expiryDate)}
                </p>
              </div>
              <div className="payment-status-actions">
                <button type="button" className="primary" onClick={onBack}>Explore Premium Mock Tests →</button>
              </div>
            </div>
          )}

          {paymentStage === 'failed' && (
            <div className="payment-status-body">
              <div>
                <div className="eyebrow">PAYMENT NOT COMPLETED</div>
                <h3>Payment verification did not complete</h3>
                <p className="muted small">{error || 'No subscription was activated. If any amount was debited, it will be refunded automatically by the bank or visible in Payment History.'}</p>
              </div>
              <div className="payment-status-actions">
                {selectedPlan && (
                  <button type="button" className="primary" onClick={() => startCheckout(selectedPlan)}>
                    Try Again
                  </button>
                )}
                <button type="button" className="secondary" onClick={() => { setPaymentStage('idle'); setError(''); }}>
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && paymentStage === 'idle' && (
        <div className="global-error">
          {error}
          <button type="button" onClick={() => setError('')}>×</button>
        </div>
      )}

      {!gatewayConfig.configured && (
        <div className="membership-alert warning">
          <span>
            Payment gateway keys (`RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`) are not configured in this server environment yet. Plans are shown with live pricing, and real checkout becomes active once Razorpay credentials are configured.
          </span>
        </div>
      )}

      {loading ? (
        <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading subscription plans…</span></div>
      ) : (
        <div className="plans-grid">
          {livePlans.map((plan, idx) => {
            const isFreePlan = Number(plan.priceInr) <= 0;
            const isCurrent = student && (
              (isFreePlan && !isPremium) ||
              (!isFreePlan && isPremium && currentPlanId === plan.planId)
            );
            const isPopular = plan.planId === 'plan-yearly-premium' || Number(plan.durationDays) >= 365;
            const toneClass = isFreePlan ? 'plan-tone-sky' : isPopular ? 'plan-tone-amber' : idx % 2 === 1 ? 'plan-tone-violet' : 'plan-tone-teal';
            const tierIconName = isFreePlan ? 'book' : isPopular ? 'crown' : 'bolt';
            return (
              <article key={plan.planId} className={`plan-card ${toneClass} ${isPopular ? 'is-popular' : ''} ${isCurrent ? 'is-current' : ''}`}>
                <div className="plan-card-head">
                  <div className="plan-card-top-row">
                    <span className="plan-tier-icon"><PlanFeatureIcon name={tierIconName} size={20} /></span>
                    <div className="plan-card-pills">
                      {isFreePlan && !isCurrent && <span className="plan-pill starter">FREE STARTER</span>}
                      {isPopular && <span className="plan-pill">★ BEST VALUE</span>}
                      {isCurrent && <span className="plan-pill current">✓ CURRENT PLAN</span>}
                    </div>
                  </div>
                  <h2>{plan.planName}</h2>
                  <p className="muted small">{plan.description}</p>
                </div>

                <div className="plan-price">
                  <strong>{isFreePlan ? 'Free' : `₹${plan.priceInr}`}</strong>
                  <span>{isFreePlan ? 'Forever' : `for ${plan.durationDays} days`}</span>
                </div>

                <ul className="plan-features">
                  {(plan.features || []).map((feature, fIdx) => (
                    <li key={fIdx}><span className="plan-check-badge">✓</span><span>{feature}</span></li>
                  ))}
                </ul>

                <div className="plan-card-footer">
                  {isFreePlan ? (
                    <button type="button" className="secondary full" disabled={isCurrent} onClick={onBack}>
                      {isCurrent ? 'Active Base Plan' : 'Continue with Free'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="primary full plan-subscribe-btn"
                      disabled={paymentStage === 'creating' || paymentStage === 'verifying'}
                      onClick={() => startCheckout(plan)}
                    >
                      {!student
                        ? `Login to Subscribe · ₹${plan.priceInr}`
                        : isCurrent
                          ? `Extend ${plan.planName} · ₹${plan.priceInr}`
                          : `Subscribe · ₹${plan.priceInr}`}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="premium-benefits-strip">
        <div className="premium-benefits-head">
          <span className="plans-benefits-badge"><PlanFeatureIcon name="shield" size={16} /></span>
          <div>
            <h3>Why students choose OlympIQ Premium</h3>
            <p className="muted small">Built for young learners in Classes 1–12 with secure server-verified payments and zero automatic surprise renewals.</p>
          </div>
        </div>
        <div className="premium-benefits-grid">
          <div className="benefit-card tone-blue">
            <span className="benefit-icon"><PlanFeatureIcon name="crown" size={18} /></span>
            <strong>Full Olympiad Mock Bank</strong>
            <span>Attempt every Premium Olympiad test across subjects and classes.</span>
          </div>
          <div className="benefit-card tone-teal">
            <span className="benefit-icon"><PlanFeatureIcon name="bulb" size={18} /></span>
            <strong>Rich Explanations</strong>
            <span>Understand every concept clearly after submission.</span>
          </div>
          <div className="benefit-card tone-purple">
            <span className="benefit-icon"><PlanFeatureIcon name="chart" size={18} /></span>
            <strong>Performance Insights</strong>
            <span>Track accuracy, speed, subject mastery, and long-term history.</span>
          </div>
        </div>
      </div>
      {footerNode}
    </section>
  );
}

export function PaymentHistoryModal({ open, request, onClose }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError('');
    request('/payments/history')
      .then(data => setPayments(data.payments || []))
      .catch(err => setError(err.message || 'Could not load payment history.'))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="payment-history-title" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">BILLING &amp; TRANSACTIONS</div>
            <h2 id="payment-history-title">Payment History</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close payment history">×</button>
        </div>

        {loading ? (
          <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading transactions…</span></div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : payments.length === 0 ? (
          <div className="empty">No payment transactions recorded on your account yet.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Order / Transaction ID</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.paymentId}>
                    <td><strong>{p.planName || p.planId}</strong></td>
                    <td>₹{p.amountInr}</td>
                    <td><span className={`status-pill status-${p.paymentStatus}`}>{p.paymentStatus}</span></td>
                    <td className="mono small">
                      <div>Order: {p.providerOrderId}</div>
                      {p.providerPaymentId && <div>Txn: {p.providerPaymentId}</div>}
                      {p.refundStatus && <div>Refund: {p.refundStatus}</div>}
                      {p.failureReason && <div className="muted">{p.failureReason}</div>}
                    </td>
                    <td>
                      <div>{formatDateTime(p.createdAt)}</div>
                      {p.verifiedAt && <small className="muted">Verified: {formatDateTime(p.verifiedAt)}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSubscriptionModal({ open, request, onClose, onDataUpdated }) {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem('examly_admin_key') || '');
  const [authorized, setAuthorized] = useState(false);
  const [tab, setTab] = useState('plans'); // plans | tests | subscribers | payments | audit
  const [overview, setOverview] = useState({ plans: [], tests: [], subscribers: [], users: [], payments: [], auditLogs: [], counts: {} });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Filters
  const [subFilterStatus, setSubFilterStatus] = useState('all');
  const [subSearch, setSubSearch] = useState('');
  const [payFilterStatus, setPayFilterStatus] = useState('all');
  const [paySearch, setPaySearch] = useState('');

  // Create / edit plan state
  const [editingPlanId, setEditingPlanId] = useState('');
  const [planForm, setPlanForm] = useState({ planId: '', planName: '', priceInr: 99, durationDays: 30, description: '', featuresText: '', activeStatus: true });

  // Complimentary grant state
  const [grantForm, setGrantForm] = useState({ userId: '', planId: 'plan-monthly-premium', durationDays: 30, reason: '' });

  function adminHeaders(keyOverride) {
    const key = keyOverride !== undefined ? keyOverride : adminKey;
    const token = sessionStorage.getItem('examly_admin_token') || '';
    return {
      ...(key ? { 'x-admin-key': key } : {}),
      ...(token ? { 'x-admin-token': token } : {})
    };
  }

  async function loadOverview(keyOverride) {
    setLoading(true);
    setError('');
    try {
      const data = await request('/admin/overview', { headers: adminHeaders(keyOverride) });
      setOverview(data);
      setAuthorized(true);
      sessionStorage.setItem('examly_admin_key', keyOverride !== undefined ? keyOverride : adminKey);
      if (data.users?.length && !grantForm.userId) {
        setGrantForm(prev => ({ ...prev, userId: data.users[0].userId }));
      }
    } catch (err) {
      setAuthorized(false);
      setError(err.message || 'Administrator passcode rejected.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    setNotice('');
    setError('');
    if (adminKey) {
      loadOverview(adminKey);
    }
  }, [open]);

  if (!open) return null;

  async function handleUnlock(e) {
    e.preventDefault();
    await loadOverview(adminKey);
  }

  function startEditPlan(plan) {
    setEditingPlanId(plan.planId);
    setPlanForm({
      planId: plan.planId,
      planName: plan.planName,
      priceInr: plan.priceInr,
      durationDays: plan.durationDays,
      description: plan.description || '',
      featuresText: (plan.features || []).join('\n'),
      activeStatus: Boolean(plan.activeStatus)
    });
  }

  function resetPlanForm() {
    setEditingPlanId('');
    setPlanForm({ planId: '', planName: '', priceInr: 199, durationDays: 90, description: '', featuresText: '', activeStatus: true });
  }

  async function savePlan(e) {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const payload = {
        planId: planForm.planId,
        planName: planForm.planName,
        priceInr: Number(planForm.priceInr),
        durationDays: Number(planForm.durationDays),
        description: planForm.description,
        features: planForm.featuresText.split(/\r?\n/).map(s => s.trim()).filter(Boolean),
        activeStatus: planForm.activeStatus
      };
      if (editingPlanId) {
        await request(`/admin/plans/${encodeURIComponent(editingPlanId)}`, {
          method: 'PUT',
          headers: adminHeaders(),
          body: JSON.stringify(payload)
        });
        setNotice(`Updated plan "${payload.planName}".`);
      } else {
        await request('/admin/plans', {
          method: 'POST',
          headers: adminHeaders(),
          body: JSON.stringify(payload)
        });
        setNotice(`Created plan "${payload.planName}".`);
      }
      resetPlanForm();
      await loadOverview();
      onDataUpdated?.();
    } catch (err) {
      setError(err.message || 'Could not save plan.');
    } finally {
      setBusy(false);
    }
  }

  async function togglePlanActive(plan) {
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/admin/plans/${encodeURIComponent(plan.planId)}`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({ activeStatus: !plan.activeStatus })
      });
      setNotice(`${plan.planName} is now ${plan.activeStatus ? 'disabled' : 'enabled'}.`);
      await loadOverview();
      onDataUpdated?.();
    } catch (err) {
      setError(err.message || 'Could not update plan status.');
    } finally {
      setBusy(false);
    }
  }

  async function updateTest(test, patch) {
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/admin/test-access/${encodeURIComponent(test.testId)}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify(patch)
      });
      setNotice(`Updated access for ${test.testName}.`);
      await loadOverview();
      onDataUpdated?.();
    } catch (err) {
      setError(err.message || 'Could not update mock test access.');
    } finally {
      setBusy(false);
    }
  }

  async function grantAccess(e) {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await request('/admin/subscriptions/grant', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify(grantForm)
      });
      setNotice('Granted complimentary subscription access.');
      setGrantForm(prev => ({ ...prev, reason: '' }));
      await loadOverview();
      onDataUpdated?.();
    } catch (err) {
      setError(err.message || 'Could not grant subscription.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(sub) {
    const reason = window.prompt(`Enter audit reason to revoke ${sub.userName || sub.userId}'s subscription:`, 'Revoked by administrator');
    if (reason === null) return;
    if (!reason.trim()) {
      setError('A reason is required to revoke access.');
      return;
    }
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/admin/subscriptions/${encodeURIComponent(sub.subscriptionId)}/revoke`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ reason: reason.trim() })
      });
      setNotice('Subscription revoked and audit logged.');
      await loadOverview();
      onDataUpdated?.();
    } catch (err) {
      setError(err.message || 'Could not revoke subscription.');
    } finally {
      setBusy(false);
    }
  }

  const filteredSubscribers = (overview.subscribers || []).filter(sub => {
    if (subFilterStatus !== 'all' && sub.status !== subFilterStatus) return false;
    if (!subSearch.trim()) return true;
    const q = subSearch.trim().toLowerCase();
    return [sub.subscriptionId, sub.userId, sub.userName, sub.userEmail, sub.planName, sub.paymentReference]
      .some(v => String(v || '').toLowerCase().includes(q));
  });

  const filteredPayments = (overview.payments || []).filter(pay => {
    if (payFilterStatus !== 'all' && pay.paymentStatus !== payFilterStatus) return false;
    if (!paySearch.trim()) return true;
    const q = paySearch.trim().toLowerCase();
    return [pay.paymentId, pay.userId, pay.userName, pay.userEmail, pay.providerOrderId, pay.providerPaymentId, pay.refundStatus]
      .some(v => String(v || '').toLowerCase().includes(q));
  });

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="admin-sub-title" onClick={onClose}>
      <div className="modal-card modal-xl" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">ADMINISTRATOR CONTROL</div>
            <h2 id="admin-sub-title">Subscription &amp; Test Access Manager</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close admin panel">×</button>
        </div>

        {!authorized ? (
          <form className="admin-key-form" onSubmit={handleUnlock}>
            <p className="muted small">
              Server-enforced `ADMIN_KEY` authentication is required to manage subscription plans, Premium mock tests, subscribers, and payment logs.
            </p>
            <label>
              Administrator Passcode (`ADMIN_KEY`)
              <input
                type="password"
                value={adminKey}
                onChange={e => setAdminKey(e.target.value)}
                placeholder="Enter server ADMIN_KEY"
                required
              />
            </label>
            {error && <div className="error">{error}</div>}
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="primary" disabled={loading}>
                {loading ? 'Verifying…' : 'Unlock Admin Panel'}
              </button>
            </div>
          </form>
        ) : (
          <div className="admin-sub-body">
            <div className="admin-kpi-strip">
              <div><span>Active Subs</span><strong>{overview.counts?.activeSubscribers ?? 0}</strong></div>
              <div><span>Expired Subs</span><strong>{overview.counts?.expiredSubscribers ?? 0}</strong></div>
              <div><span>Captured Payments</span><strong>{overview.counts?.capturedPayments ?? 0}</strong></div>
              <div><span>Failed Payments</span><strong>{overview.counts?.failedPayments ?? 0}</strong></div>
              <div><span>Refunds</span><strong>{overview.counts?.refundedPayments ?? 0}</strong></div>
            </div>

            <div className="admin-tabs" role="tablist">
              {[
                ['plans', 'Plans'],
                ['tests', 'Mock Test Access'],
                ['subscribers', 'Subscribers & Grant'],
                ['payments', 'Payments & Refunds'],
                ['audit', 'Audit Logs']
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  className={`admin-tab ${tab === id ? 'active' : ''}`}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {notice && <div className="notice-banner">{notice}</div>}
            {error && <div className="error">{error}</div>}

            {tab === 'plans' && (
              <div className="admin-pane-grid">
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Plan</th>
                        <th>Price</th>
                        <th>Duration</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.plans.map(plan => (
                        <tr key={plan.planId}>
                          <td>
                            <strong>{plan.planName}</strong>
                            <div className="muted small mono">{plan.planId}</div>
                          </td>
                          <td>₹{plan.priceInr}</td>
                          <td>{plan.durationDays} days</td>
                          <td><span className={`status-pill ${plan.activeStatus ? 'status-captured' : 'status-failed'}`}>{plan.activeStatus ? 'Active' : 'Disabled'}</span></td>
                          <td className="admin-cell-actions">
                            <button type="button" className="secondary" onClick={() => startEditPlan(plan)}>Edit</button>
                            <button type="button" className="secondary" disabled={busy} onClick={() => togglePlanActive(plan)}>
                              {plan.activeStatus ? 'Disable' : 'Enable'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <form className="admin-side-form" onSubmit={savePlan}>
                  <h3>{editingPlanId ? `Edit ${editingPlanId}` : 'Create New Plan'}</h3>
                  <label>Plan Name<input value={planForm.planName} onChange={e => setPlanForm(p => ({ ...p, planName: e.target.value }))} required /></label>
                  <div className="admin-two-col">
                    <label>Price (INR)<input type="number" min="0" value={planForm.priceInr} onChange={e => setPlanForm(p => ({ ...p, priceInr: e.target.value }))} required /></label>
                    <label>Duration (days)<input type="number" min="0" value={planForm.durationDays} onChange={e => setPlanForm(p => ({ ...p, durationDays: e.target.value }))} required /></label>
                  </div>
                  <label>Description<input value={planForm.description} onChange={e => setPlanForm(p => ({ ...p, description: e.target.value }))} /></label>
                  <label>Features (one per line)<textarea rows={4} value={planForm.featuresText} onChange={e => setPlanForm(p => ({ ...p, featuresText: e.target.value }))} /></label>
                  <label className="checkbox-row">
                    <input type="checkbox" checked={planForm.activeStatus} onChange={e => setPlanForm(p => ({ ...p, activeStatus: e.target.checked }))} />
                    <span>Plan Active &amp; Visible</span>
                  </label>
                  <div className="modal-actions">
                    {editingPlanId && <button type="button" className="secondary" onClick={resetPlanForm}>New Plan</button>}
                    <button type="submit" className="primary" disabled={busy}>{editingPlanId ? 'Update Plan' : 'Create Plan'}</button>
                  </div>
                </form>
              </div>
            )}

            {tab === 'tests' && (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Test</th>
                      <th>Class / Subject</th>
                      <th>Olympiad</th>
                      <th>Stats</th>
                      <th>Access Type</th>
                      <th>Published</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.tests.map(test => (
                      <tr key={test.testId}>
                        <td>
                          <strong>{test.testName}</strong>
                          <div className="muted small mono">{test.testId}{test.chapter ? ` · ${test.chapter}` : ''}</div>
                        </td>
                        <td>Class {test.classNumber} · {test.subject}</td>
                        <td>{test.olympiad || 'Olympiad'}</td>
                        <td>{test.totalQuestions} Q · {test.totalMarks} M · {test.durationMinutes}m</td>
                        <td>
                          <select
                            aria-label={`Access type for ${test.testName}`}
                            value={test.accessType}
                            disabled={busy}
                            onChange={e => updateTest(test, {
                              accessType: e.target.value,
                              premiumRequirement: e.target.value === 'premium' ? 'Any Active Premium Plan' : ''
                            })}
                          >
                            <option value="free">Free</option>
                            <option value="premium">Premium</option>
                          </select>
                        </td>
                        <td>
                          <select
                            aria-label={`Published status for ${test.testName}`}
                            value={test.publishedStatus ? 'published' : 'draft'}
                            disabled={busy}
                            onChange={e => updateTest(test, { publishedStatus: e.target.value === 'published' })}
                          >
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'subscribers' && (
              <div className="admin-pane-stack">
                <form className="admin-grant-bar" onSubmit={grantAccess}>
                  <h3>Grant Complimentary Access</h3>
                  <div className="admin-grant-grid">
                    <select value={grantForm.userId} onChange={e => setGrantForm(g => ({ ...g, userId: e.target.value }))} required>
                      <option value="">Select Student…</option>
                      {overview.users.map(u => (
                        <option key={u.userId} value={u.userId}>{u.name} ({u.email}) — {u.userId.slice(0, 8)}</option>
                      ))}
                    </select>
                    <select value={grantForm.planId} onChange={e => setGrantForm(g => ({ ...g, planId: e.target.value }))} required>
                      {overview.plans.filter(p => p.priceInr > 0 || p.planId !== 'plan-free').map(p => (
                        <option key={p.planId} value={p.planId}>{p.planName}</option>
                      ))}
                    </select>
                    <input type="number" min="1" max="1095" value={grantForm.durationDays} onChange={e => setGrantForm(g => ({ ...g, durationDays: e.target.value }))} placeholder="Days" required />
                    <input value={grantForm.reason} onChange={e => setGrantForm(g => ({ ...g, reason: e.target.value }))} placeholder="Mandatory audit reason (e.g. Scholarship winner)" required />
                    <button type="submit" className="primary" disabled={busy || !overview.users.length}>Grant Access</button>
                  </div>
                </form>

                <div className="admin-filter-row">
                  <input placeholder="Search Student ID, Name, Email, or Plan…" value={subSearch} onChange={e => setSubSearch(e.target.value)} />
                  <select value={subFilterStatus} onChange={e => setSubFilterStatus(e.target.value)}>
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="expired">Expired</option>
                    <option value="revoked">Revoked</option>
                  </select>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Plan</th>
                        <th>Validity</th>
                        <th>Status</th>
                        <th>Reference</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubscribers.length === 0 ? (
                        <tr><td colSpan={6} className="muted">No matching subscriptions found.</td></tr>
                      ) : filteredSubscribers.map(sub => (
                        <tr key={sub.subscriptionId}>
                          <td>
                            <strong>{sub.userName || 'Student'}</strong>
                            <div className="muted small">{sub.userEmail}</div>
                            <div className="muted small mono">ID: {sub.userId}</div>
                          </td>
                          <td>{sub.planName || sub.planId}</td>
                          <td>
                            <div>Start: {formatShortDate(sub.startDate)}</div>
                            <div>Expiry: {formatShortDate(sub.expiryDate)}</div>
                          </td>
                          <td><span className={`status-pill status-${sub.status}`}>{sub.status}</span></td>
                          <td className="mono small">
                            <div>{sub.paymentReference || '—'}</div>
                            {sub.grantReason && <div className="muted">{sub.grantReason}</div>}
                          </td>
                          <td>
                            {sub.status === 'active' && (
                              <button type="button" className="secondary" disabled={busy} onClick={() => handleRevoke(sub)}>Revoke</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'payments' && (
              <div className="admin-pane-stack">
                <div className="admin-filter-row">
                  <input placeholder="Search Transaction ID, Order ID, Student Name or ID…" value={paySearch} onChange={e => setPaySearch(e.target.value)} />
                  <select value={payFilterStatus} onChange={e => setPayFilterStatus(e.target.value)}>
                    <option value="all">All Payments</option>
                    <option value="captured">Captured</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                    <option value="partially_refunded">Partially Refunded</option>
                    <option value="created">Created (Unpaid)</option>
                  </select>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Plan / Amount</th>
                        <th>Status</th>
                        <th>Order &amp; Transaction</th>
                        <th>Timestamps</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayments.length === 0 ? (
                        <tr><td colSpan={5} className="muted">No matching payment records.</td></tr>
                      ) : filteredPayments.map(pay => (
                        <tr key={pay.paymentId}>
                          <td>
                            <strong>{pay.userName || 'Student'}</strong>
                            <div className="muted small mono">{pay.userId}</div>
                          </td>
                          <td>
                            <strong>{pay.planName || pay.planId}</strong>
                            <div>₹{pay.amountInr}</div>
                          </td>
                          <td>
                            <span className={`status-pill status-${pay.paymentStatus}`}>{pay.paymentStatus}</span>
                            {pay.refundStatus && <div className="muted small">Refund: {pay.refundStatus}</div>}
                          </td>
                          <td className="mono small">
                            <div>Order: {pay.providerOrderId}</div>
                            {pay.providerPaymentId && <div>Txn: {pay.providerPaymentId}</div>}
                            {pay.failureReason && <div className="muted">{pay.failureReason}</div>}
                          </td>
                          <td>
                            <div>Created: {formatDateTime(pay.createdAt)}</div>
                            {pay.verifiedAt && <div className="muted small">Verified: {formatDateTime(pay.verifiedAt)}</div>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'audit' && (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Target User</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.auditLogs.map(entry => (
                      <tr key={entry.logId}>
                        <td>{formatDateTime(entry.createdAt)}</td>
                        <td>{entry.actorType} ({entry.actorId})</td>
                        <td><strong>{entry.action}</strong></td>
                        <td className="mono small">{entry.targetUserId || '—'}</td>
                        <td className="mono small">{JSON.stringify(entry.details)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
