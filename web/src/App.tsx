import { Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { Demo } from './pages/Demo';
import { Home } from './pages/Home';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/demo" element={<Demo />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
