import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import DashBoard from "./pages/DashBoard";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import AdminUsers from "./pages/AdminUsers";
import Bulletins from "./pages/Bulletins";
import BulletinCompose from "./pages/BulletinCompose";
import Account from "./pages/Account";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ContentPanel from "./components/layout/ContentPanel";
import ConfirmProvider from "./components/ui/ConfirmProvider";
import { ADMIN_ROLES, AUTHOR_ROLES } from "./lib/config/navItems";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        {/* confirm() dialogs for every page (instead of window.confirm) */}
        <ConfirmProvider>
          <Routes>
            {/* Everything nested in "/" keeps the dashboard (and the map)
              mounted, so moving between these pages never reloads the map */}
            <Route path="/" element={<DashBoard />}>
              {/* Login: a modal over the dashboard */}
              <Route path="login" element={<Login />} />

              {/* Full pages drawn over the map area */}
              <Route element={<ContentPanel />}>
                {/* Bulletins: open to guests too (published ones are public) */}
                <Route path="bulletins" element={<Bulletins />} />

                {/* Composing: authors only (ADMIN, USER) */}
                <Route element={<ProtectedRoute allowedRoles={AUTHOR_ROLES} />}>
                  <Route path="bulletins/new" element={<BulletinCompose />} />
                  {/* One of the author's drafts (step 2.11) */}
                  <Route
                    path="bulletins/:id/edit"
                    element={<BulletinCompose />}
                  />
                </Route>

                {/* Own account: any logged-in user (step 3.3) */}
                <Route element={<ProtectedRoute />}>
                  <Route path="account" element={<Account />} />
                </Route>

                {/* Admin area: every nested route requires an admin role */}
                <Route element={<ProtectedRoute allowedRoles={ADMIN_ROLES} />}>
                  <Route path="admin/users" element={<AdminUsers />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </ConfirmProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
