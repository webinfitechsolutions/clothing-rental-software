import React, { useEffect } from 'react';
import { Toaster } from 'sonner';
import { StoreProvider, useStore } from '@/context/StoreContext';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { GarmentDetailPage } from '@/pages/GarmentDetailPage';
import { QRScannerPage } from '@/pages/QRScannerPage';
import { QRTagManagementPage } from '@/pages/QRTagManagementPage';
import { BookingsPage } from '@/pages/BookingsPage';
import { CustomersPage } from '@/pages/CustomersPage';
import { ReturnsPage } from '@/pages/ReturnsPage';
import { CleaningPage } from '@/pages/CleaningPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { LoginPage } from '@/pages/LoginPage';

const RouterView: React.FC = () => {
  const { nav } = useStore();

  switch (nav.route) {
    case 'dashboard':
      return <DashboardPage />;
    case 'inventory':
      return <InventoryPage />;
    case 'garment-detail':
      return <GarmentDetailPage />;
    case 'scanner':
      return <QRScannerPage />;
    case 'bookings':
      return <BookingsPage />;
    case 'customers':
      return <CustomersPage />;
    case 'returns':
      return <ReturnsPage />;
    case 'cleaning':
      return <CleaningPage />;
    case 'qr-tags':
      return <QRTagManagementPage />;
    case 'reports':
      return <ReportsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

const AppContent: React.FC = () => {
  const { isAuthenticated, settings } = useStore();

  useEffect(() => {
    document.title = settings.businessName;
  }, [settings.businessName]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <AppShell>
      <RouterView />
    </AppShell>
  );
};

export function App() {
  return (
    <StoreProvider>
      <AppContent />
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          style: {
            borderRadius: '14px',
            border: '1px solid #E5DEC9',
            fontFamily: 'Plus Jakarta Sans, sans-serif',
          },
        }}
      />
    </StoreProvider>
  );
}

export default App;
