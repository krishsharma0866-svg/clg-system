import '../styles/globals.css';
import Navbar from '../components/Navbar';
import { ThemeProvider } from '../context/ThemeContext';
import { RefreshProvider } from '../context/RefreshContext';

export const metadata = {
  title: 'College Exam System',
  description: 'College Examination & Result Management System',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-screen transition-colors duration-300">
        <ThemeProvider>
          <RefreshProvider>
            <Navbar />
            <main className="container mx-auto px-4 py-8">
              {children}
            </main>
          </RefreshProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
