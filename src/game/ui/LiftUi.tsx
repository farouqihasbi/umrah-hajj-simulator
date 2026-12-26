'use client'
import { callLift, liftDef, type LiftId } from '../logic/haramLift'
import { useGame } from '../state/store'

/** tombol panggil di depan pintu lift Masjidil Haram dan panel lantai di dalam kabinnya */
export function LiftUi() {
  const spot = useGame((s) => s.spot), interact = useGame((s) => s.interact)
  const [phase, floor, ind, id, here] = useGame((s) => s.liftView).split('|') as [string, string, string, LiftId, string]
  if (spot === 'lift') return floor === here && phase === 'open'
    ? <div className="interact lift-hint" role="status">Pintu lift terbuka. Masuk ke kabin.</div>
    : <button className="interact" onClick={interact}>{phase === 'moving' || (floor !== here && phase !== 'closed') ? `Lift sedang menuju · ${ind}` : 'Panggil lift'} <kbd>E</kbd></button>
  if (spot !== 'liftIn') return null
  return (
    <div className="lift-panel" role="group" aria-label="Panel lift">
      <span className="lift-ind" aria-live="polite">{ind}</span>
      {liftDef(id).floors.map((name, f) => (
        <button key={name} className={Number(floor) === f && phase !== 'moving' ? 'on' : ''} disabled={phase === 'moving' || Number(floor) === f} onClick={() => callLift(f, id)}>{name}</button>
      ))}
      <small>{phase === 'moving' ? 'Lift bergerak…' : phase === 'closing' ? 'Pintu menutup…' : 'Pilih lantai tujuan'}</small>
    </div>
  )
}
