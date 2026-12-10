import { redirect } from "next/navigation";

// The book is now the home page — keep old /book links working.
export default function BookRedirect() {
  redirect("/");
}