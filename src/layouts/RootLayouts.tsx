import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/shared/Navbar';
import { Footer } from '../components/shared/Footer';
import { Banner } from '../components/home/Banner';
import { Newsletter } from '../components/home/Newsletter';

export const RootLayout = () => {
    const { pathname } = useLocation();

    return (
        <div className="bg-rm-cream text-rm-charcoal h-screen flex flex-col">
            <Navbar />

            {
                pathname === '/' && (
                    <Banner />
                )
            }

            <main className="container my-12 flex-1">
                <Outlet />
            </main>

            {
                pathname === '/' && (
                    <section className="container my-8"><Newsletter /></section>
                )
            }

            <Footer />
        </div>
    );
};