import { Video } from "@remotion/media";
import { AbsoluteFill, CanvasImage, Composition, Easing, Interactive, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Film tanpa suara dan tanpa teks untuk layar pertama simulator (public/assets/beranda/v2/pembuka-*.mp4), berulang tanpa sambungan terlihat.
 * Perpindahannya satu lingkaran emas yang digambar berlawanan arah jarum jam seperti arah tawaf, lalu membuka tempat berikutnya.
 * Bahan ada di public/halaman/ dan tidak ikut di git; cara membuatnya di tools/beranda/README.md.
 */
export const LINGKAR = 26;
const TERBANG = 156, DIAM = 66, GAMBAR = 13;
const TEMPAT = ["atas", "masaa", "nabawi", "arafah"];
const PANJANG = TERBANG + DIAM * TEMPAT.length;
type Ukuran = { ukuran: "lebar" | "tegak" };
const jepit = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** membuka isinya dari lingkaran di tengah: garis emas digambar dulu, lalu melebar memenuhi layar */
export const Lingkar: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const kecil = Math.min(width, height) * 0.2, penuh = Math.hypot(width, height) / 2 + 12;
  const r = interpolate(frame, [GAMBAR, LINGKAR], [kecil, penuh], { ...jepit, easing: Easing.bezier(0.7, 0, 0.25, 1) });
  const isi = interpolate(frame, [GAMBAR - 5, GAMBAR + 1], [0, 1], jepit), keliling = 2 * Math.PI * r;
  return (
    <AbsoluteFill name="Lingkaran">
      <AbsoluteFill name="Isi" style={{ opacity: isi, clipPath: frame < LINGKAR ? `circle(${r}px at 50% 50%)` : undefined }}>{children}</AbsoluteFill>
      {frame < LINGKAR && (
        <svg width={width} height={height} style={{ position: "absolute" }}>
          <circle
            cx={width / 2} cy={height / 2} r={r} fill="none" stroke="#d4a646" strokeWidth={Math.min(width, height) * 0.008} strokeLinecap="round"
            strokeDasharray={keliling} strokeDashoffset={interpolate(frame, [0, GAMBAR], [keliling, 0], { ...jepit, easing: Easing.bezier(0.45, 0, 0.3, 1) })}
            transform={`translate(${width} 0) scale(-1 1) rotate(-90 ${width / 2} ${height / 2})`}
          />
        </svg>
      )}
    </AbsoluteFill>
  );
};

const Foto: React.FC<{ file: string; putar: boolean }> = ({ file, putar }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const lama = DIAM + LINGKAR;
  return (
    <Interactive.Div
      name="Gerak kamera"
      style={{
        position: "absolute", inset: 0,
        scale: interpolate(frame, [0, lama], putar ? [1.2, 1.1] : [1.02, 1.13], { ...jepit, output: "perceptual-scale" }),
        rotate: interpolate(frame, [0, lama], putar ? ["3deg", "-3deg"] : ["0deg", "0deg"], jepit),
      }}
    >
      <CanvasImage src={staticFile(file)} width={width} height={height} fit="cover" />
    </Interactive.Div>
  );
};

const Halaman: React.FC<Ukuran> = ({ ukuran }) => (
  <AbsoluteFill style={{ backgroundColor: "#04100d" }}>
    <Sequence name="Terbang ke mataf" durationInFrames={TERBANG + LINGKAR}>
      <Video src={staticFile(`halaman/terbang-${ukuran}.mp4`)} muted objectFit="cover" style={{ width: "100%", height: "100%" }} />
    </Sequence>
    {TEMPAT.map((t, i) => (
      <Sequence key={t} name={t} from={TERBANG + DIAM * i - LINGKAR} durationInFrames={DIAM + LINGKAR}>
        <Lingkar><Foto file={`halaman/${ukuran}-${t}.jpg`} putar={t === "atas"} /></Lingkar>
      </Sequence>
    ))}
    <Sequence name="Kembali ke awal" from={PANJANG - LINGKAR}>
      <Lingkar><CanvasImage src={staticFile(`halaman/${ukuran}-awal.jpg`)} width={ukuran === "lebar" ? 1280 : 648} height={ukuran === "lebar" ? 720 : 1152} fit="cover" /></Lingkar>
    </Sequence>
  </AbsoluteFill>
);

export const HalamanLebar = () => <Composition id="HalamanLebar" component={Halaman} defaultProps={{ ukuran: "lebar" }} durationInFrames={PANJANG} fps={24} width={1280} height={720} />;
export const HalamanTegak = () => <Composition id="HalamanTegak" component={Halaman} defaultProps={{ ukuran: "tegak" }} durationInFrames={PANJANG} fps={24} width={648} height={1152} />;
