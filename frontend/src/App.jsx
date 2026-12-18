import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Beranda from './pages/Beranda'
import DetailUmkm from './pages/DetailUmkm'
import DetailProduk from './pages/DetailProduk'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import Acara from './pages/Acara'
import Akun from './pages/Akun'
import GantiPassword from './pages/GantiPassword'
import UbahProfil from './pages/UbahProfil'
import Privasi from './pages/Privasi'
import Favorit from './pages/Favorit'
import Peta from './pages/Peta'
import ScrollToTop from './components/ScrollToTop'

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
      <Route path="/" element={<Beranda />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/umkm/:id" element={<DetailUmkm />} />
      <Route path="/produk/:id" element={<DetailProduk />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/acara" element={<Acara />} />
      <Route path="/acara/:id" element={<Acara />} />
      <Route path="/akun" element={<Akun />} />
      <Route path="/akun/password" element={<GantiPassword />} />
      <Route path="/akun/profil" element={<UbahProfil />} />
      <Route path="/privasi" element={<Privasi />} />
      <Route path="/favorit" element={<Favorit />} />
      <Route path="/peta" element={<Peta />} />
      </Routes>
    </>
  )
}

export default App