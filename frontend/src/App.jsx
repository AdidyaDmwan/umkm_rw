import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Beranda from './pages/Beranda'
import DetailUmkm from './pages/DetailUmkm'
import DetailProduk from './pages/DetailProduk'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Beranda />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/umkm/:id" element={<DetailUmkm />} />
      <Route path="/produk/:id" element={<DetailProduk />} />
    </Routes>
  )
}

export default App