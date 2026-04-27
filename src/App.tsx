import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Header } from './components/Header';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Home } from './pages/Home';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { QR } from './pages/QR';
import { Settings } from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        {/* Rutas públicas — trabajadores */}
        <Route path="/"        element={<Home />} />
        <Route path="/qr"      element={<QR />} />
        <Route path="/login"   element={<Login />} />
        <Route path="/settings" element={<Settings />} />

        {/* Ruta protegida — solo admin autenticado */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
