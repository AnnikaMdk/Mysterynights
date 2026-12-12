import { notFound } from "next/navigation";
import Sample from "../Sample";

/** Only on the computer it is being built on. The live site answers 404. */
export default function TempleSamplePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Sample look="pichwai" />;
}
