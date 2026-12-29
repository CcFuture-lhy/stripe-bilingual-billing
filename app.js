(() => {
  const PLANS = [
    {
      id: 'starter',
      rank: 1,
      nameEn: 'Starter',
      nameFr: 'D\u00e9butant',
      monthlyCad: 29,
      annualCad: 23,
      recommended: false,
      features: [
        { en: 'Core member dashboard & profile', fr: 'Tableau de bord membre et profil de base' },
        { en: 'Standard bilingual document library', fr: 'Biblioth\u00e8que de documents bilingues standard' },
        { en: 'Email support (48h response)', fr: 'Soutien par courriel (r\u00e9ponse 48 h)' },
        { en: 'Automatic Stripe renewal & CAD receipts', fr: 'Renouvellement automatique Stripe et re\u00e7us CAD' }
      ]
    },
    {
      id: 'growth',
      rank: 2,
      nameEn: 'Professional',
      nameFr: 'Professionnel',
      monthlyCad: 79,
      annualCad: 63,
      recommended: true,
      features: [
        { en: 'Everything in Starter', fr: 'Tout ce qui est inclus dans D\u00e9butant' },
        { en: 'Priority booking & workflow automation', fr: 'R\u00e9servation prioritaire et automatisation' },
        { en: 'CSV / PDF analytics export tools', fr: 'Outils d\u2019exportation analytique CSV / PDF' },
        { en: 'Up to 5 team seats with role permissions', fr: 'Jusqu\u2019\u00e0 5 membres avec r\u00f4les et permissions' }
      ]
    },
    {
      id: 'enterprise',
      rank: 3,
      nameEn: 'Enterprise',
      nameFr: 'Entreprise',
      monthlyCad: 189,
      annualCad: 151,
      recommended: false,
      features: [
        { en: 'Everything in Professional', fr: 'Tout ce qui est inclus dans Professionnel' },
        { en: 'REST API & custom webhook access', fr: 'Acc\u00e8s API REST et webhooks personnalis\u00e9s' },
        { en: 'Dedicated bilingual account onboarding', fr: 'Int\u00e9gration d\u00e9di\u00e9e bilingue pour votre \u00e9quipe' },
        { en: 'Unlimited seats & custom SLA guarantees', fr: 'Utilisateurs illimit\u00e9s et garantie SLA' }
      ]
    }
  ];

  const GATED_SERVICES = [
    { id: 'svc-dash', minRank: 1, en: 'Member Resource Portal', fr: 'Portail des ressources membres', reqLabel: 'Starter+' },
    { id: 'svc-docs', minRank: 1, en: 'Bilingual Template Downloads', fr: 'T\u00e9l\u00e9chargement de mod\u00e8les bilingues', reqLabel: 'Starter+' },
    { id: 'svc-auto', minRank: 2, en: 'Priority Booking & Automations', fr: 'R\u00e9servations prioritaires et automatisations', reqLabel: 'Pro+' },
    { id: 'svc-export', minRank: 2, en: 'Executive Analytics Export (CSV/PDF)', fr: 'Exportation analytique ex\u00e9cutive (CSV/PDF)', reqLabel: 'Pro+' },
    { id: 'svc-api', minRank: 3, en: 'Direct REST API & Webhook Keys', fr: 'Cl\u00e9s API REST directes et webhooks', reqLabel: 'Enterprise' },
    { id: 'svc-sla', minRank: 3, en: 'Dedicated Bilingual Concierge Desk', fr: 'Service-conseil bilingue d\u00e9di\u00e9', reqLabel: 'Enterprise' }
  ];

  let billingInterval = 'monthly'; // 'monthly' | 'annual'
  let checkoutPlanId = 'growth';
  let pendingUpgradePlanId = 'growth';

  let subscription = {
    planId: 'starter',
    interval: 'monthly',
    autoRenew: true,
    nextRenewal: '2027-01-29',
    customerName: 'Atelier Bor\u00e9al Inc.',
    customerEmail: 'admin@atelierboreal.ca',
    stripeSubId: 'sub_1Q9xK2LkdIwHu7ixB8mN',
    invoices: [
      { id: 'INV-2026-104', date: '2026-12-29', planEn: 'Starter (Monthly)', planFr: 'D\u00e9butant (Mensuel)', total: 33.34, status: 'Paid / Pay\u00e9e' }
    ]
  };

  function getPlan(id) {
    return PLANS.find(p => p.id === id) || PLANS[0];
  }

  function unitPrice(plan, interval = billingInterval) {
    return interval === 'annual' ? plan.annualCad : plan.monthlyCad;
  }

  function chargeSubtotal(plan, interval = billingInterval) {
    return interval === 'annual' ? plan.annualCad * 12 : plan.monthlyCad;
  }

  function formatCad(n) {
    return `$${n.toFixed(2)} CAD`;
  }

  function toast(en, fr) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<strong>${en}</strong><span class="fr-t">${fr}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 4200);
  }

  function switchTab(tabName) {
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tabName}`));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    if (tabName === 'checkout') {
      document.getElementById('checkoutStage').classList.remove('hidden');
      document.getElementById('confirmationStage').classList.add('hidden');
      renderCheckout();
    }
    if (tabName === 'portal') {
      renderPortal();
    }
  }

  function renderHeaderPill() {
    const pill = document.getElementById('headerPlanPill');
    const activePlan = getPlan(subscription.planId);
    if (!subscription.planId) {
      pill.className = 'active-sub-pill inactive';
      pill.textContent = 'No active plan / Aucun forfait actif';
    } else {
      pill.className = 'active-sub-pill';
      pill.textContent = `Active: ${activePlan.nameEn} / ${activePlan.nameFr}`;
    }
  }

  function renderPlans() {
    const grid = document.getElementById('plansGrid');
    const isAnnual = billingInterval === 'annual';

    grid.innerHTML = PLANS.map(plan => {
      const price = unitPrice(plan);
      const isCurrent = subscription.planId === plan.id && subscription.interval === billingInterval;
      return `
        <article class="plan-card ${plan.recommended ? 'recommended' : ''}">
          <div class="plan-top">
            <div>
              <div class="plan-name-en">${plan.nameEn}</div>
              <div class="plan-name-fr">${plan.nameFr}</div>
            </div>
            ${isCurrent
              ? `<span class="plan-badge active-tag">Current / Actif</span>`
              : plan.recommended
                ? `<span class="plan-badge">Popular / Populaire</span>`
                : ''}
          </div>

          <div class="plan-price-row">
            <div class="plan-price">$${price} <span class="plan-unit">CAD / mo &middot; mois</span></div>
            <div class="plan-renewal-sub">
              ${isAnnual
                ? `Billed $${price * 12} CAD yearly &middot; Factur\u00e9 ${price * 12} $ CAD / an (auto-renew)`
                : `Billed monthly via Stripe &middot; Renouvellement mensuel automatique`}
            </div>
          </div>

          <ul class="feature-list">
            ${plan.features.map(f => `
              <li>
                <span class="feat-check" aria-hidden="true">&#10003;</span>
                <div>
                  <span class="feat-en">${f.en}</span>
                  <span class="feat-fr">${f.fr}</span>
                </div>
              </li>
            `).join('')}
          </ul>

          <button class="${plan.recommended ? 'btn-primary' : 'btn-secondary'} select-plan-btn" data-plan-id="${plan.id}" type="button">
            <span>${isCurrent ? 'Current plan' : `Subscribe to ${plan.nameEn}`}</span>
            <span class="fr-btn">${isCurrent ? 'Forfait actuel' : `S\u2019abonner \u00e0 ${plan.nameFr}`}</span>
          </button>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.select-plan-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        checkoutPlanId = btn.dataset.planId;
        switchTab('checkout');
      });
    });

    renderFeatureGate();
  }

  function renderFeatureGate() {
    const activePlan = subscription.planId ? getPlan(subscription.planId) : null;
    const currentRank = activePlan ? activePlan.rank : 0;

    document.getElementById('gateStatusBadge').textContent = activePlan
      ? `Active Tier / Niveau actif : ${activePlan.nameEn} (${activePlan.nameFr})`
      : 'No active subscription / Aucun abonnement actif';

    const grid = document.getElementById('featureGateGrid');
    grid.innerHTML = GATED_SERVICES.map(svc => {
      const unlocked = currentRank >= svc.minRank;
      return `
        <button class="gate-item ${unlocked ? '' : 'locked'}" data-svc-id="${svc.id}" type="button">
          <div class="gate-head">
            <span class="gate-pill ${unlocked ? 'unlocked' : 'locked'}">
              ${unlocked ? 'Unlocked / D\u00e9verrouill\u00e9' : 'Locked / Verrouill\u00e9'}
            </span>
            <span class="gate-tier-req">${svc.reqLabel}</span>
          </div>
          <div class="gate-name-en">${svc.en}</div>
          <div class="gate-name-fr">${svc.fr}</div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.gate-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const svc = GATED_SERVICES.find(s => s.id === btn.dataset.svcId);
        const unlocked = currentRank >= svc.minRank;
        if (unlocked) {
          toast(`Access granted: ${svc.en}`, `Acc\u00e8s autoris\u00e9 : ${svc.fr}`);
        } else {
          const reqPlan = PLANS.find(p => p.rank === svc.minRank);
          pendingUpgradePlanId = reqPlan.id;
          document.getElementById('gateModalTitle').textContent = `Upgrade required / Mise \u00e0 niveau requise`;
          document.getElementById('gateModalBody').innerHTML = `
            <div><strong>${svc.en}</strong> requires the <strong>${reqPlan.nameEn}</strong> plan or higher.</div>
            <div style="color:#475569;"><strong>${svc.fr}</strong> n\u00e9cessite le forfait <strong>${reqPlan.nameFr}</strong> ou sup\u00e9rieur.</div>
          `;
          document.getElementById('gateModal').classList.remove('hidden');
        }
      });
    });
  }

  function renderCheckout() {
    const plan = getPlan(checkoutPlanId);
    const subtotal = chargeSubtotal(plan, billingInterval);
    const gst = subtotal * 0.05;
    const qst = subtotal * 0.09975;
    const total = subtotal + gst + qst;
    const periodEn = billingInterval === 'annual' ? 'Annual renewal' : 'Monthly renewal';
    const periodFr = billingInterval === 'annual' ? 'Renouvellement annuel' : 'Renouvellement mensuel';

    document.getElementById('checkoutPlanBox').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
        <div>
          <div style="font-weight:700;font-size:16px;">${plan.nameEn} / ${plan.nameFr}</div>
          <div style="font-size:12.5px;color:#475569;margin-top:2px;">${periodEn} &middot; ${periodFr}</div>
        </div>
        <div style="font-weight:700;font-size:18px;font-variant-numeric:tabular-nums;">${formatCad(subtotal)}</div>
      </div>
    `;

    document.getElementById('priceBreakdown').innerHTML = `
      <div class="price-line">
        <span>Subtotal / Sous-total</span>
        <span class="amt">${formatCad(subtotal)}</span>
      </div>
      <div class="price-line">
        <span>GST / TPS (5.0%)</span>
        <span class="amt">${formatCad(gst)}</span>
      </div>
      <div class="price-line">
        <span>QST / TVQ (9.975%)</span>
        <span class="amt">${formatCad(qst)}</span>
      </div>
      <div class="price-line total">
        <span>Total due today / Total \u00e0 payer aujourd\u2019hui</span>
        <span class="amt">${formatCad(total)}</span>
      </div>
    `;

    document.getElementById('paySubmitBtn').innerHTML = `
      <span>Confirm &amp; pay ${formatCad(total)}</span>
      <span class="fr-btn">Confirmer et payer ${formatCad(total)}</span>
    `;
  }

  function renderConfirmation(invoice, plan, total) {
    document.getElementById('checkoutStage').classList.add('hidden');
    const stage = document.getElementById('confirmationStage');
    stage.classList.remove('hidden');

    stage.innerHTML = `
      <div class="confirm-banner">
        <h2>
          <span class="en-line" style="color:#047857;">Subscription active &mdash; Payment confirmed</span>
          <span class="fr-line">Abonnement actif &mdash; Paiement confirm\u00e9</span>
        </h2>
      </div>

      <p class="lead-bilingual" style="margin-bottom:14px;">
        <span class="en">Your Stripe recurring subscription is active and gated platform features have been unlocked immediately.</span>
        <span class="fr">Votre abonnement r\u00e9current Stripe est actif et les fonctionnalit\u00e9s r\u00e9serv\u00e9es sont d\u00e9verrouill\u00e9es imm\u00e9diatement.</span>
      </p>

      <div class="receipt-grid">
        <div class="receipt-cell">
          <label>Invoice / Facture</label>
          <strong>${invoice.id}</strong>
        </div>
        <div class="receipt-cell">
          <label>Stripe Subscription ID</label>
          <strong style="font-family:var(--font-mono);font-size:12.5px;">${subscription.stripeSubId}</strong>
        </div>
        <div class="receipt-cell">
          <label>Plan / Forfait</label>
          <strong>${plan.nameEn} / ${plan.nameFr}</strong>
        </div>
        <div class="receipt-cell">
          <label>Amount Paid / Montant pay\u00e9</label>
          <strong>${formatCad(total)}</strong>
        </div>
        <div class="receipt-cell">
          <label>Billing Email / Courriel</label>
          <strong>${subscription.customerEmail}</strong>
        </div>
        <div class="receipt-cell">
          <label>Next Automatic Renewal / Prochain renouvellement</label>
          <strong>${subscription.nextRenewal}</strong>
        </div>
      </div>

      <div class="confirm-actions">
        <button id="goTestGateBtn" class="btn-primary" type="button">
          <span>Test unlocked features</span>
          <span class="fr-btn">Tester les fonctionnalit\u00e9s d\u00e9verrouill\u00e9es</span>
        </button>
        <button id="goPortalBtn" class="btn-secondary" type="button">
          <span>Open Customer Portal</span>
          <span class="fr-btn">Ouvrir le portail client</span>
        </button>
      </div>
    `;

    document.getElementById('goTestGateBtn').addEventListener('click', () => switchTab('plans'));
    document.getElementById('goPortalBtn').addEventListener('click', () => switchTab('portal'));
  }

  function renderPortal() {
    const activePlan = subscription.planId ? getPlan(subscription.planId) : null;
    const details = document.getElementById('portalSubDetails');

    details.innerHTML = `
      <div class="portal-row">
        <span>Customer / Client</span>
        <strong>${subscription.customerName} (${subscription.customerEmail})</strong>
      </div>
      <div class="portal-row">
        <span>Active Plan / Forfait actif</span>
        <strong>${activePlan ? `${activePlan.nameEn} / ${activePlan.nameFr}` : 'None / Aucun'}</strong>
      </div>
      <div class="portal-row">
        <span>Automatic Renewal / Renouvellement automatique</span>
        <strong>${subscription.autoRenew ? 'Enabled / Activ\u00e9' : 'Cancels at period end / Annulation en fin de p\u00e9riode'}</strong>
      </div>
      <div class="portal-row">
        <span>Next Billing Date / Prochaine facturation</span>
        <strong style="font-variant-numeric:tabular-nums;">${subscription.nextRenewal}</strong>
      </div>
      <div class="portal-btn-row">
        <button id="portalChangePlanBtn" class="btn-primary" type="button">
          <span>Change tier</span>
          <span class="fr-btn">Changer de forfait</span>
        </button>
        <button id="portalToggleRenewBtn" class="btn-secondary" type="button">
          <span>${subscription.autoRenew ? 'Pause auto-renewal' : 'Resume auto-renewal'}</span>
          <span class="fr-btn">${subscription.autoRenew ? 'D\u00e9sactiver le renouvellement' : 'R\u00e9activer le renouvellement'}</span>
        </button>
      </div>
    `;

    document.getElementById('portalChangePlanBtn').addEventListener('click', () => switchTab('plans'));
    document.getElementById('portalToggleRenewBtn').addEventListener('click', () => {
      subscription.autoRenew = !subscription.autoRenew;
      renderPortal();
      toast(
        subscription.autoRenew ? 'Auto-renewal resumed' : 'Auto-renewal scheduled to cancel',
        subscription.autoRenew ? 'Renouvellement automatique r\u00e9activ\u00e9' : 'Renouvellement annul\u00e9 \u00e0 la fin de la p\u00e9riode'
      );
    });

    document.getElementById('invoiceTableBody').innerHTML = subscription.invoices.map(inv => `
      <tr>
        <td style="font-family:var(--font-mono);font-weight:600;">${inv.id}</td>
        <td style="font-variant-numeric:tabular-nums;">${inv.date}</td>
        <td>${inv.planEn} / ${inv.planFr}</td>
        <td class="num"><strong>${formatCad(inv.total)}</strong></td>
        <td><span class="gate-pill unlocked">${inv.status}</span></td>
      </tr>
    `).join('');
  }

  // Event wiring
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('intervalMonthly').addEventListener('click', () => {
    billingInterval = 'monthly';
    document.getElementById('intervalMonthly').classList.add('active');
    document.getElementById('intervalAnnual').classList.remove('active');
    renderPlans();
  });

  document.getElementById('intervalAnnual').addEventListener('click', () => {
    billingInterval = 'annual';
    document.getElementById('intervalAnnual').classList.add('active');
    document.getElementById('intervalMonthly').classList.remove('active');
    renderPlans();
  });

  document.getElementById('backToPlansBtn').addEventListener('click', () => switchTab('plans'));

  document.getElementById('fillTestCardBtn').addEventListener('click', () => {
    document.getElementById('custName').value = 'Marie-Claire Tremblay';
    document.getElementById('custEmail').value = 'mc.tremblay@studionord.ca';
    document.getElementById('cardNum').value = '4242 4242 4242 4242';
    document.getElementById('cardExp').value = '08/29';
    document.getElementById('cardCvc').value = '424';
  });

  document.getElementById('stripeCheckoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const plan = getPlan(checkoutPlanId);
    const subtotal = chargeSubtotal(plan, billingInterval);
    const total = subtotal * 1.14975;

    subscription.planId = plan.id;
    subscription.interval = billingInterval;
    subscription.autoRenew = true;
    subscription.customerName = document.getElementById('custName').value.trim();
    subscription.customerEmail = document.getElementById('custEmail').value.trim();
    subscription.nextRenewal = billingInterval === 'annual' ? '2027-12-29' : '2027-01-29';

    const inv = {
      id: `INV-2026-${105 + subscription.invoices.length}`,
      date: '2026-12-29',
      planEn: `${plan.nameEn} (${billingInterval === 'annual' ? 'Annual' : 'Monthly'})`,
      planFr: `${plan.nameFr} (${billingInterval === 'annual' ? 'Annuel' : 'Mensuel'})`,
      total,
      status: 'Paid / Pay\u00e9e'
    };
    subscription.invoices.unshift(inv);

    renderHeaderPill();
    renderPlans();
    renderConfirmation(inv, plan, total);
    toast(`Subscribed to ${plan.nameEn}`, `Abonnement ${plan.nameFr} activ\u00e9 avec succ\u00e8s`);
  });

  // Gate Modal
  ['closeGateModal', 'cancelGateModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', () => {
      document.getElementById('gateModal').classList.add('hidden');
    });
  });

  document.getElementById('upgradeFromGateBtn').addEventListener('click', () => {
    document.getElementById('gateModal').classList.add('hidden');
    checkoutPlanId = pendingUpgradePlanId;
    switchTab('checkout');
  });

  renderHeaderPill();
  renderPlans();
  renderPortal();
})();
