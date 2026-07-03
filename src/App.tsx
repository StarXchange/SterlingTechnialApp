//@ts-nocheck
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

// ── Layout & Shared ──────────────────────────────────────────────
import Layout from "./components/Layout/Layout";
import { BasePathContext } from "./context/BasePathContext";

// ── Underwritings ────────────────────────────────────────────────
import UnderwritingSidebar from "./components/underwritings/underwritings.sidebar";
import Underwritings from "./pages/Underwritings";
import UnderwritingsPage from "./pages/underwriting/underwriting-page.underwritings";
import CreatePolicy from "./components/underwritings/underwriting/CreatePolicy";
import PolicyLayout from "./components/underwritings/underwriting/PolicyLayout";
import EditPolicy from "./components/underwritings/underwriting/EditPolicy";
import PolicyCalculator from "./components/underwritings/underwriting/PolicyCalculator";
import DebitNote from "./components/underwritings/underwriting/DebitNote";
import PolicyDoc from "./components/underwritings/underwriting/PolicyDoc";
import Renewals from "./components/underwritings/underwriting/Renewals";
import RenewalCalculator from "./components/underwritings/underwriting/RenewalCalculator";
import Endorsements from "./components/underwritings/underwriting/Endorsements";
import EndorsementCalculator from "./components/underwritings/underwriting/EndorsementCalculator";
import CreditNoteList from "./components/underwritings/underwriting/CreditNoteList";
import MotorPolicyCalculator from "./components/underwritings/underwriting/MotorPolicyCalculator";


// ── Quotations ───────────────────────────────────────────────────
import QuoteSidebar from "./components/quotations/quotations.sidebar";
import Quotations from "./pages/Quotations";
import QuoteQuotations from "./pages/quotation/quotation-page.quotations";
import CreateProposal from "./components/quotations/quotes/CreateProposal";
import EditProposal from "./components/quotations/quotes/EditProposal";
import ClauseManager from "./components/quotations/quotes/ClauseManager";
import QuoteCreator from "./components/quotations/quotes/QuoteCreator";
import MotorQuoteCreator from "./components/quotations/quotes/MotorQuoteCreator";
import ConvertQuotes from "./components/ConvertQuotes/ConvertQuotes";

// ── Claims ───────────────────────────────────────────────────────
import Claims from "./pages/Claims";
import ClaimsSidebar from "./components/claims/claims.sidebar";
import ClaimsNotifications from "./pages/claims/claims-page.notifications";
import ClaimsReserved from "./pages/claims/claims-page.reserved";
import ClaimsPayments from "./pages/claims/claims-page.payments";
import CreateClaimsNotification from "./components/claims/CreateClaimsNotification";
import EditClaimsNotification from "./components/claims/EditClaimsNotification";
import RegisterClaim from "./components/claims/RegisterClaim";
import CreateEstimate from "./components/claims/CreateEstimate";
import EstimateDetailsList from "./components/claims/EstimateDetailsList";
import ProcessClaimPayment from "./components/claims/ProcessClaimPayment";
import EditPaymentForm from "./components/claims/EditPaymentForm";

// ── CSU ──────────────────────────────────────────────────────────
import CSU from "./pages/CSU";
import CSUCustomers from "./pages/csu/csu-page.customers";
import CSUEnquiries from "./pages/csu/csu-page.enquiries";
import CSUParty from "./pages/csu/csu-page.party";
import CSUMessaging from "./pages/csu/csu-page.messaging";
import CSUTickets from "./pages/csu/csu-page.tickets";
import CSUSidebar from "./components/csu/csu.sidebar";
import CSURenewalModel from "./pages/csu/csu-page.renewal-model";

// ── Reinsurance — Core ───────────────────────────────────────────
import ReinsuranceSidebar from "./components/Reinsurance/Reinsurance.sidebar";
import SecuritySidebar from "./components/security/security.sidebar";
import Reinsurance from "./pages/Reinsurance";
import ReinsuranceFacultativeInwards from "./pages/Reinsurance/Reinsurance-facultative-inwards";
import CreateFacultativeInward from "./components/Reinsurance/CreateFacultativeInward";
import FacultativeInwardDetail from "./components/Reinsurance/FacultativeInwardDetail";
import ReinsuranceEnquiries from "./components/reinsurance/ReinsuranceEnquiries";

