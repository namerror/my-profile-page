'use client';

import { useRef, MouseEvent, useState, useEffect } from 'react';

export default function TiltSection({ children }: { children: React.ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference) and (min-width: 961px)');
    function update() {
      setIsDesktop(motion.matches);
      if (!motion.matches && sectionRef.current) sectionRef.current.style.transform = '';
    }
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!sectionRef.current) return;

    const rect = sectionRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -1.5;
    const rotateY = ((x - centerX) / centerX) * 1.5;

    sectionRef.current.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  };

  const handleMouseLeave = () => {
    if (!sectionRef.current) return;
    sectionRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
  };

  return (
    <section
      ref={sectionRef}
      className="profile-grid site-width motion-safe:transition-transform duration-200 ease-out"
      onMouseMove={isDesktop ? handleMouseMove : undefined}
      onMouseLeave={isDesktop ? handleMouseLeave : undefined}
      style={{ transformStyle: 'preserve-3d' }}
    >
        {children}
    </section>
  );
}