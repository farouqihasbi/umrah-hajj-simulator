'use client'
import { useMemo, useState } from 'react'
import { SAMPLE_MW, SAMPLE_PILGRIMS, SAMPLE_SCHEDULE, SAMPLE_TL } from '../data/managerSample'
import { MANAGER_TASKS, busManifest, roomingList, roomingProblems } from '../logic/manager'
import { useGame } from '../state/store'

const TABS = ['Paket', 'Jamaah', 'Rooming', 'Bus & petugas', 'Jadwal'] as const
type Tab = (typeof TABS)[number]

/** dasbor operasional peran Travel Manager: seluruhnya data contoh yang tersimpan di perangkat ini */
export function ManagerScreen() {
  const mgr = useGame((s) => s.mgr), done = useGame((s) => s.progress.manager)
  const set = useGame((s) => s.set), markTask = useGame((s) => s.markTask)
  // alat uji: ?tab=Rooming membuka tab tertentu
  const [tab, setTab] = useState<Tab>(() => { const q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') : null; return TABS.find((t) => t === q) ?? 'Paket' })
  const put = (p: Partial<typeof mgr>) => set({ mgr: { ...mgr, ...p } })
  const rooms = useMemo(() => roomingList(SAMPLE_PILGRIMS, mgr.cap), [mgr.cap])
  const problems = useMemo(() => roomingProblems(SAMPLE_PILGRIMS, rooms, mgr.cap), [rooms, mgr.cap])
  const manifest = useMemo(() => busManifest(SAMPLE_PILGRIMS, mgr.buses, mgr.seats), [mgr.buses, mgr.seats])
  const staffed = manifest.buses.length > 0 && manifest.buses.every((b) => mgr.assign[b.no]?.tl && mgr.assign[b.no]?.mw)
  const men = SAMPLE_PILGRIMS.filter((p) => p.sex === 'L').length
  return (
    <div className="overlay book-overlay">
      <div className="panel map-panel mgr">
        <div className="book-head">
          <h2>Dasbor Travel Manager</h2>
          <button className="btn primary" onClick={() => set({ mgrOpen: false })}>Tutup</button>
        </div>
        <p className="note">Data contoh untuk latihan. Tidak terhubung dengan Kloterin.id dan tidak memuat data jamaah sungguhan; semuanya tersimpan di perangkat ini.</p>
        <div className="seg mgr-tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>

        {tab === 'Paket' && (
          <div className="mgr-body">
            <label className="cert-name"><span className="label">Nama paket</span>
              <input type="text" value={mgr.pkg} maxLength={60} placeholder="mis. Umrah Reguler 9 Hari" onChange={(e) => put({ pkg: e.target.value })} /></label>
            <div className="quality"><span className="label">Kapasitas kamar hotel</span>
              <div className="seg">{[2, 3, 4].map((c) => <button key={c} className={mgr.cap === c ? 'on' : ''} aria-pressed={mgr.cap === c} onClick={() => put({ cap: c })}>{c} orang</button>)}</div></div>
            <div className="quality"><span className="label">Jumlah bus</span>
              <div className="seg">{[1, 2, 3].map((c) => <button key={c} className={mgr.buses === c ? 'on' : ''} aria-pressed={mgr.buses === c} onClick={() => put({ buses: c })}>{c} bus</button>)}</div></div>
            <div className="quality"><span className="label">Kursi per bus</span>
              <div className="seg">{[20, 30, 45].map((c) => <button key={c} className={mgr.seats === c ? 'on' : ''} aria-pressed={mgr.seats === c} onClick={() => put({ seats: c })}>{c} kursi</button>)}</div></div>
            <button className="btn primary" disabled={!mgr.pkg.trim()} onClick={() => markTask('paket')}>{done.includes('paket') ? '✓ Paket tersimpan' : 'Simpan paket'}</button>
            <h3 className="role-name">Tugas pengelolaan</h3>
            <ul className="mgr-list">{MANAGER_TASKS.map((t) => <li key={t.id} className={done.includes(t.id) ? 'done' : ''}>{done.includes(t.id) ? '✓ ' : '○ '}{t.label}</li>)}</ul>
          </div>
        )}

        {tab === 'Jamaah' && (
          <div className="mgr-body">
            <p className="lead">{SAMPLE_PILGRIMS.length} jamaah contoh: {men} pria, {SAMPLE_PILGRIMS.length - men} wanita.</p>
            <div className="mgr-scroll"><table className="mgr-table"><thead><tr><th>No</th><th>Nama</th><th>L/P</th><th>Keluarga</th></tr></thead>
              <tbody>{SAMPLE_PILGRIMS.map((p) => <tr key={p.id}><td>{p.id}</td><td>{p.name}</td><td>{p.sex}</td><td>{p.family ? `Keluarga ${p.family}` : 'Sendiri'}</td></tr>)}</tbody></table></div>
          </div>
        )}

        {tab === 'Rooming' && (
          <div className="mgr-body">
            <p className="lead">{rooms.length} kamar untuk kapasitas {mgr.cap} orang: {rooms.filter((r) => r.type === 'Keluarga').length} keluarga, {rooms.filter((r) => r.type === 'Pria').length} pria, {rooms.filter((r) => r.type === 'Wanita').length} wanita.</p>
            <p className="note">Aturan: satu keluarga yang muat mendapat kamar keluarga; selain itu pria dan wanita dipisah. {problems.length ? `Masalah: ${problems.join('; ')}.` : 'Pemeriksaan: tidak ada masalah.'}</p>
            <div className="mgr-scroll"><table className="mgr-table"><thead><tr><th>Kamar</th><th>Jenis</th><th>Penghuni</th></tr></thead>
              <tbody>{rooms.map((r) => <tr key={r.no}><td>{r.no}</td><td>{r.type}</td><td>{r.members.map((p) => p.name).join(', ')}</td></tr>)}</tbody></table></div>
            <button className="btn primary" disabled={problems.length > 0} onClick={() => markTask('rooming')}>{done.includes('rooming') ? '✓ Rooming list diterbitkan' : 'Terbitkan rooming list'}</button>
          </div>
        )}

        {tab === 'Bus & petugas' && (
          <div className="mgr-body">
            <p className="lead">{manifest.buses.length} bus × {mgr.seats} kursi. {manifest.left.length ? `${manifest.left.length} jamaah belum mendapat kursi: tambah bus atau kursi di tab Paket.` : 'Semua jamaah mendapat kursi.'}</p>
            {manifest.buses.map((b) => (
              <div key={b.no} className="mgr-bus">
                <b>Bus {b.no} · {b.members.length} dari {b.seats} kursi</b>
                <div className="mgr-pick">
                  <label>Tour Leader <select value={mgr.assign[b.no]?.tl ?? ''} onChange={(e) => put({ assign: { ...mgr.assign, [b.no]: { tl: e.target.value, mw: mgr.assign[b.no]?.mw ?? '' } } })}><option value="">— pilih —</option>{SAMPLE_TL.map((n) => <option key={n}>{n}</option>)}</select></label>
                  <label>Mutawwif <select value={mgr.assign[b.no]?.mw ?? ''} onChange={(e) => put({ assign: { ...mgr.assign, [b.no]: { tl: mgr.assign[b.no]?.tl ?? '', mw: e.target.value } } })}><option value="">— pilih —</option>{SAMPLE_MW.map((n) => <option key={n}>{n}</option>)}</select></label>
                </div>
                <p className="note">{b.members.map((p) => p.name).join(', ') || 'Kosong'}</p>
              </div>
            ))}
            <div className="menu-list">
              <button className="btn primary" disabled={manifest.left.length > 0 || !manifest.buses.length} onClick={() => markTask('manifest')}>{done.includes('manifest') ? '✓ Manifest bus diterbitkan' : 'Terbitkan manifest bus'}</button>
              <button className="btn" disabled={!staffed} onClick={() => markTask('petugas')}>{done.includes('petugas') ? '✓ Petugas ditugaskan' : 'Sahkan penugasan petugas (tiap bus perlu Tour Leader dan mutawwif)'}</button>
            </div>
          </div>
        )}

        {tab === 'Jadwal' && (
          <div className="mgr-body">
            <div className="mgr-scroll"><table className="mgr-table"><thead><tr><th>Hari</th><th>Kegiatan</th></tr></thead>
              <tbody>{SAMPLE_SCHEDULE.map(([d, a]) => <tr key={d}><td>{d}</td><td>{a}</td></tr>)}</tbody></table></div>
            <p className="note">Jadwal contoh mengikuti kegiatan yang sudah ada di permainan. Jadwal ibadah yang sebenarnya ditetapkan penyelenggara dan pembimbing.</p>
            <button className="btn primary" onClick={() => markTask('jadwal')}>{done.includes('jadwal') ? '✓ Jadwal disahkan' : 'Sahkan jadwal'}</button>
          </div>
        )}
      </div>
    </div>
  )
}
