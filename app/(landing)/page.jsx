import { alternates } from "../../config/site.mjs";
import Atelier from "../../components/Atelier";
export const metadata = { alternates: alternates("ru") };
export default function Home() {
  return <Atelier />;
}
