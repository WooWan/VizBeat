import StarsCanvas from '@/components/canvas/StarsCanvas';
import { About, Explore, Footer, GetStarted, Hero, Navbar, WhatsNew } from '@/components/sections';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: Home
});

function Home() {
  return (
    <div className="overflow-hidden bg-primary-black">
      <Navbar />
      <Hero />
      <StarsCanvas />
      <div className="relative">
        <About />
        <div className="gradient-03 z-0" />
        <Explore />
      </div>
      <div className="relative">
        <GetStarted />
        <div className="gradient-04 z-0" />
        <WhatsNew />
      </div>
      <Footer />
    </div>
  );
}