// ── Reinsurance — Treaties ───────────────────────────────────────
import ProcessUnderwritingTreaty from "./pages/Reinsurance/Treaties/ProcessUnderwritingTreaty";
import RIDistribution from "./pages/Reinsurance/Treaties/RIDistribution";
import FinalRIDistribution from "./pages/Reinsurance/Treaties/FinalRIDistribution";
import ProcessClaimsPaid from "./pages/Reinsurance/Treaties/ProcessClaimsPaid";
import ClaimsPaidRecoveries from "./pages/Reinsurance/Treaties/ClaimsPaidRecoveries";
import ProcessOutstandingClaims from "./pages/Reinsurance/Treaties/ProcessOutstandingClaims";
import OutstandingClaimsRecoveries from "./pages/Reinsurance/Treaties/OutstandingClaimsRecoveries";
import PremiumLossesSummary from "./pages/Reinsurance/Treaties/PremiumLossesSummary";
import PremiumAdjustmentProfitCommission from "./pages/Reinsurance/Treaties/PremiumAdjustmentProfitCommission";

// ── Reinsurance — Maintenance ────────────────────────────────────
import TreatyDistribution from "./pages/Reinsurance/Maintenance/TreatyDistribution";
import BondQuotaShareRates from "./pages/reinsurance/Maintenance/BondQuotaShareRates";
import RiskProfileRanges from "./pages/Reinsurance/Maintenance/RiskProfileRanges";
import TreatyProportionRules from "./pages/Reinsurance/Maintenance/TreatyProportionRules";
import NewTreatyProportionRates from "./components/Reinsurance/NewTreatyProportionRates";
import ExcessOfLossTreatyRules from "./pages/Reinsurance/Maintenance/ExcessOfLossTreatyRules";
import ExcessOfLossTreatyRulesForm from "./components/Reinsurance/NewExcessOfLossTreatyRulesForm";
import LossRatioRange from "./pages/Reinsurance/Maintenance/LossRatioRange";
import RiskClassification from "./pages/Reinsurance/Maintenance/RiskClassification";
import NewTreatyDistribution from "./components/Reinsurance/NewTreatyDistribution";

// ── Auth / Dashboard / Admin ─────────────────────────────────────
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import Security from "./pages/Security";

// ════════════════════════════════════════════════════════════════
// LAYOUT COMPONENTS
// ════════════════════════════════════════════════════════════════
const UnderwritingsLayout = () => (
  <div className="flex w-full h-full">
    {/* Sidebar - Hidden on mobile, visible on desktop */}
    <div className="hidden md:block fixed left-0 top-[60px] bottom-0 z-40">
      <UnderwritingSidebar />
    </div>
    {/* Content - Full width on mobile, with margin on desktop */}
    <div className="flex-1 md:ml-64 overflow-y-auto">
      <div className="p-4 md:p-6">
        <Outlet />
      </div>
    </div>
  </div>
);

const QuotationsLayout = () => (
  <div className="flex w-full h-full">
    {/* Sidebar - Hidden on mobile, visible on desktop */}
    <div className="hidden md:block fixed left-0 top-[60px] bottom-0 z-40">
      <QuoteSidebar />
    </div>
    {/* Content - Full width on mobile, with margin on desktop */}
    <div className="flex-1 md:ml-64 overflow-y-auto">
      <div className="p-4 md:p-6">
        <Outlet />
      </div>
    </div>
  </div>
);
const ClaimsLayout = () => (
  <div className="flex w-full h-full">
    {/* Sidebar - Hidden on mobile, visible on desktop */}
    <div className="hidden md:block fixed left-0 top-[60px] bottom-0 z-40">
      <ClaimsSidebar />
    </div>
    {/* Content - Full width on mobile, with margin on desktop */}
    <div className="flex-1 md:ml-52 overflow-y-auto">
      <div className="p-4 md:p-6">
        <Outlet />
      </div>
    </div>
  </div>
);

const CSULayout = () => (
  <div className="flex w-full h-full">
    {/* Sidebar - Hidden on mobile, visible on desktop */}
    <div className="hidden md:block fixed left-0 top-[60px] bottom-0 z-40">
      <CSUSidebar />
    </div>
    {/* Content - Full width on mobile, with margin on desktop */}
    <div className="flex-1 md:ml-52 overflow-y-auto">
      <div className="p-4 md:p-6">
        <Outlet />
      </div>
    </div>
  </div>
);

