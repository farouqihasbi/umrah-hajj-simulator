import { Video } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";
import { AbsoluteFill, Composition, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Film pembuatan muqarnas mihrab Masjid Quba: permukaan NURBS terpasang tingkat demi tingkat (Blender), dilihat dari dekat, lalu sebelum dan sesudahnya di dalam simulator.
 * Bahannya di public/ukiran dan tidak ikut di git; cara membuatnya di README.md. Tanpa suara, tanpa tokoh, tanpa ayat.
 */
const { fontFamily } = loadFont("normal", { weights: ["500", "700"], subsets: ["latin"] });
const SUSUN = 132, DEKAT = 72, BANDING = 66, TUTUP = 54, SILANG = 10;
const FOTO = [
  { nama: "relung", judul: "Relung mihrab" },
  { nama: "mimbar", judul: "Tritisan dan mahkota mimbar" },
  { nama: "kepala", judul: "Kepala tiang granit" },
];
const PANJANG = SUSUN + DEKAT + BANDING * FOTO.length + TUTUP - SILANG * (FOTO.length + 2);
const EMAS = "#e8c87a", HIJAU = "#0a2f29";
const tetap = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Muncul: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ opacity: interpolate(useCurrentFrame(), [0, SILANG], [0, 1], tetap) }}>{children}</AbsoluteFill>
);

const Judul: React.FC<{ besar: string; kecil: string; lama: number }> = ({ besar, kecil, lama }) => {
  const f = useCurrentFrame(), o = interpolate(f, [8, 20, lama - 12, lama - 2], [0, 1, 1, 0], tetap);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", background: "linear-gradient(to top, rgba(4,24,20,.82), rgba(4,24,20,0) 34%)", opacity: o }}>
      <div style={{ padding: "0 96px 72px", fontFamily, color: "#fff", transform: `translateY(${interpolate(f, [8, 24], [18, 0], { ...tetap, easing: Easing.out(Easing.cubic) })}px)` }}>
        <div style={{ fontSize: 58, fontWeight: 700, letterSpacing: -0.5 }}>{besar}</div>
        <div style={{ fontSize: 32, fontWeight: 500, color: EMAS, marginTop: 10 }}>{kecil}</div>
      </div>
    </AbsoluteFill>
  );
};

const Banding: React.FC<{ nama: string; judul: string }> = ({ nama, judul }) => {
  const f = useCurrentFrame(), { width } = useVideoConfig(), x = interpolate(f, [16, 44], [1, 0], { ...tetap, easing: Easing.inOut(Easing.cubic) }) * width;
  const gaya = { width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(f, [0, BANDING], [1.04, 1.1])})`, transformOrigin: "50% 42%" } as const;
  const tanda = (sisi: "left" | "right", o: number) => ({ position: "absolute", top: 56, [sisi]: 72, fontFamily, fontWeight: 700, fontSize: 32, color: "#fff", background: "rgba(4,24,20,.78)", padding: "10px 26px", borderRadius: 999, opacity: o }) as const;
  return (
    <AbsoluteFill style={{ backgroundColor: HIJAU }}>
      <Img src={staticFile(`ukiran/sesudah-${nama}.jpg`)} style={gaya} />
      <AbsoluteFill style={{ clipPath: `inset(0 ${width - x}px 0 0)` }}><Img src={staticFile(`ukiran/sebelum-${nama}.jpg`)} style={gaya} /></AbsoluteFill>
      {x > 0 && x < width && <div style={{ position: "absolute", left: x - 3, top: 0, bottom: 0, width: 6, background: EMAS }} />}
      <div style={tanda("left", interpolate(f, [30, 38], [1, 0], tetap))}>Sebelum</div>
      <div style={tanda("right", interpolate(f, [26, 34], [0, 1], tetap))}>Sesudah</div>
      <Judul besar={judul} kecil="Di dalam simulator" lama={BANDING + 20} />
    </AbsoluteFill>
  );
};

const Tutup: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: HIJAU, justifyContent: "center", alignItems: "center", fontFamily, textAlign: "center", color: "#fff" }}>
    <div style={{ fontSize: 64, fontWeight: 700 }}>Ruang dalam Masjid Quba</div>
    <div style={{ fontSize: 32, fontWeight: 500, color: EMAS, marginTop: 20 }}>Simulator Umrah dan Haji Kloterin</div>
    <div style={{ fontSize: 26, fontWeight: 500, opacity: 0.8, marginTop: 44, lineHeight: 1.5 }}>Ilustrasi menurut gambar rujukan.<br />Ukurannya perkiraan, bukan hasil pengukuran di lapangan.</div>
  </AbsoluteFill>
);

const Ukiran: React.FC = () => {
  const film = { width: "100%", height: "100%" } as const, d = SUSUN - SILANG, b = d + DEKAT - SILANG;
  return (
    <AbsoluteFill style={{ backgroundColor: HIJAU }}>
      <Sequence name="Tersusun" durationInFrames={SUSUN}>
        <Video src={staticFile("ukiran/susun.mp4")} muted objectFit="cover" style={film} />
        <Judul besar="Muqarnas mihrab Masjid Quba" kecil="Tiap sel digambar sebagai permukaan NURBS" lama={SUSUN} />
      </Sequence>
      <Sequence name="Dari dekat" from={d} durationInFrames={DEKAT}>
        <Muncul><Video src={staticFile("ukiran/dekat.mp4")} muted objectFit="cover" style={film} /></Muncul>
        <Judul besar="Empat tingkat, tujuh sel" kecil="Dirakit dan diberi cahaya di Blender" lama={DEKAT} />
      </Sequence>
      {FOTO.map((p, i) => <Sequence key={p.nama} name={p.judul} from={b + i * (BANDING - SILANG)} durationInFrames={BANDING}><Muncul><Banding {...p} /></Muncul></Sequence>)}
      <Sequence name="Penutup" from={PANJANG - TUTUP} durationInFrames={TUTUP}><Muncul><Tutup /></Muncul></Sequence>
    </AbsoluteFill>
  );
};

export const FilmUkiran = () => <Composition id="UkiranQuba" component={Ukiran} durationInFrames={PANJANG} fps={24} width={1920} height={1080} />;
