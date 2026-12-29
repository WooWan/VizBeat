import StarsCanvas from '@/pages/home/components/StarsCanvas';
import About from '@/pages/home/components/sections/About';
import Explore from '@/pages/home/components/sections/Explore';
import Footer from '@/pages/home/components/sections/Footer';
import GetStarted from '@/pages/home/components/sections/GetStarted';
import Hero from '@/pages/home/components/sections/Hero';
import Navbar from '@/pages/home/components/sections/Navbar';
import WhatsNew from '@/pages/home/components/sections/WhatsNew';

export function HomePage() {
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
