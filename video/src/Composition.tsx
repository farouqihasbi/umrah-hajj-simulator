import { Video } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, Composition, Easing, Img, Interactive, interpolate, staticFile, useCurrentFrame } from "remotion";

const { fontFamily } = loadFont("normal", { weights: ["500", "700"], subsets: ["latin"] });
const SHOT = 108, FADE = 14, END = 84;
export const LENGTH = SHOT * 4 + END - FADE * 4;

/** satu adegan hasil render Blender (tools/blender/render_video.py) dengan satu kalimat di kiri bawah */
const Shot: React.FC<{ file: string; text: string }> = ({ file, text }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill name="Adegan" style={{ backgroundColor: "#0b1512" }}>
      <Video name="Render Blender" src={staticFile(file)} muted objectFit="cover" style={{ width: "100%", height: "100%" }} />
      <AbsoluteFill name="Gradasi" style={{ background: "linear-gradient(to top, rgba(6,20,17,.78), rgba(6,20,17,0) 38%)" }} />
      <Interactive.Div
        name="Kalimat"
        style={{
          position: "absolute", left: 72, bottom: 64, width: 1136, color: "#fff", fontFamily, fontWeight: 700, fontSize: 52, lineHeight: 1.18, letterSpacing: -0.6,
          opacity: interpolate(frame, [18, 34, SHOT - 22, SHOT - 10], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          translate: interpolate(frame, [18, 40], ["0px 18px", "0px 0px"], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) }),
        }}
      >
        {text}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Penutup: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill name="Penutup" style={{ backgroundColor: "#0E4F45", alignItems: "center", justifyContent: "center", fontFamily, color: "#fff" }}>
      <Img
        name="Logo Kloterin" src={staticFile("kloterin-light.svg")}
        style={{ width: 460, opacity: interpolate(frame, [8, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}
      />
      <Interactive.Div name="Nama" style={{ marginTop: 40, fontSize: 48, fontWeight: 700, letterSpacing: -0.5, opacity: interpolate(frame, [18, 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
        Simulator Umrah & Haji 3D
      </Interactive.Div>
      <Interactive.Div name="Keterangan" style={{ marginTop: 14, fontSize: 30, fontWeight: 500, color: "#e9dcb8", opacity: interpolate(frame, [28, 46], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
        Berlatih dulu, berangkat lebih tenang
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const Pembuka: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Pelataran" durationInFrames={SHOT}><Shot file="a.mp4" text="Kenali suasananya sebelum berangkat" /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />
    <TransitionSeries.Sequence name="Tawaf" durationInFrames={SHOT}><Shot file="b.mp4" text="Berlatih tawaf langkah demi langkah" /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />
    <TransitionSeries.Sequence name="Kiswah" durationInFrames={SHOT}><Shot file="c.mp4" text="Hafalkan titik-titik penting" /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />
    <TransitionSeries.Sequence name="Memandang Ka'bah" durationInFrames={SHOT}><Shot file="d.mp4" text="Supaya di sana lebih khusyuk" /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE })} />
    <TransitionSeries.Sequence name="Penutup" durationInFrames={END}><Penutup /></TransitionSeries.Sequence>
  </TransitionSeries>
);

export const MyComposition = () => <Composition id="Pembuka" component={Pembuka} durationInFrames={LENGTH} fps={24} width={1280} height={720} />;
