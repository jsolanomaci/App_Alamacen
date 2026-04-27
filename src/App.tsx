import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Header } from './components/Header';
import { Home } from './pages/Home';
import { Dashboard } from './pages/Dashboard';
import { QR } from './pages/QR';
import { Settings } from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/"          element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/qr"        element={<QR />} />
        <Route path="/settings"  element={<Settings />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
