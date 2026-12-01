import { Layout } from 'antd';
import { DownOutlined, RightOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRkkStore } from '../stores/useRkkStore';

const { Header, Sider, Content } = Layout;

interface Leaf {
  key: string;
  label: string;
}

interface NavChild {
  key: string;
  label: string;
  children?: Leaf[];
}

interface Section {
  key: string;
  label: string;
  children: NavChild[];
}

const NAV: Section[] = [
  {
    key: 'sec-perencanaan',
    label: 'PERENCANAAN',
    children: [{ key: '/dashboard', label: 'Dashboard Pimpinan' }],
  },
  {
    key: 'sec-penganggaran',
    label: 'PENGGARANAN',
    children: [
      {
        key: 'grp-ruh',
        label: 'RUH',
        children: [
          { key: '/penganggaran/belanja', label: 'Belanja' },
          { key: '/pendapatan', label: 'Pendapatan' },
          { key: '/hibah', label: 'Hibah' },
        ],
      },
      {
        key: 'grp-pagu',
        label: 'Pagu',
        children: [
          { key: '/kontrol-pagu', label: 'Kontrol Pagu' },
          { key: '/pagu-ppk', label: 'Pagu per PPK' },
        ],
      },
      { key: '/sbm', label: 'SBK / SBM' },
      { key: '/rkakl', label: 'RKAKL' },
      { key: '/kegiatan', label: 'Kegiatan RKAKL' },
      { key: '/adk', label: 'ADK' },
    ],
  },
  {
    key: 'sec-pelaksanaan',
    label: 'PELAKSANAAN',
    children: [{ key: '/rpd', label: 'RPD Bulanan' }],
  },
  {
    key: 'sec-monitoring',
    label: 'MONITORING',
    children: [
      { key: '/persetujuan', label: 'Persetujuan' },
      { key: '/rekapitulasi', label: 'Rekapitulasi' },
      { key: '/kemiripan', label: 'Klaster Kegiatan' },
    ],
  },
  {
    key: 'sec-laporan',
    label: 'LAPORAN',
    children: [{ key: '/master', label: 'Master Data' }],
  },
];

export default function SaktiShell({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const loc = useLocation();
  const { tahun, satkerKode, backendOnline, loading } = useRkkStore();
  const [open, setOpen] = useState<string[]>(['sec-penganggaran']);

  const toggle = (key: string) =>
    setOpen((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="sakti-topbar">
        <div className="brand-box">
          <div className="brand-mark">RKK</div>
          <div>
            <div className="brand-name">e-RKK PENS</div>
            <div className="brand-sub">Sistem Perencanaan Anggaran</div>
          </div>
        </div>
        <div className="tb-item">
          <span className="tb-label">UNIT KERJA</span>
          <span className="tb-value">Politeknik Elektronika Negeri Surabaya (PENS)</span>
        </div>
        <div className="tb-item">
          <span className="tb-label">KODE SATKER</span>
          <span className="tb-value">{satkerKode}</span>
        </div>
        <div className="tb-item">
          <span className="tb-label">TAHUN ANGGARAN</span>
          <span className="tb-value gold">{tahun}</span>
        </div>
        <div className="tb-spacer" />
        <div className="tb-item" style={{ borderLeft: 'none', alignItems: 'flex-end' }}>
          <span className="tb-label">DATABASE</span>
          <span
            className="role-badge"
            style={{ background: backendOnline ? '#1a6b30' : '#b45309' }}
            title={backendOnline ? 'Tersambung ke PostgreSQL (container rkk-pg) — semua input tersimpan' : 'Backend mati — jalankan: php artisan serve --port=3001 + docker start rkk-pg'}
          >
            {loading ? 'SYNC…' : backendOnline ? '● POSTGRESQL' : '○ MOCK'}
          </span>
        </div>
        <div className="tb-item" style={{ borderLeft: 'none', alignItems: 'flex-end' }}>
          <span className="tb-label">PERAN / ROLE</span>
          <span className="role-badge">OPERATOR</span>
        </div>
        <div className="user-chip">
          <div className="avatar">HK</div>
          <div>
            <div className="user-name">Hendra Kusuma</div>
            <div className="user-mail">hendra.k@pens.ac.id</div>
          </div>
        </div>
      </Header>
      <Layout>
        <Sider width={208} className="sakti-sider">
          <div className="nav-head">MENU NAVIGASI</div>
          <div className="nav-body">
            {NAV.map((sec) => {
              const isOpen = open.includes(sec.key);
              return (
                <div key={sec.key}>
                  <button className="nav-section" onClick={() => toggle(sec.key)}>
                    <span>{sec.label}</span>
                    <span className="chev">{isOpen ? <DownOutlined /> : <RightOutlined />}</span>
                  </button>
                  {isOpen && (
                    <div className="nav-children">
                      {sec.children.map((ch) =>
                        ch.children ? (
                          <div key={ch.key}>
                            <div className="nav-group">⌄ {ch.label}</div>
                            {ch.children.map((leaf) => (
                              <button
                                key={leaf.key}
                                className={`nav-leaf${loc.pathname === leaf.key ? ' active' : ''}`}
                                onClick={() => nav(leaf.key)}
                              >
                                → {leaf.label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <button
                            key={ch.key}
                            className={`nav-leaf${loc.pathname === ch.key ? ' active' : ''}`}
                            onClick={() => nav(ch.key)}
                          >
                            ☰ {ch.label}
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="sider-foot">
            e-RKK v2.4.1
            <br />© 2026 PENS
          </div>
        </Sider>
        <Layout>
          <Content className="sakti-content">{children}</Content>
        </Layout>
      </Layout>
    </Layout>
  );
}
