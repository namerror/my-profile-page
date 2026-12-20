'use client';

import React from 'react';
import { useEffect, useRef } from 'react';

export default function ScrollEffect({ children }: { children: React.ReactNode }) {
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 960px)');
    const handleScroll = () => {
      if (!profileRef.current) return;

      const scrollY = window.scrollY;
      const profileHeight = profileRef.current.offsetHeight;
      const scrollProgress = motion.matches ? 0 : Math.min(Math.max(scrollY / profileHeight, 0), 1);

      const scale = 1 - scrollProgress * 0.06;
      profileRef.current.style.transform = `scale(${scale})`;
      profileRef.current.style.opacity = `${1 - scrollProgress * .45}`;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    motion.addEventListener('change', handleScroll);
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      motion.removeEventListener('change', handleScroll);
    };
  }, []);

  const [profile, projects, ...rest] = React.Children.toArray(children);
  return (
    <>
      <div>
        <div ref={profileRef} className="profile-stage z-10 origin-center">{profile}</div>
        <div className="relative z-20">{projects}</div>
      </div>
      {rest}
    </>
  );
}
