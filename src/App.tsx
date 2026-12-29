import { AppProvider, useApp } from './state/store';
import type { SectionKey } from './lib/types';
import { AppShell, DeniedState } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { SetPasswordPage } from './pages/SetPasswordPage';
import { OverviewPage, PlatformActivityPage } from './pages/OverviewPage';
import { ProductCataloguePage, ProductApprovalsPage, CategoriesPage } from './pages/ProductsPage';
import { VendorDirectoryPage, VendorVerificationPage, VendorComplaintsPage, VendorProductsPage } from './pages/VendorsPage';
import { CustomerDirectoryPage, CustomerProfilesPage, CustomerSupportPage, CustomerActivityPage } from './pages/CustomersPage';
import { OrdersPage, OrderQueuePage, OrderDetailPage, ReturnsPage, OrderDisputesPage } from './pages/OrdersPage';
import { PaymentsPage, TransactionsPage, SettlementsPage, WithdrawalsPage, RefundsPage, FinanceReportsPage } from './pages/FinancePage';
import { DeliveriesPage, ShipmentTrackingPage, FailedDeliveriesPage, DeliveryChargesPage, DeliveryComplaintsPage } from './pages/LogisticsPage';
import { ChineseApprovalsPage, ChineseSellersPage, ChineseWithdrawalsPage } from './pages/ChineseSellersPage';
import { CouponsPage, CampaignsPage, BannersPage, FeaturesPage, FlashSalesPage, NotificationsPage, ReferralsPage } from './pages/PromotionsPage';
import { ReviewsPage, ReportedVendorsPage, SatisfactionPage } from './pages/TrustPage';
import { SalesReportPage, ProductPerformancePage, VendorPerformancePage, CustomerGrowthPage, AbandonedCartsPage, RevenueCommissionsPage } from './pages/ReportsPage';
import {
  HomepageContentPage,
  SiteInfoPage,
  FaqsPage,
  PoliciesPage,
  AdminAccountsPage,
  PermissionsPage,
  PaymentSettingsPage,
} from './pages/SettingsPage';

function SectionView({ section }: { section: SectionKey }) {
  switch (section) {
    case 'overview': return <OverviewPage />;
    case 'platform-activity': return <PlatformActivityPage />;
    case 'product-catalogue': return <ProductCataloguePage />;
    case 'product-approvals': return <ProductApprovalsPage />;
    case 'categories': return <CategoriesPage />;
    case 'vendor-directory': return <VendorDirectoryPage />;
    case 'vendor-verification': return <VendorVerificationPage />;
    case 'vendor-complaints': return <VendorComplaintsPage />;
    case 'vendor-products': return <VendorProductsPage />;
    case 'customer-directory': return <CustomerDirectoryPage />;
    case 'customer-profiles': return <CustomerProfilesPage />;
    case 'customer-support': return <CustomerSupportPage />;
    case 'customer-activity': return <CustomerActivityPage />;
    case 'orders': return <OrdersPage />;
    case 'order-queue': return <OrderQueuePage />;
    case 'order-detail': return <OrderDetailPage />;
    case 'returns': return <ReturnsPage />;
    case 'disputes': return <OrderDisputesPage />;
    case 'payments': return <PaymentsPage />;
    case 'transactions': return <TransactionsPage />;
    case 'settlements': return <SettlementsPage />;
    case 'withdrawals': return <WithdrawalsPage />;
    case 'refunds': return <RefundsPage />;
    case 'finance-reports': return <FinanceReportsPage />;
    case 'deliveries': return <DeliveriesPage />;
    case 'shipment-tracking': return <ShipmentTrackingPage />;
    case 'failed-deliveries': return <FailedDeliveriesPage />;
    case 'delivery-charges': return <DeliveryChargesPage />;
    case 'delivery-complaints': return <DeliveryComplaintsPage />;
    case 'chinese-approvals': return <ChineseApprovalsPage />;
    case 'chinese-sellers': return <ChineseSellersPage />;
    case 'chinese-withdrawals': return <ChineseWithdrawalsPage />;
    case 'coupons': return <CouponsPage />;
    case 'campaigns': return <CampaignsPage />;
    case 'banners': return <BannersPage />;
    case 'features': return <FeaturesPage />;
    case 'flash-sales': return <FlashSalesPage />;
    case 'notifications': return <NotificationsPage />;
    case 'referrals': return <ReferralsPage />;
    case 'reviews': return <ReviewsPage />;
    case 'reported-vendors': return <ReportedVendorsPage />;
    case 'satisfaction': return <SatisfactionPage />;
    case 'sales-report': return <SalesReportPage />;
    case 'product-performance': return <ProductPerformancePage />;
    case 'vendor-performance': return <VendorPerformancePage />;
    case 'customer-growth': return <CustomerGrowthPage />;
    case 'abandoned-carts': return <AbandonedCartsPage />;
    case 'revenue-commissions': return <RevenueCommissionsPage />;
    case 'homepage-content': return <HomepageContentPage />;
    case 'site-info': return <SiteInfoPage />;
    case 'faqs': return <FaqsPage />;
    case 'policies': return <PoliciesPage />;
    case 'admin-accounts': return <AdminAccountsPage />;
    case 'permissions': return <PermissionsPage />;
    case 'payment-settings': return <PaymentSettingsPage />;
  }
}

function Root() {
  const { signedIn, needsPassword, section, allowedSections } = useApp();

  if (!signedIn || section === 'login') {
    return <LoginPage />;
  }

  if (needsPassword || section === 'set-password') {
    return <SetPasswordPage />;
  }

  const allowed = allowedSections.includes(section);
  return (
    <AppShell>
      {allowed ? <SectionView section={section} /> : <DeniedState sectionKey={section} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Root />
    </AppProvider>
  );
}
