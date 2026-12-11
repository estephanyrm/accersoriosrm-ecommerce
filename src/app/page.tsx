import { Banner } from '@/components/home/Banner';
import { Newsletter } from '@/components/home/Newsletter';

export default function HomePage() {
  return (
    <>
      <Banner />
      <main className="container my-12 flex-1">
        <div>HomePage</div>
      </main>
      <section className="container my-8">
        <Newsletter />
      </section>
    </>
  );
}
