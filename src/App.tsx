import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, RequireAuth, RequireRole } from './components/AppShell';
import { ParkMitraProvider, useParkMitra } from './context/ParkMitraContext';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { SelectRolePage } from './pages/SelectRolePage';
import { DriverBookings } from './pages/driver/DriverBookings';
import { DriverDashboard } from './pages/driver/DriverDashboard';
import { DriverDiscover } from './pages/driver/DriverDiscover';
import { GeminiAssistantPage } from './pages/driver/GeminiAssistantPage';
import { ListingDetailsPage } from './pages/driver/ListingDetailsPage';
import { ParkRescuePage } from './pages/driver/ParkRescuePage';
import { VehicleProfilePage } from './pages/driver/VehicleProfilePage';
import { OwnerBookingsPage } from './pages/owner/OwnerBookingsPage';
import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { OwnerEarningsPage } from './pages/owner/OwnerEarningsPage';
import { OwnerListingsPage } from './pages/owner/OwnerListingsPage';
import { ParkPulsePage } from './pages/owner/ParkPulsePage';
import { ParkTrustPage } from './pages/owner/ParkTrustPage';

function SmartHomeRedirect() {
  const { currentUser } = useParkMitra();
  if (!currentUser) return <Navigate to="/auth" replace />;
  if (currentUser.activeRole === 'owner') return <Navigate to="/owner" replace />;
  if (currentUser.activeRole === 'driver') return <Navigate to="/driver" replace />;
  return <Navigate to="/select-role" replace />;
}

export function App() {
  return (
    <ParkMitraProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SmartHomeRedirect />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/select-role"
            element={
              <RequireAuth>
                <SelectRolePage />
              </RequireAuth>
            }
          />

          {/* Unified Application Shell */}
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            {/* Shared Profile & Role-Switching Route */}
            <Route path="/profile" element={<ProfilePage />} />

            {/* Driver Mode Routes */}
            <Route
              path="/driver"
              element={
                <RequireRole requiredRole="driver">
                  <DriverDashboard />
                </RequireRole>
              }
            />
            <Route
              path="/driver/discover"
              element={
                <RequireRole requiredRole="driver">
                  <DriverDiscover />
                </RequireRole>
              }
            />
            <Route
              path="/driver/listing/:id"
              element={
                <RequireRole requiredRole="driver">
                  <ListingDetailsPage />
                </RequireRole>
              }
            />
            <Route
              path="/driver/bookings"
              element={
                <RequireRole requiredRole="driver">
                  <DriverBookings />
                </RequireRole>
              }
            />
            <Route
              path="/driver/vehicles"
              element={
                <RequireRole requiredRole="driver">
                  <VehicleProfilePage />
                </RequireRole>
              }
            />
            <Route
              path="/driver/rescue"
              element={
                <RequireRole requiredRole="driver">
                  <ParkRescuePage />
                </RequireRole>
              }
            />
            <Route
              path="/driver/assistant"
              element={
                <RequireRole requiredRole="driver">
                  <GeminiAssistantPage />
                </RequireRole>
              }
            />

            {/* Parking Owner Mode Routes (Protected from Driver role) */}
            <Route
              path="/owner"
              element={
                <RequireRole requiredRole="owner">
                  <OwnerDashboard />
                </RequireRole>
              }
            />
            <Route
              path="/owner/listings"
              element={
                <RequireRole requiredRole="owner">
                  <OwnerListingsPage />
                </RequireRole>
              }
            />
            <Route
              path="/owner/bookings"
              element={
                <RequireRole requiredRole="owner">
                  <OwnerBookingsPage />
                </RequireRole>
              }
            />
            <Route
              path="/owner/earnings"
              element={
                <RequireRole requiredRole="owner">
                  <OwnerEarningsPage />
                </RequireRole>
              }
            />
            <Route
              path="/owner/trust"
              element={
                <RequireRole requiredRole="owner">
                  <ParkTrustPage />
                </RequireRole>
              }
            />
            <Route
              path="/owner/analytics"
              element={
                <RequireRole requiredRole="owner">
                  <ParkPulsePage />
                </RequireRole>
              }
            />
          </Route>

          <Route path="*" element={<SmartHomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </ParkMitraProvider>
  );
}

export default App;
