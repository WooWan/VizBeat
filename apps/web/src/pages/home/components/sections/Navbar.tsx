import { motion } from 'motion/react';
import { navVariants } from '@/pages/home/utils/motion';
import { Link } from '@tanstack/react-router';
import { Button } from '@/shared/components/ui/button';

const Navbar = () => (
  <motion.nav variants={navVariants} initial="hidden" whileInView="show" className={`relative z-50 x-paddings py-8`}>
    <div className="gradient-01 absolute inset-0 -z-10 w-[50%]" />
    <div className={`mx-auto flex inner-width justify-between gap-8`}>
      <Link to={'/'}>
        <h2 className="text-[24px] leading-[30.24px] font-extrabold text-white">VizBeats</h2>
      </Link>
      <Link to={'/musics'}>
        <Button className={'text-xl text-white'} variant={'link'}>
          Enter VizBeats
        </Button>
      </Link>
    </div>
  </motion.nav>
);

export default Navbar;
