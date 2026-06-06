export const metadata = {
  title: "The Real Cost",
  description: "What your money could become",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head />
      <body style={{ margin: 0, background: "#0a0b0d" }}>{children}</body>
    </html>
  );
}