const ReinsuranceLayout = () => (
  <div className="flex w-full h-full">
    {/* Sidebar - Hidden on mobile, visible on desktop */}
    <div className="hidden md:block fixed left-0 top-[60px] bottom-0 z-40">
      <ReinsuranceSidebar />
    </div>
    {/* Content - Full width on mobile, with margin on desktop */}
    <div className="flex-1 md:ml-64 overflow-y-auto">
      <div className="p-4 md:p-6">
        <Outlet />
      </div>
    </div>
  </div>
);

const SecurityLayout = () => (
  <div className="flex w-full h-full">
    {/* Sidebar - Hidden on mobile, visible on desktop */}
    <div className="hidden md:block fixed left-0 top-[60px] bottom-0 z-40">
      <SecuritySidebar />
    </div>
    {/* Content - Full width on mobile, with margin on desktop */}
    <div className="flex-1 md:ml-52 overflow-y-auto">
      <div className="p-4 md:p-6">
        <Outlet />
      </div>
    </div>
  </div>
);

// ════════════════════════════════════════════════════════════════
// ROUTES
// ════════════════════════════════════════════════════════════════

const TechnicalRoutes = () => (
  <Routes>
    {/* ── Login (no header, no sidebar) ── */}
    <Route path="login" element={<LoginPage />} />

    {/* ── Main Layout (has header) ── */}
    <Route element={<Layout />}>
      {/* Root → redirect to login */}
      <Route path="" element={<Navigate to="login" replace />} />

      {/* Dashboard */}
      <Route path="dashboard" element={<Dashboard />} />

      {/* Security */}
      <Route path="security" element={<SecurityLayout />}>
        <Route index element={<Navigate to="users" replace />} />
        <Route path="users" element={<Security />} />
        <Route path="roles" element={<Security />} />
        <Route path="permissions" element={<Security />} />
      </Route>

      {/* ── UNDERWRITINGS ── */}
      <Route element={<UnderwritingsLayout />}>
        <Route path="underwritings" element={<Underwritings />}>
          <Route index element={<UnderwritingsPage />} />
          <Route path=":businessId" element={<UnderwritingsPage />} />
          <Route path="convert-quotes" element={<ConvertQuotes />} />
          <Route path="create" element={<CreatePolicy />} />
          <Route path="create/:businessId" element={<CreatePolicy />} />
          <Route path="clauses/:proposalNo" element={<ClauseManager />} />
          <Route
            path="quote/motor/:proposalNo"
            element={<MotorQuoteCreator />}
          />
          <Route
            path="calculator/:policyNo/:calculationId"
            element={<PolicyCalculator />}
          />

          
  <Route
      path="edit/:policyNo/motor/:detailID?"
      element={<MotorPolicyCalculator />}
    />
          <Route path="edit/:policyNo" element={<PolicyLayout />}>
            <Route index element={<EditPolicy />} />
            <Route path="calculator" element={<PolicyCalculator />} />
            <Route path="debit-note" element={<DebitNote />} />
            <Route path="policy-doc" element={<PolicyDoc />} />
            <Route path="credit-note" element={<CreditNoteList />} />
          </Route>
        </Route>

        <Route path="underwritings/renewals" element={<Renewals />} />
        <Route
          path="underwritings/renewals/:businessId"
          element={<Renewals />}
        />
        <Route
          path="underwritings/renewals/process/:policyNo"
          element={<PolicyLayout />}
        >
          <Route index element={<EditPolicy />} />
          <Route path="calculator" element={<RenewalCalculator />} />
          <Route path="debit-note" element={<DebitNote />} />
        </Route>
        <Route
          path="underwritings/renewals/edit/:policyNo"
          element={<PolicyLayout />}
        >
          <Route index element={<EditPolicy />} />
          <Route path="calculator" element={<RenewalCalculator />} />
          <Route path="debit-note" element={<DebitNote />} />
        </Route>
        <Route
          path="underwritings/renewals/calculate/:policyNo"
          element={<PolicyLayout />}
        >
          <Route index element={<RenewalCalculator />} />
        </Route>

        <Route path="underwritings/endorsements" element={<Endorsements />} />
        <Route
          path="underwritings/endorsements/:businessId"
          element={<Endorsements />}
        />
        <Route
          path="underwritings/endorsements/process/:policyNo"
          element={<PolicyLayout />}
        >
          <Route index element={<EditPolicy />} />
          <Route path="calculator" element={<EndorsementCalculator />} />
          <Route path="debit-note" element={<DebitNote />} />
        </Route>
        <Route
          path="underwritings/endorsements/edit/:policyNo"
          element={<PolicyLayout />}
        >
          <Route index element={<EditPolicy />} />
          <Route path="calculator" element={<EndorsementCalculator />} />
          <Route path="debit-note" element={<DebitNote />} />
        </Route>
        <Route
          path="underwritings/endorsements/calculate/:policyNo"
          element={<PolicyLayout />}
        >
          <Route index element={<EndorsementCalculator />} />
        </Route>
      </Route>
      {/* END UnderwritingsLayout */}

      {/* ── QUOTATIONS ── */}
      <Route element={<QuotationsLayout />}>
        <Route path="quotations" element={<Quotations />}>
          <Route index element={<Navigate to="quotes" replace />} />
          <Route path="quotes" element={<QuoteQuotations />} />
          <Route path="quotes/:businessId" element={<QuoteQuotations />} />
          <Route path="create" element={<CreateProposal />} />
          <Route path="create/:businessId" element={<CreateProposal />} />
          <Route path="edit/:proposalNo" element={<EditProposal />} />
          <Route path="clauses/:proposalNo" element={<ClauseManager />} />
          <Route path="quote/:proposalNo" element={<QuoteCreator />} />
          <Route
            path="quote/motor/:proposalNo"
            element={<MotorQuoteCreator />}
          />
          <Route path="convert-to-policy" element={<ConvertQuotes />} />
          <Route path="customers" element={<CSUCustomers />} />
          <Route path="partners" element={<CSUParty />} />
          <Route path="messaging" element={<CSUMessaging />} />
          <Route path="tickets" element={<CSUTickets />} />
        </Route>
      </Route>
      {/* END QuotationsLayout */}

      {/* ── CLAIMS ── */}
      <Route element={<ClaimsLayout />}>
        <Route path="claims" element={<Claims />}>
          <Route index element={<Navigate to="notifications" replace />} />
          <Route path="notifications" element={<ClaimsNotifications />} />
          <Route
            path="notifications/create"
            element={<CreateClaimsNotification />}
          />
          <Route
            path="notifications/edit/:notificationId"
            element={<EditClaimsNotification />}
          />
          <Route path="notifications/register" element={<RegisterClaim />} />
          <Route
            path="notifications/register/:notificationId"
            element={<RegisterClaim />}
          />
          <Route
            path="notifications/:riskID"
            element={<ClaimsNotifications />}
          />
          <Route path="reserved" element={<ClaimsReserved />} />
          <Route path="reserved/:riskID" element={<ClaimsReserved />} />
          <Route path="reserved/estimate/create" element={<CreateEstimate />} />
          <Route
            path="reserved/estimate/:claimNo"
            element={<CreateEstimate />}
          />
          <Route
            path="reserved/estimate/:claimNo/estimate-details"
            element={<EstimateDetailsList />}
          />
          <Route path="payments" element={<ClaimsPayments />} />
          <Route path="payments/:riskID" element={<ClaimsPayments />} />
          <Route
            path="payments/edit/:claimPaidID"
            element={<EditPaymentForm />}
          />
          <Route
            path="payments/process/claim/:claimNo"
            element={<ProcessClaimPayment />}
          />
          <Route
            path="payments/process/estimate/:estimateId"
            element={<ProcessClaimPayment />}
          />
        </Route>
      </Route>
      {/* END ClaimsLayout */}

      {/* ── CSU ── */}
      <Route element={<CSULayout />}>
        <Route path="csu" element={<CSU />}>
          <Route index element={<Navigate to="customers" replace />} />
          <Route path="enquiries" element={<CSUEnquiries />} />
          <Route path="customers" element={<CSUCustomers />} />
          <Route path="partners" element={<CSUParty />} />
          <Route path="messaging" element={<CSUMessaging />} />
          <Route path="tickets" element={<CSUTickets />} />
          <Route path="renewal-model" element={<CSURenewalModel />} />
        </Route>
      </Route>
      {/* END CSULayout */}

      {/* ── REINSURANCE ── */}
      <Route element={<ReinsuranceLayout />}>
        <Route path="reinsurance" element={<Reinsurance />}>
          <Route
            index
            element={<Navigate to="facultative-inwards" replace />}
          />
          {/* Facultative Inwards */}
          <Route
            path="facultative-inwards"
            element={<ReinsuranceFacultativeInwards />}
          />
          <Route
            path="facultative-inwards/create"
            element={<CreateFacultativeInward />}
          />
          <Route
            path="facultative-inwards/edit/:inwardId"
            element={<FacultativeInwardDetail />}
          />
          <Route
            path="facultative-inwards/view/:policyNo"
            element={<FacultativeInwardDetail />}
          />
          <Route
            path="facultative-inwards/:riskID"
            element={<ReinsuranceFacultativeInwards />}
          />
          {/* Enquiries / Approval */}
          <Route path="enquiries-approval" element={<ReinsuranceEnquiries />} />
          {/* Treaties */}
          <Route
            path="treaties/process-underwriting-treaty"
            element={<ProcessUnderwritingTreaty />}
          />
          <Route path="treaties/ri-distribution" element={<RIDistribution />} />
          <Route
            path="treaties/final-ri-distribution"
            element={<FinalRIDistribution />}
          />
          <Route
            path="treaties/process-claims-paid"
            element={<ProcessClaimsPaid />}
          />
          <Route
            path="treaties/claims-paid-recoveries"
            element={<ClaimsPaidRecoveries />}
          />
          <Route
            path="treaties/process-outstanding-claims"
            element={<ProcessOutstandingClaims />}
          />
          <Route
            path="treaties/outstanding-claims-recoveries"
            element={<OutstandingClaimsRecoveries />}
          />
          <Route
            path="treaties/premium-losses-summary"
            element={<PremiumLossesSummary />}
          />
          <Route
            path="treaties/premium-adjustment-profit-commission"
            element={<PremiumAdjustmentProfitCommission />}
          />
          {/* Maintenance */}
          <Route
            path="maintenance/treaty-distribution"
            element={<TreatyDistribution />}
          />
          <Route
            path="maintenance/treaty-distribution/new"
            element={<NewTreatyDistribution />}
          />{" "}
          {/* ← ADD THIS */}
          <Route
            path="maintenance/treaty-distribution/edit/:id"
            element={<NewTreatyDistribution />}
          />
          <Route
            path="maintenance/treaty-distribution/view/:id"
            element={<NewTreatyDistribution />}
          />
          <Route
            path="maintenance/bond-quota-share-rates"
            element={<BondQuotaShareRates />}
          />
          <Route
            path="maintenance/risk-profile-ranges"
            element={<RiskProfileRanges />}
          />
          <Route
            path="maintenance/treaty-proportion-rules"
            element={<TreatyProportionRules />}
          />
          <Route
            path="maintenance/treaty-proportion-rules/new"
            element={<NewTreatyProportionRates />}
          />
          <Route
            path="maintenance/treaty-proportion-rules/view/:id"
            element={<NewTreatyProportionRates />}
          />{" "}
          {/* ← NEW */}
          <Route
            path="maintenance/treaty-proportion-rules/edit/:id"
            element={<NewTreatyProportionRates />}
          />{" "}
          {/* ← NEW (edit) */}
          <Route
            path="maintenance/excess-of-loss-treaty-rules"
            element={<ExcessOfLossTreatyRules />}
          />
          <Route
            path="maintenance/excess-of-loss-treaty-rules/create"
            element={<ExcessOfLossTreatyRulesForm />}
          />
          <Route
            path="maintenance/excess-of-loss-treaty-rules/edit/:subriskId/:underYr"
            element={<ExcessOfLossTreatyRulesForm />}
          />
          <Route
            path="maintenance/excess-of-loss-treaty-rules/view/:subriskId/:underYr"
            element={<ExcessOfLossTreatyRulesForm />}
          />
          <Route
            path="maintenance/loss-ratio-range"
            element={<LossRatioRange />}
          />
          <Route
            path="maintenance/risk-classification"
            element={<RiskClassification />}
          />
          {/* Stubs for unbuilt top-level sections */}
          <Route
            path="facultative-outwards"
            element={<Navigate to="/reinsurance/facultative-inwards" replace />}
          />
          <Route
            path="authorization"
            element={<Navigate to="/reinsurance/facultative-inwards" replace />}
          />
        </Route>
      </Route>
      {/* END ReinsuranceLayout */}
    </Route>
    {/* END Layout */}
  </Routes>
);

// ════════════════════════════════════════════════════════════════
// APP ENTRY
// ════════════════════════════════════════════════════════════════

const TechnicalApp = () => (
  <BasePathContext.Provider value="/">
    <TechnicalRoutes />
  </BasePathContext.Provider>
);

export default TechnicalApp;
