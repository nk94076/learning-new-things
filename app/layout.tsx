import type { Metadata } from 'next';
import './globals.css';
import './module-styles.css';
export const metadata: Metadata = { title: 'TrafficCloud Dashboard', description: 'Independent domain management SaaS' };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
