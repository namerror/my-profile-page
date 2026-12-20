'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { FiArrowUpRight, FiMenu, FiX } from 'react-icons/fi';

const links = [
  ['Home', '/'], ['Projects', '/#projects'], ['Robotics', '/robotics'],
  ['Activities', '/activities'], ['About', '/about'], ['Contact', '/contact'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [inProjects, setInProjects] = useState(false);
  const pathname = usePathname();
  const blog = process.env.NEXT_PUBLIC_BLOG_URL || '#';

  useEffect(() => {
    if (pathname !== '/') return;
    function update() {
      const bounds = document.getElementById('projects')?.getBoundingClientRect();
      setInProjects(!!bounds && bounds.top <= 120 && bounds.bottom > 120);
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [pathname]);

  const current = pathname.startsWith('/projects/') || (pathname === '/' && inProjects)
    ? '/#projects' : pathname;
  return (
    <nav className="site-nav" aria-label="Main" onKeyDown={event => {
      if (event.key === 'Escape') setOpen(false);
    }}>
      <div className="site-width flex items-center justify-between">
        <Link className="signature" href="/" onClick={() => setOpen(false)}>
          Leon <strong>Long</strong>
        </Link>
        <button className="md:hidden p-2 text-2xl" aria-label="Toggle menu" aria-controls="main-links"
          aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <FiX/> : <FiMenu/>}
        </button>
        <div id="main-links" className={`site-links ${open ? 'flex' : 'hidden'} md:flex`}>
          {links.map(([label, href]) => (
            <Link key={href} href={href} aria-current={href === current ? 'page' : undefined}
              onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <a href={blog} target={blog === '#' ? undefined : '_blank'} rel="noopener noreferrer"
            onClick={() => setOpen(false)}>Blog <FiArrowUpRight aria-hidden/></a>
        </div>
      </div>
    </nav>
  );
}
