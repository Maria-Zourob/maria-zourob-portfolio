import { Cormorant_Garamond } from "next/font/google";
import BookExperience from "@/components/book/BookExperience";
import "./book/book.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-book",
  display: "swap",
});

// Home page = The Living Book. (The original site is at /classic.)
export default function Home() {
  return (
    <div className={display.variable}>
      <BookExperience />
    </div>
  );
}