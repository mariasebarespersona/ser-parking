import './globals.css'

export const metadata = { title: "SER Predictor" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="antialiased bg-bg text-neutral-100">{children}</body>
    </html>
  );
}
