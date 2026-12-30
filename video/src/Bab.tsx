import { Video } from "@remotion/media";
import { AbsoluteFill, Composition, Folder, Sequence, staticFile } from "remotion";
import { LINGKAR, Lingkar } from "./Halaman";

/**
 * Film pembuka tiap bab (public/assets/bab/v1/c1-lebar.mp4, ...): dua adegan bergerak tanpa suara dan tanpa teks; judul babnya ditulis oleh permainan.
 * Perpindahannya lingkaran emas yang sama dengan halaman pembuka. Adegan pertama dibuka lagi di akhir film dan film mulai tepat sesudah lingkarannya,
 * jadi putaran berikutnya bersambung. Bahan ada di public/bab/ dan tidak ikut di git; cara membuatnya di tools/bab/README.md.
 */
const ADEGAN = 108;
const PANJANG = 2 * (ADEGAN - LINGKAR);
type Isi = { bab: string; ukuran: "lebar" | "tegak" };

const Adegan: React.FC<{ file: string; mulai?: number }> = ({ file, mulai = 0 }) => (
  <Video src={staticFile(file)} trimBefore={mulai} muted objectFit="cover" style={{ width: "100%", height: "100%" }} />
);

const Bab: React.FC<Isi> = ({ bab, ukuran }) => (
  <AbsoluteFill style={{ backgroundColor: "#0a3a33" }}>
    <Sequence name="Adegan pertama" durationInFrames={ADEGAN - LINGKAR}>
      <Adegan file={`bab/${bab}a-${ukuran}.mp4`} mulai={LINGKAR} />
    </Sequence>
    <Sequence name="Adegan kedua" from={ADEGAN - 2 * LINGKAR} durationInFrames={ADEGAN}>
      <Lingkar><Adegan file={`bab/${bab}b-${ukuran}.mp4`} /></Lingkar>
    </Sequence>
    <Sequence name="Kembali ke adegan pertama" from={PANJANG - LINGKAR} durationInFrames={LINGKAR}>
      <Lingkar><Adegan file={`bab/${bab}a-${ukuran}.mp4`} /></Lingkar>
    </Sequence>
  </AbsoluteFill>
);

export const FilmBab = () => (
  <Folder name="Bab">
    {["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"].flatMap((bab) => (["lebar", "tegak"] as const).map((ukuran) => (
      <Composition key={`${bab}-${ukuran}`} id={`Bab-${bab}-${ukuran}`} component={Bab} defaultProps={{ bab, ukuran }} durationInFrames={PANJANG} fps={24} width={ukuran === "lebar" ? 1024 : 576} height={ukuran === "lebar" ? 576 : 1024} />
    )))}
  </Folder>
);
