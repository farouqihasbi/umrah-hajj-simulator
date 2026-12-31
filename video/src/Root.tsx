import { FilmBab } from "./Bab";
import { MyComposition } from "./Composition";
import { FilmUkiran } from "./Ukiran";
import { HalamanLebar, HalamanTegak } from "./Halaman";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <HalamanLebar />
      <HalamanTegak />
      <FilmBab />
      <FilmUkiran />
    </>
  );
};
