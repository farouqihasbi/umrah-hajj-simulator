'use client'
import { HOTELS, floorOfZone, hotelOfZone } from '../data/hotels'
import { ROOM_LABEL, liftFloors } from '../logic/hotel'
import { groupRooming, type HotelId } from '../logic/rooming'
import { useGame } from '../state/store'

/** hasil check-in: kartu kamar, nomor kamar, lantai, teman sekamar, dan rooming list rombongan beridentitas (`logic/rooming.ts`) */
export function CheckInScreen() {
  const stay = useGame((s) => s.stay)
  const name = useGame((s) => s.avatar.name)
  const female = useGame((s) => s.gender === 'wanita')
  const set = useGame((s) => s.set)
  const h = Object.values(HOTELS).find((x) => x.id === stay?.hotel)
  if (!stay || !h) return null
  const rows = groupRooming(h.id as HotelId, name, female)
  return (
    <div className="overlay book-overlay">
      <div className="panel book checkin" role="dialog" aria-label="Check-in hotel">
        <p className="eyebrow">Resepsionis · {h.name}</p>
        <h2>Check-in selesai</h2>
        <p className="lead">Nama Anda ditemukan di rooming list rombongan. Ini kartu kamar Anda.</p>
        <div className="keycard" data-room={stay.room}>
          <span className="label">Kartu kamar</span>
          <b>{stay.room}</b>
          <span>Lantai {stay.floor} · {ROOM_LABEL[stay.type]}</span>
          <span>{name.trim() || 'Jamaah'}</span>
        </div>
        <div className="card">
          <span className="label">Teman sekamar (rombongan Anda)</span>
          <div className="meaning">{stay.mates.length ? stay.mates.join(', ') : 'Tidak ada: Anda mendapat kamar tersendiri.'}</div>
        </div>
        <h3>Rooming list rombongan</h3>
        <div className="rooming">
          {rows.map((r) => (
            <div key={r.room} className={r.mine ? 'row mine' : 'row'}>
              <span><b>{r.room}</b> · {r.type === 'family' ? 'keluarga' : r.women ? 'wanita' : 'pria'}</span>
              <span>{r.guests.join(', ')}</span>
            </div>
          ))}
        </div>
        <div className="menu-list">
          <button className="btn primary" onClick={() => set({ checkOpen: false })}>Terima kartu kamar</button>
        </div>
        <p className="note">Rooming list ini memuat rombongan fiktif yang sama dengan yang Anda temui di perjalanan; nama, nomor kamar dan lantai adalah data contoh untuk latihan. Tidak ada data jamaah sungguhan dan tidak terhubung ke sistem Kloterin.id. Lift kamar ada di sisi timur lobi.</p>
      </div>
    </div>
  )
}

/** panel lift: pilih lantai; lantai kamar hanya terbuka dengan kartu kamar hotel ini */
export function LiftPanel() {
  const zone = useGame((s) => s.zone)
  const stay = useGame((s) => s.stay)
  const travelTo = useGame((s) => s.travelTo)
  const set = useGame((s) => s.set)
  const h = hotelOfZone(zone)
  if (!h) return null
  const at = floorOfZone(h, zone)
  const go = (floor: number) => (floor === 0 ? travelTo(h.lobby as never, 'lift', h.lobbyArrive) : travelTo(h.corridor as never, 'lift', h.corridorArrive))
  return (
    <div className="overlay">
      <div className="panel lift-panel" role="dialog" aria-label="Panel lift">
        <p className="eyebrow">Lift · {h.name}</p>
        <h2>Pilih lantai</h2>
        <div className="lift-now" aria-live="polite">{at === 0 ? 'L' : at}</div>
        <div className="menu-list">
          {liftFloors(h, stay, at).map((f) => (
            <button key={f.floor} className={f.enabled ? 'btn primary' : 'btn'} disabled={!f.enabled} data-floor={f.floor} onClick={() => go(f.floor)}>
              {f.label}<small>{f.note}</small>
            </button>
          ))}
          <button className="btn" onClick={() => set({ liftOpen: false })}>Batal</button>
        </div>
        <p className="note">Nomor lantai adalah simulasi. Pintu lift menutup otomatis setelah lantai dipilih.</p>
      </div>
    </div>
  )
}
