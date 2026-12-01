import { ConfigProvider } from 'antd';
import idID from 'antd/locale/id_ID';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useEffect } from 'react';
import SaktiShell from './components/SaktiShell';
import { useRkkStore } from './stores/useRkkStore';
import ErrorBoundary from './components/ErrorBoundary';
import BelanjaUsulan from './pages/BelanjaUsulan';
import Dashboard from './pages/Dashboard';
import Persetujuan from './pages/Persetujuan';
import Rekapitulasi from './pages/Rekapitulasi';
import Kemiripan from './pages/Kemiripan';
import KegiatanPage from './pages/Kegiatan';
import SimplePage from './pages/SimplePage';

const queryClient = new QueryClient();

export default function App() {
  const refresh = useRkkStore((s) => s.refresh);
  // Tarik data dari SQLite lokal saat aplikasi dibuka.
  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        locale={idID}
        theme={{
          token: {
            fontSize: 12,
            controlHeight: 26,
            borderRadius: 3,
            colorPrimary: '#1c2f5e',
          },
          components: {
            Table: { headerBg: '#1c2f5e', headerColor: '#fff' },
          },
        }}
      >
        <HashRouter>
          <ErrorBoundary>
          <SaktiShell>
            <Routes>
              <Route path="/" element={<Navigate to="/penganggaran/belanja" replace />} />
              <Route path="/penganggaran/belanja" element={<BelanjaUsulan />} />
              <Route
                path="/pendapatan"
                element={<SimplePage title="RUH Pendapatan" note="Placeholder — struktur sama seperti Belanja, diisi setelah revisi dospem." />}
              />
              <Route
                path="/hibah"
                element={<SimplePage title="RUH Hibah" note="Placeholder — struktur sama seperti Belanja, diisi setelah revisi dospem." />}
              />
              <Route
                path="/rkakl"
                element={<SimplePage title="RKAKL" note="Placeholder — impor data RKAKL resmi (menyusul setelah backend Laravel)." />}
              />
              <Route
                path="/adk"
                element={<SimplePage title="ADK" note="Placeholder — Arsip Data Komputer (menyusul setelah backend Laravel)." />}
              />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/persetujuan" element={<Persetujuan />} />
              <Route path="/rekapitulasi" element={<Rekapitulasi />} />
              <Route path="/kemiripan" element={<Kemiripan />} />
              <Route path="/kegiatan" element={<KegiatanPage />} />
              <Route
                path="/kontrol-pagu"
                element={<SimplePage title="Kontrol Pagu" note="Prototipe: validasi total usulan vs pagu RKAKL per node (menyusul setelah revisi dospem)." />}
              />
              <Route
                path="/pagu-ppk"
                element={<SimplePage title="Pagu per PPK" note="Placeholder — diisi setelah struktur backend Laravel fix." />}
              />
              <Route
                path="/sbm"
                element={<SimplePage title="SBK / SBM" note="Placeholder master Standar Biaya — mengacu SBM Kemenkeu." />}
              />
              <Route
                path="/rpd"
                element={<SimplePage title="RPD Bulanan" note="Placeholder Rencana Penarikan Dana bulanan." />}
              />
              <Route
                path="/master"
                element={<SimplePage title="Master Data" note="Kelola Program, Kegiatan, KRO, RO, Komponen, Sub Komponen, Akun, Unit Kerja, Tahun Anggaran (menyusul)." />}
              />
            </Routes>
          </SaktiShell>
          </ErrorBoundary>
        </HashRouter>
      </ConfigProvider>
    </QueryClientProvider>
  );
}
