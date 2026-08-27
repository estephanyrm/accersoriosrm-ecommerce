import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/shared/Navbar';
import { Footer } from '../components/shared/Footer';

export const RootLayout = () => {
    return (
        <div className="bg-rm-cream text-rm-charcoal h-screen flex flex-col">
            <Navbar />
            <main className="container my-8 flex-1">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
 };