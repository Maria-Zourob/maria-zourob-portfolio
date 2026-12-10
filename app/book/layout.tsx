import { Cormorant_Garamond } from "next/font/google";
import "./book.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-book",
  display: "swap",
});

export const metadata = {
  title: "The Living Book — Maria Zourob",
  description: "A portfolio told as a book: chapters of work, craft and path.",
};

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return <div className={display.variable}>{children}</div>;
}
