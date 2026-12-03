import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Artist } from './pages/Artist';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { NotFound } from './pages/NotFound';
import { Register } from './pages/Register';
import { Works } from './pages/Works';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { AdminPaintings } from './pages/AdminPaintings';
import { AdminSettings } from './pages/AdminSettings';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="works" element={<Works />} />
        <Route path="artist" element={<Artist />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="admin/paintings" element={<AdminPaintings />} />
        <Route path="admin/settings" element={<AdminSettings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}